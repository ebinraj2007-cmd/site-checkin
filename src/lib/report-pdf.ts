import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { formatDistance } from "./geo";
import { statusLabel } from "./job-rules";
import type { Report, ReportPhoto, ReportRow } from "./report";
import { dayLabel, periodLabel, SHOWS, type ReportQuery } from "./report-query";
import { readStoredFile } from "./storage";
import { formatDuration, formatStamp, formatTime } from "./time";

// Photos make the file big and slow to build: past this many, jobs are listed without them.
export const PDF_MAX_PHOTOS = 160;
const PHOTOS_PER_JOB = 6;

const INK = "#0f172a";
const SOFT = "#475569";
const LINE = "#e2e8f0";
const BRAND = "#134e4a";
const RED = "#b91c1c";
const AMBER = "#92400e";
const MARGIN = 42;
const PHOTO_H = 96;

// The app's font, then one for each script that names and notes here are likely to use.
const FONTS = ["latin", "latin-ext", "arabic", "devanagari", "malayalam", "tamil", "bengali"] as const;
type Face = { name: string; has: (codePoint: number) => boolean };
type Run = { face: Face; text: string };
type Style = { size?: number; bold?: boolean; color?: string };

class Writer {
  readonly doc: PDFKit.PDFDocument;
  private faces: Record<"400" | "700", Face[]> = { "400": [], "700": [] };
  y = MARGIN;

  constructor(title: string, author: string) {
    this.doc = new PDFDocument({
      size: "A4",
      margin: 0,
      bufferPages: true,
      info: { Title: title, Author: author },
      // null: don't load the built-in Helvetica, whose files aren't deployed.
      font: null as unknown as string,
    });
  }

  async loadFonts() {
    for (const weight of ["400", "700"] as const) {
      for (const font of FONTS) {
        const name = `${font}-${weight}`;
        this.doc.registerFont(name, await readFile(path.join(process.cwd(), "assets", "fonts", `${name}.ttf`)));
        this.doc.font(name);
        const { font: parsed } = (this.doc as unknown as { _font: { font: { hasGlyphForCodePoint(c: number): boolean } } })._font;
        this.faces[weight].push({ name, has: (c) => parsed.hasGlyphForCodePoint(c) });
      }
    }
  }

  get width() {
    return this.doc.page.width - MARGIN * 2;
  }

  // Splits text by the font that can draw it. Marks and spaces stay with the text before
  // them, so shaping (and Arabic word order) isn't broken. What no font has is left out.
  private runs(text: string, bold: boolean): Run[] {
    const faces = this.faces[bold ? "700" : "400"];
    const runs: Run[] = [];
    for (const ch of text.normalize("NFC")) {
      const code = ch.codePointAt(0)!;
      const last = runs.at(-1);
      const joins = /[\s\u200c\u200d]/.test(ch);
      const face = last && (joins ? last.face.has(32) || code !== 32 : last.face.has(code)) ? last.face : faces.find((f) => f.has(code));
      if (!face) continue;
      if (last?.face === face) last.text += ch;
      else runs.push({ face, text: ch });
    }
    return runs;
  }

  private runWidth(run: Run, size: number): number {
    return this.doc.font(run.face.name).fontSize(size).widthOfString(run.text, { features: [] });
  }

  measure(text: string, { size = 9.5, bold = false }: Style = {}): number {
    return this.runs(text, bold).reduce((sum, run) => sum + this.runWidth(run, size), 0);
  }

  // One line at an exact place.
  put(text: string, x: number, y: number, { size = 9.5, bold = false, color = INK }: Style = {}, align: "left" | "right" = "left", link?: string) {
    let at = align === "right" ? x - this.measure(text, { size, bold }) : x;
    for (const run of this.runs(text, bold)) {
      const width = this.runWidth(run, size);
      this.doc.fillColor(color).text(run.text, at, y + size, { features: [], lineBreak: false, baseline: "alphabetic" });
      at += width;
    }
    if (link) this.doc.link(x, y, at - x, size * 1.3, link);
  }

