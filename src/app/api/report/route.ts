import { Readable } from "node:stream";
import { apiUser } from "@/lib/api";
import { appUrl } from "@/lib/app-url";
import { plural } from "@/lib/presets";
import { loadReport } from "@/lib/report";
import { reportPdf } from "@/lib/report-pdf";
import { readReportQuery } from "@/lib/report-query";
import { getSettings } from "@/lib/settings";
import { dayKey } from "@/lib/time";
import { listUsers } from "@/lib/users";

// Reading and shrinking the photos of a busy month takes a while.
export const maxDuration = 60;

// The report on /m/reports as a PDF: same address parameters, plus photos=1.
export async function GET(req: Request) {
  const user = await apiUser(req, { manager: true });
  if (user instanceof Response) return user;
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const [settings, users, baseUrl] = await Promise.all([getSettings(), listUsers(), appUrl()]);
  const tz = settings.timezone;
  const query = readReportQuery(params, dayKey(new Date(), tz));
  const doc = await reportPdf({
    report: await loadReport(query, tz),
    query,
    company: settings.companyName,
    worker: users.find((u) => u.id === query.worker)?.name ?? null,
    member: plural(settings.member),
    tz,
    baseUrl,
    photos: params.photos === "1",
  });
  const name = `work-report-${query.from}${query.to === query.from ? "" : `-to-${query.to}`}.pdf`;
  // Streamed: a report with photos can be bigger than a host allows in one piece.
  return new Response(Readable.toWeb(doc as unknown as Readable) as ReadableStream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
