// Temporary: lists collection records by style so Graeme can plan a mix. Removed right after use.
let CACHE = null;
const load = async () => {
  if (CACHE) return CACHE;
  const token = Netlify.env.get("DISCOGS_TOKEN");
  const H = { Authorization: `Discogs token=${token}`, "User-Agent": "GAshleyRecordsSite/1.0" };
  const user = (await (await fetch("https://api.discogs.com/oauth/identity", { headers: H })).json()).username;
  const out = [];
  for (let page = 1; page <= 30; page++) {
    const r = await fetch(`https://api.discogs.com/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}`, { headers: H });
    if (!r.ok) break;
    const j = await r.json();
    for (const it of j.releases || []) {
      const b = it.basic_information || {};
      out.push({ id: b.id, a: (b.artists || []).map((x) => x.name.replace(/ \(\d+\)$/, "")).join(", "), t: b.title, y: b.year,
        f: ((b.formats || [])[0] || {}).name || "", d: (((b.formats || [])[0] || {}).descriptions || []).join(" "),
        g: b.genres || [], s: b.styles || [] });
    }
    if (page >= (j.pagination?.pages || 1)) break;
  }
  return (CACHE = out);
};
export default async (req) => {
  const q = new URL(req.url).searchParams, all = await load();
  if (q.get("counts")) {
    const c = {};
    for (const r of all) for (const s of [...r.g.map((x) => "G:" + x), ...r.s]) c[s] = (c[s] || 0) + 1;
    return new Response(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join("\n") + `\nTOTAL ${all.length}`, { headers: { "Cache-Control": "no-store" } });
  }
  const want = (q.get("styles") || "").split(",").filter(Boolean), not = (q.get("not") || "").split(",").filter(Boolean);
  const off = +q.get("offset") || 0, lim = +q.get("limit") || 60;
  const kw = (q.get("kw") || "").toLowerCase().split(",").filter(Boolean);
  const hit = all.filter((r) => kw.some((k) => (r.t + ' ' + r.a).toLowerCase().includes(k)) || want.some((w) => r.s.includes(w) || r.g.includes(w)) && !not.some((w) => r.s.includes(w)))
    .sort((a, b) => a.a.localeCompare(b.a));
  const lines = hit.slice(off, off + lim).map((r, i) => `${off + i + 1}. ${r.id} | ${r.a} - ${r.t} | ${r.y || "?"} | ${r.f} ${r.d} | ${r.s.join("/")}`);
  return new Response(`MATCHES ${hit.length}\n` + lines.join("\n"), { headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
};
export const config = { path: "/api/lookup-tmp" };
