// What a report covers: which days, who, which jobs, and words to look for. Lives in the
// page's address, so a report can be bookmarked. No server imports: tested on its own.

export type Period = "day" | "week" | "month" | "dates";
export const SHOWS = {
  done: "Done jobs",
  late: "Late arrivals",
  open: "Not finished",
  cancelled: "Cancelled",
  all: "All jobs",
} as const;
export type Show = keyof typeof SHOWS;

export type ReportQuery = {
  period: Period;
  from: string; // "YYYY-MM-DD"
  to: string; // last day, included
  worker: string; // user id, or ""
  show: Show;
  q: string; // every word must be found in the job
};

const DAY = 86_400_000;
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const LONGEST_DAYS = 366;

const utc = (key: string) => new Date(`${key}T00:00:00Z`);
const keyOf = (d: Date) => d.toISOString().slice(0, 10);

/** A day that exists, as a key; null for 31 February. */
function makeKey(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? keyOf(d) : null;
}

export function isDayKey(s: unknown): s is string {
  const m = typeof s === "string" ? s.match(/^(20\d{2})-(\d{2})-(\d{2})$/) : null;
  return !!m && makeKey(+m[1], +m[2], +m[3]) !== null;
}

export const addDays = (key: string, days: number) => keyOf(new Date(utc(key).getTime() + days * DAY));

/** The day, week (from Monday) or month that `on` is in. */
export function periodDays(period: Exclude<Period, "dates">, on: string): { from: string; to: string } {
  if (period === "day") return { from: on, to: on };
  const d = utc(on);
  if (period === "week") {
    const from = addDays(on, -((d.getUTCDay() + 6) % 7));
    return { from, to: addDays(from, 6) };
  }
  return {
    from: keyOf(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))),
    to: keyOf(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))),
  };
}

export function readReportQuery(params: Record<string, string | string[] | undefined>, today: string): ReportQuery {
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const period = (["day", "week", "month", "dates"] as const).find((p) => p === one("period")) ?? "month";
  const on = isDayKey(one("from")) ? one("from") : today;
  let days: { from: string; to: string };
  if (period === "dates") {
    const to = isDayKey(one("to")) ? one("to") : on;
    const [from, end] = on <= to ? [on, to] : [to, on];
    days = { from, to: end > addDays(from, LONGEST_DAYS - 1) ? addDays(from, LONGEST_DAYS - 1) : end };
  } else days = periodDays(period, on);
  return {
    period,
    ...days,
    worker: one("worker"),
    show: one("show") in SHOWS && Object.hasOwn(SHOWS, one("show")) ? (one("show") as Show) : "done",
    q: one("q").trim().slice(0, 100),
  };
}

export function reportSearch(r: ReportQuery): string {
  const q = new URLSearchParams({ period: r.period, from: r.from });
  if (r.period === "dates") q.set("to", r.to);
  if (r.worker) q.set("worker", r.worker);
  if (r.show !== "done") q.set("show", r.show);
  if (r.q) q.set("q", r.q);
  return q.toString();
}

/** The same report for the period before (-1) or after (1). */
export function shiftReport(r: ReportQuery, by: -1 | 1): ReportQuery {
  if (r.period === "dates") {
    const length = (utc(r.to).getTime() - utc(r.from).getTime()) / DAY + 1;
    return { ...r, from: addDays(r.from, by * length), to: addDays(r.to, by * length) };
  }
  return { ...r, ...periodDays(r.period, by < 0 ? addDays(r.from, -1) : addDays(r.to, 1)) };
}

/** Switching day/week/month: around today if the current report has it, else its first day. */
export function changePeriod(r: ReportQuery, period: Period, today: string): ReportQuery {
  if (period === "dates") return { ...r, period };
  return { ...r, period, ...periodDays(period, r.from <= today && today <= r.to ? today : r.from) };
}

export function dayLabel(key: string, weekday = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(weekday ? { weekday: "short" } : {}),
  }).format(utc(key));
}

export function periodLabel(r: Pick<ReportQuery, "period" | "from" | "to">): string {
  if (r.period === "month") {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(utc(r.from));
  }
  return r.from === r.to ? dayLabel(r.from, true) : `${dayLabel(r.from)} – ${dayLabel(r.to)}`;
}

// ---- "Raju last week", "mega mall december", "late jobs from 1 to 15 dec" ----

const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE = `(?:20\\d\\d-\\d\\d?-\\d\\d?|\\d\\d?[/.]\\d\\d?(?:[/.]\\d{2,4})?|\\d\\d?(?:st|nd|rd|th)?(?: of)? ${MONTH}(?:,? 20\\d\\d)?|${MONTH} \\d\\d?(?:st|nd|rd|th)?(?:,? 20\\d\\d)?|today|yesterday)`;
const FILLER = new Set(
  ("a all an and any at by can completed did do does done every find finished for from get give had has have hours how i in is it job jobs list many me month need no of on our " +
    "pdf please pull report reports see show site that the their time to us visits want was we week were what when where which who with work worked works you").split(" "),
);
const monthOf = (name: string) => MONTHS.findIndex((m) => m.startsWith(name.slice(0, 3))) + 1;

/** A date without a year means the latest one that isn't after today. */
function past(month: number, day: number, year: number | null, today: string): string | null {
  if (year !== null) return makeKey(year < 100 ? 2000 + year : year, month, day);
  const now = +today.slice(0, 4);
  const key = makeKey(now, month, day);
  return key && key > today ? makeKey(now - 1, month, day) : key;
}