  wrap(text: string, width: number, style: Style = {}): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = "";
      for (let word of paragraph.split(/\s+/).filter(Boolean)) {
        // A word longer than the line (a pasted link) is cut to fit.
        while (this.measure(word, style) > width) {
          let n = word.length - 1;
          while (n > 1 && this.measure(word.slice(0, n), style) > width) n = Math.floor(n * 0.9);
          if (line) lines.push(line);
          line = "";
          lines.push(word.slice(0, n));
          word = word.slice(n);
        }
        const next = line ? `${line} ${word}` : word;
        if (line && this.measure(next, style) > width) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  clip(text: string, width: number, style: Style = {}): string {
    const lines = this.wrap(text, width - this.measure("…", style), style);
    return lines.length > 1 ? `${lines[0]}…` : (lines[0] ?? "");
  }

  paragraph(text: string, x: number, width: number, style: Style = {}) {
    const step = (style.size ?? 9.5) * 1.42;
    for (const line of this.wrap(text, width, style)) {
      this.room(step);
      this.put(line, x, this.y, style);
      this.y += step;
    }
  }

  // Starts a new page unless this much still fits above the footer.
  room(height: number) {
    if (this.y + height <= this.doc.page.height - 50) return;
    this.doc.addPage();
    this.y = MARGIN;
  }

  rule(y: number) {
    this.doc.moveTo(MARGIN, y).lineTo(MARGIN + this.width, y).lineWidth(0.7).strokeColor(LINE).stroke();
  }
}

export type ReportPdfInput = {
  report: Report;
  query: ReportQuery;
  company: string;
  worker: string | null; // the person the report was narrowed to
  member: string;
  tz: string;
  baseUrl: string;
  photos: boolean;
};

/** The report as a PDF, ready to be read as a stream. */
export async function reportPdf(input: ReportPdfInput): Promise<PDFKit.PDFDocument> {
  const { report, query, company, tz } = input;
  const w = new Writer(`Work report, ${periodLabel(query)}`, company);
  await w.loadFonts();
  const { doc } = w;
  const right = MARGIN + w.width;

  // Heading
  const band = 104;
  doc.rect(0, 0, doc.page.width, band).fill(BRAND);
  w.put(w.clip(company, w.width, { size: 11, bold: true }), MARGIN, 24, { size: 11, bold: true, color: "#99f6e4" });
  w.put("Work report", MARGIN, 40, { size: 24, bold: true, color: "#ffffff" });
  w.put(periodLabel(query), right, 47, { size: 14, bold: true, color: "#ffffff" }, "right");
  const scope = [SHOWS[query.show], input.worker ?? `All ${input.member.toLowerCase()}`, query.q && `Matching “${query.q}”`].filter(Boolean);
  w.put(w.clip(scope.join(" · "), w.width, { size: 9.5 }), MARGIN, 76, { size: 9.5, color: "#ccfbf1" });

  // Totals
  w.y = band + 20;
  const totals: [string, string][] = [
    [String(report.done), report.done === 1 ? "job done" : "jobs done"],
    [report.time ? formatDuration(report.time) : "–", "time on site"],
    [String(report.customers), report.customers === 1 ? "customer" : "customers"],
    [String(report.late), report.late === 1 ? "late arrival" : "late arrivals"],
  ];
  totals.forEach(([value, label], i) => {
    const x = MARGIN + (w.width / totals.length) * i;
    w.put(value, x, w.y, { size: 19, bold: true });
    w.put(label, x, w.y + 26, { size: 9, color: SOFT });
  });
  w.y += 52;
  w.rule(w.y);
  w.y += 14;

  if (report.people.length > 0) people(w, report);

  let photosLeft = 0;
  const files = new Map<string, Buffer>();
  if (input.photos) {
    const wanted = report.rows.flatMap((row) => pick(row)).slice(0, PDF_MAX_PHOTOS);
    photosLeft = report.rows.reduce((n, row) => n + row.photos.length, 0) - wanted.length;
    await loadPhotos(wanted, files);
  }

  w.room(60);
  w.put("Jobs", MARGIN, w.y, { size: 13, bold: true });
  w.y += 24;
  if (!report.rows.length) w.paragraph("No jobs match this report.", MARGIN, w.width, { color: SOFT });
  let day = "";
  for (const row of report.rows) {
    if (row.day !== day) {
      day = row.day;
      w.room(80);
      doc.rect(MARGIN, w.y, w.width, 18).fill("#f1f5f9");
      w.put(dayLabel(day, true), MARGIN + 8, w.y + 3.5, { size: 9.5, bold: true });
      w.y += 27;
    }
    jobBlock(w, row, input, files);
  }

  const notes = [
    "Time on site runs from the arrival photo to the leaving photo, and only counts once both photos are accepted.",
    report.truncated && "This report is too long to show every job. Choose fewer days to see them all.",
    photosLeft > 0 && `${photosLeft} more photos are in the app. Open a job there to see them.`,
  ].filter((s): s is string => !!s);
  w.room(20 + notes.length * 12);
  w.y += 4;
  for (const note of notes) w.paragraph(note, MARGIN, w.width, { size: 8, color: SOFT });

  const { count } = doc.bufferedPageRange();
  const made = `Made ${formatStamp(new Date(), tz).replace(/:\d\d (?=[AP]M)/, " ")}`;
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    const y = doc.page.height - 32;
    w.put(w.clip(`${company} · ${made}`, w.width - 80, { size: 8 }), MARGIN, y, { size: 8, color: SOFT });
    w.put(`Page ${i + 1} of ${count}`, right, y, { size: 8, color: SOFT }, "right");
  }
  doc.end();
  return doc;
}

