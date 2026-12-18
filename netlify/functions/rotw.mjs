// Record of the Week: finds the copy named in /rotw.json in Graeme's Discogs
// collection and returns only that record. The token and username stay here.
let USER = null;
const HEADERS = (token) => ({ Authorization: `Discogs token=${token}`, "User-Agent": "GAshleyRecordsSite/1.0 +https://gashleyrecords.com" });
const clean = (n) => String(n || "").replace(/ \(\d+\)$/, "").replace(/\*$/, "");
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export default async (req) => {
  const pick = await (await fetch(new URL("/rotw.json", req.url))).json().catch(() => null);
  if (!pick) return Response.json({ error: "no pick" }, { status: 500 });
  const token = Netlify.env.get("DISCOGS_TOKEN");
  if (!token) return Response.json({ ...pick, error: "no token" }, { status: 500 });
  if (!USER) {
    const who = await fetch("https://api.discogs.com/oauth/identity", { headers: HEADERS(token) });
    if (!who.ok) return Response.json({ ...pick, error: `Discogs ${who.status}` }, { status: 502 });
    USER = (await who.json()).username;
  }
  const want = { a: norm(pick.artist), t: norm(pick.title) };
  let hit = null;
  for (let page = 1; page <= 30 && !hit; page++) {
    const r = await fetch(`https://api.discogs.com/users/${encodeURIComponent(USER)}/collection/folders/0/releases?per_page=100&page=${page}`, { headers: HEADERS(token) });
    if (!r.ok) break;
    const j = await r.json();
    for (const it of j.releases || []) {
      const b = it.basic_information || {};
      const pickId = Number(pick.id) || 0;
      const match = pickId ? b.id === pickId
        : norm(b.title) === want.t && (b.artists || []).some((a) => norm(clean(a.name)) === want.a);
      if (match) { hit = b; break; }
    }
    if (page >= (j.pagination?.pages || 1)) break;
  }
  if (!hit) return Response.json({ ...pick, found: false });
  const label = (hit.labels || [])[0] || {}, f = (hit.formats || [])[0] || {};
  return Response.json({
    week: pick.week || "", spotify: pick.spotify || "", found: true,
    artist: (hit.artists || []).map((a) => clean(a.name)).join(", "),
    title: hit.title || pick.title,
    label: label.name || "", cat: label.catno || "", year: hit.year || "",
    fmt: [f.name, ...(f.descriptions || [])].filter(Boolean).slice(0, 3).join(", "),
    img: hit.cover_image || "",
    url: `https://www.discogs.com/release/${Number(hit.id)}`,
  }, { headers: { "Cache-Control": "public, max-age=300", "Netlify-CDN-Cache-Control": "public, durable, s-maxage=86400" } });
};
export const config = { path: "/api/rotw" };
