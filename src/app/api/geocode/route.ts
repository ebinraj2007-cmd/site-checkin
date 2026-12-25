import { NextResponse } from "next/server";
import { apiUser, fail } from "@/lib/api";
import { lastJobSite } from "@/lib/jobs";
import { countriesForCallingCode, countryName } from "@/lib/phone";
import { getSettings } from "@/lib/settings";
import { isGoogleMapsFetchable, isValidLatLng, parseLocation, splitPlaceWords, type LatLng } from "@/lib/geo";

// Address search (OpenStreetMap Nominatim) and Google Maps short-link expansion for
// the job location picker. Managers only; one lookup per button press.
export async function GET(req: Request) {
  const user = await apiUser(req, { manager: true });
  if (user instanceof Response) return user;
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim();
  const link = params.get("url")?.trim();

  if (q) {
    const text = q.slice(0, 200);
    const lang = req.headers.get("accept-language") ?? "en";
    const [{ countryCode }, near] = await Promise.all([getSettings(), lastJobSite()]);
    const countries = countriesForCallingCode(countryCode);
    const own = countries.length > 0;
    const spaced = splitPlaceWords(text);
    // The company's own country first, then a search there that forgives spelling and prefers
    // places near the last job. Other countries only when nothing fits, and marked as such.
    const searches: [abroad: boolean, run: () => Promise<Place[] | null>][] = [
      ...(own ? [[false, () => nominatim(text, lang, countries)] as [boolean, () => Promise<Place[] | null>]] : []),
      [false, () => photon(spaced, countries, near)],
      [own, () => nominatim(text, lang, [])],
    ];
    let reached = false;
    for (const [abroad, run] of searches) {
      const results = await run();
      if (results) reached = true;
      if (results?.length) return NextResponse.json({ results, abroad });
    }
    if (!reached) return fail(502, "Address search isn't available right now. Tap the map instead.");
    return NextResponse.json({ results: [], abroad: false });
  }

  // Where to open the map before the company has any jobs: its own country.
  if (params.has("home")) {
    const countries = countriesForCallingCode((await getSettings()).countryCode);
    const found = countries.length === 1 ? await nominatim(countryName(countries[0]), "en", countries) : null;
    return NextResponse.json({ center: found?.[0] ? { lat: found[0].lat, lng: found[0].lng } : null });
  }

  if (link) {
    const point = await expandGoogleMapsLink(link).catch(() => null);
    if (!point) return fail(422, "Couldn't find a location in that link. Open it, then copy the full link from the address bar.");
    return NextResponse.json(point);
  }

  return fail(400, "Nothing to look up.");
}

// Follows up to 5 redirects, fetching only Google Maps hosts; stops at the first address
// that has coordinates in it.
async function expandGoogleMapsLink(start: string): Promise<LatLng | null> {
  let current = start;
  for (let i = 0; i < 5; i++) {
    const direct = parseLocation(current);
    if (direct) return direct;
    if (!isGoogleMapsFetchable(current)) return null;
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; site-checkin)" },
      signal: AbortSignal.timeout(8000),
    });
    const next = res.headers.get("location");
    if (!next) {
      const body = await res.text();
      const embedded = body.match(/https:\/\/www\.google\.[^"'\s<>]+\/maps[^"'\s<>]*/)?.[0];
      return embedded ? parseLocation(embedded) : null;
    }
    current = new URL(next, current).toString();
  }
  return parseLocation(current);
}

type Place = { label: string; lat: number; lng: number };
const AGENT = "site-checkin/1.0 (job check-in web app)";

/** null when the service couldn't be reached. */
async function nominatim(q: string, lang: string, countries: string[]): Promise<Place[] | null> {
  const params = new URLSearchParams({ format: "jsonv2", limit: "5", q });
  if (countries.length) params.set("countrycodes", countries.join(",").toLowerCase());
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { "User-Agent": AGENT, "Accept-Language": lang },
    signal: AbortSignal.timeout(6000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const data = (await res.json().catch(() => [])) as { display_name: string; lat: string; lon: string }[];
  return data
    .map((r) => ({ label: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }))
    .filter((r) => isValidLatLng(r.lat, r.lng));
}

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Partial<Record<"name" | "street" | "district" | "city" | "state" | "country" | "countrycode", string>>;
};

/** Photon, also on OpenStreetMap data: tolerates typos and prefers places near `near`. */
async function photon(q: string, countries: string[], near: LatLng | null): Promise<Place[] | null> {
  const params = new URLSearchParams({ q, limit: "15", lang: "en" });
  if (near) {
    params.set("lat", String(near.lat));
    params.set("lon", String(near.lng));
  }
  const res = await fetch(`https://photon.komoot.io/api/?${params}`, {
    headers: { "User-Agent": AGENT },
    signal: AbortSignal.timeout(6000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { features?: PhotonFeature[] };
  return (data.features ?? [])
    .filter((f) => !countries.length || countries.includes(f.properties?.countrycode?.toUpperCase() ?? ""))
    .map((f) => {
      const p = f.properties ?? {};
      const [lng, lat] = f.geometry?.coordinates ?? [NaN, NaN];
      const parts = [p.name, p.street, p.district, p.city, p.state, p.country].filter(Boolean);
      return { label: [...new Set(parts)].join(", "), lat, lng };
    })
    .filter((r) => r.label && isValidLatLng(r.lat, r.lng))
    .slice(0, 5);
}