function people(w: Writer, report: Report) {
  const cols = [MARGIN + w.width * 0.6, MARGIN + w.width * 0.82, MARGIN + w.width];
  const head = () => {
    w.put("By person", MARGIN, w.y, { size: 13, bold: true });
    ["Jobs", "Time on site", "Late"].forEach((label, i) => w.put(label, cols[i], w.y + 4, { size: 8.5, color: SOFT }, "right"));
    w.y += 23;
  };
  w.room(60);
  head();
  for (const p of report.people) {
    w.room(20);
    const name = w.clip(p.name, w.width * 0.3, { bold: true });
    w.put(name, MARGIN, w.y, { bold: true });
    const after = w.measure(name, { bold: true }) + 8;
    if (p.title) w.put(w.clip(p.title, w.width * 0.5 - after, { color: SOFT }), MARGIN + after, w.y, { color: SOFT });
    w.put(String(p.jobs), cols[0], w.y, {}, "right");
    w.put(p.time ? formatDuration(p.time) : "–", cols[1], w.y, {}, "right");
    w.put(String(p.late), cols[2], w.y, p.late ? { color: RED, bold: true } : {}, "right");
    w.y += 17;
    w.rule(w.y - 1);
    w.y += 4;
  }
  w.y += 14;
}

function jobBlock(w: Writer, row: ReportRow, { tz, baseUrl }: ReportPdfInput, files: Map<string, Buffer>) {
  const { job } = row;
  const right = MARGIN + w.width;
  const pictures = pick(row).filter((p) => files.has(p.file_key));
  w.room(pictures.length ? 74 + PHOTO_H : 64);

  const time = row.time !== null ? formatDuration(row.time) : job.status === "completed" ? "" : statusLabel(job.status);
  w.put(time, right, w.y, { size: 11, bold: true, color: BRAND }, "right");
  const room = w.width - w.measure(time, { size: 11, bold: true }) - 14;
  w.put(w.clip(job.title, room, { size: 11, bold: true }), MARGIN, w.y, { size: 11, bold: true }, "left", `${baseUrl}/m/jobs/${job.id}`);
  w.y += 16;
  w.paragraph([job.worker_name ?? "Nobody", job.customer_name, job.address].filter(Boolean).join(" · "), MARGIN, w.width, { color: SOFT });

  // Times on another day than the heading (a night job) carry their date.
  const at = (d: Date) => {
    const other = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d) !== row.day;
    return other ? `${new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short" }).format(d)}, ${formatTime(d, tz)}` : formatTime(d, tz);
  };
  const facts = [
    job.scheduled_at && `Planned ${at(job.scheduled_at)}`,
    job.arrived_at && `Arrived ${at(job.arrived_at)}${row.arrival?.distance_m != null ? `, ${formatDistance(row.arrival.distance_m)} from the site` : ""}`,
    job.left_at ? `Left ${at(job.left_at)}` : job.completed_at && `Finished ${at(job.completed_at)}`,
    job.signature_name && `Signed by ${job.signature_name}`,
    job.code_confirmed_at && "Customer code given",
  ].filter(Boolean);
  if (facts.length) w.paragraph(facts.join(" · "), MARGIN, w.width);
  const warnings = [
    row.late && (job.arrived_at ? "Arrived late" : "Late, not checked in"),
    row.waiting && "A photo waits for the manager's review, so the time doesn't count yet",
    row.overlaps && "Overlaps another job of the same person",
  ].filter(Boolean);
  if (warnings.length) w.paragraph(warnings.join(" · "), MARGIN, w.width, { color: AMBER, bold: true, size: 9 });
  if (job.notes.trim()) {
    w.y += 3;
    w.paragraph(job.notes.trim(), MARGIN + 10, w.width - 10, { color: SOFT });
  }

  if (pictures.length) {
    w.y += 5;
    w.room(PHOTO_H + 18);
    let x = MARGIN;
    for (const p of pictures) {
      const image = (w.doc as unknown as { openImage(b: Buffer): { width: number; height: number } }).openImage(files.get(p.file_key)!);
      const width = Math.min((PHOTO_H * image.width) / image.height, (w.width - 24) / 4); // four wide ones to a row
      if (x > MARGIN && x + width > right) {
        x = MARGIN;
        w.y += PHOTO_H + 18;
        w.room(PHOTO_H + 18);
      }
      w.doc.image(image as unknown as string, x, w.y, { fit: [width, PHOTO_H] });
      w.put({ arrival: "Arrival", work: "Work", leave: "Leaving" }[p.kind], x, w.y + PHOTO_H + 2, { size: 7.5, color: SOFT });
      x += width + 8;
    }
    w.y += PHOTO_H + 16;
  }
  w.y += 7;
  w.rule(w.y);
  w.y += 10;
}

// Arrival, then work, then leaving, with a few work photos at most.
function pick(row: ReportRow): ReportPhoto[] {
  const of = (kind: ReportPhoto["kind"]) => row.photos.filter((p) => p.kind === kind);
  return [...of("arrival").slice(-1), ...of("work").slice(0, PHOTOS_PER_JOB - 2), ...of("leave").slice(-1)];
}

// Small copies, a few at a time. A photo that can't be read is left out.
async function loadPhotos(photos: ReportPhoto[], into: Map<string, Buffer>) {
  const sharp = (await import("sharp")).default;
  const queue = [...photos];
  const worker = async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      try {
        const data = await readStoredFile(p.file_key);
        if (data) into.set(p.file_key, await sharp(data).rotate().resize({ height: 340, withoutEnlargement: true }).jpeg({ quality: 68 }).toBuffer());
      } catch (err) {
        console.error(`Report: photo ${p.file_key} left out:`, (err as Error).message);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