function readDate(s: string, today: string): string | null {
  if (s === "today") return today;
  if (s === "yesterday") return addDays(today, -1);
  let m = s.match(/^(20\d\d)-(\d\d?)-(\d\d?)$/);
  if (m) return makeKey(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d\d?)[/.](\d\d?)(?:[/.](\d{2,4}))?$/); // day first
  if (m) return past(+m[2], +m[1], m[3] ? +m[3] : null, today);
  const year = s.match(/\b20\d\d$/)?.[0];
  const month = s.match(new RegExp(MONTH))?.[1];
  const day = s.match(/\d\d?/)?.[0];
  return month && day ? past(monthOf(month), +day, year ? +year : null, today) : null;
}

/** Reads a typed request. Days, a person and the kind of job are recognised; the words left
 *  over are looked for in the jobs. Without any days it keeps those of `current`. */
export function askReport(
  text: string,
  people: { id: string; name: string }[],
  today: string,
  current: Pick<ReportQuery, "period" | "from" | "to">,
): ReportQuery {
  let rest = ` ${text
    .slice(0, 200)
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[?!"“”,;:()]/g, " ")
    .replace(/\s+/g, " ")} `;
  let days: Pick<ReportQuery, "period" | "from" | "to"> | null = null;
  const take = (pattern: string, read: (m: RegExpMatchArray) => Pick<ReportQuery, "period" | "from" | "to"> | null) => {
    if (days) return;
    const m = rest.match(new RegExp(`(?<= )${pattern}(?= )`));
    const found = m && read(m);
    if (!m || !found) return;
    days = found;
    rest = rest.replace(m[0], " ");
  };
  const on = (period: "day" | "week" | "month", key: string) => ({ period, ...periodDays(period, key) });
  const range = (a: string | null, b: string | null) =>
    a && b ? { period: "dates" as const, from: a <= b ? a : b, to: a <= b ? b : a } : null;

  take(`(?:from |between )?(${DATE}) ?(?:to|and|until|till|-|–) ?(${DATE})`, (m) => {
    const parts = m[0].match(new RegExp(DATE, "g"))!;
    return range(readDate(parts[0], today), readDate(parts[1], today));
  });
  // "1 to 15 december": the first day borrows the month.
  take(`(?:from |between )?(\\d\\d?)(?:st|nd|rd|th)? ?(?:to|and|until|till|-|–) ?(${DATE})`, (m) => {
    const to = readDate(m[2], today);
    return to ? range(makeKey(+to.slice(0, 4), +to.slice(5, 7), +m[1]), to) : null;
  });
  take(`(${DATE})`, (m) => {
    const key = readDate(m[1], today);
    return key ? on("day", key) : null;
  });
  take("(?:last|past) (\\d{1,3}) days?", (m) => (+m[1] > 0 ? range(addDays(today, 1 - Math.min(+m[1], LONGEST_DAYS)), today) : null));
  take("(this|last|previous|past) (week|month|year)", (m) => {
    const last = m[1] !== "this";
    if (m[2] === "year") {
      const y = +today.slice(0, 4) - (last ? 1 : 0);
      return { period: "dates", from: `${y}-01-01`, to: `${y}-12-31` };
    }
    const now = periodDays(m[2] as "week" | "month", today);
    return on(m[2] as "week" | "month", last ? addDays(now.from, -1) : today);
  });
  take(`(?:last )?(${WEEKDAYS.join("|")})`, (m) => {
    const back = (utc(today).getUTCDay() - WEEKDAYS.indexOf(m[1]) + 7) % 7;
    return on("day", addDays(today, -(back || (m[0].startsWith("last") ? 7 : 0))));
  });
  take(`${MONTH}(?: (20\\d\\d))?`, (m) => {
    const key = past(monthOf(m[1]), 1, m[2] ? +m[2] : null, today);
    return key ? on("month", key) : null;
  });

  let show: Show = "done";
  for (const [kind, words] of [
    ["open", "not (?:finished|done|completed|started)|unfinished|incomplete|pending|open"],
    ["cancelled", "cancell?ed"],
    ["late", "late"],
    ["all", "all jobs|everything"],
  ] as const) {
    const m = rest.match(new RegExp(`(?<= )(?:${words})(?= )`));
    if (m) {
      show = kind;
      rest = rest.replace(m[0], " ");
      break;
    }
  }

  // A full name first, then a first name (or any one name) that only one person has.
  let worker = "";
  const names = people.map((p) => ({ id: p.id, name: p.name.toLowerCase().replace(/\s+/g, " ").trim() }));
  const full = names.filter((p) => p.name && rest.includes(` ${p.name} `)).sort((a, b) => b.name.length - a.name.length)[0];
  if (full) {
    worker = full.id;
    rest = rest.replace(full.name, " ");
  } else {
    for (const word of rest.trim().split(/ +/)) {
      const match = word.length > 1 && !FILLER.has(word) ? names.filter((p) => p.name.split(" ").includes(word)) : [];
      if (match.length === 1) {
        worker = match[0].id;
        rest = rest.replace(` ${word} `, "  ");
        break;
      }
    }
  }

  const q = rest
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w) && !/^[-–./]+$/.test(w))
    .join(" ")
    .slice(0, 100);
  return { ...(days ?? { period: current.period, from: current.from, to: current.to }), worker, show, q };
}
