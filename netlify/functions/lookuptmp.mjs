// Temporary: finds specific records in the collection so the dig map can link the exact copies.
// Returns only matches for the fixed searches below. Will be removed right after use.
const Q = ["Barrington Levy", "Satta", "Island Issues", "Freaked", "Nica", "Robot", "Calyn"];
export default async () => {
  const token = Netlify.env.get("DISCOGS_TOKEN");
  const H = { Authorization: `Discogs token=${token}`, "User-Agent": "GAshleyRecordsSite/1.0" };
  const user = (await (await fetch("https://api.discogs.com/oauth/identity", { headers: H })).json()).username;
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const r = await fetch(`https://api.discogs.com/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}`, { headers: H });
    if (!r.ok) break;
    const j = await r.json();
    for (const it of j.releases || []) {
      const b = it.basic_information || {};
      const text = `${(b.artists || []).map((a) => a.name).join(", ")} - ${b.title}`;
      if (Q.some((q) => text.toLowerCase().includes(q.toLowerCase())))
        out.push({ id: b.id, text, year: b.year, fmt: (b.formats || []).map((f) => [f.name, ...(f.descriptions || [])].join(" ")).join("; "), label: ((b.labels || [])[0] || {}).name });
    }
    if (page >= (j.pagination?.pages || 1)) break;
  }
  return Response.json(out, { headers: { "Cache-Control": "no-store" } });
};
export const config = { path: "/api/lookup-tmp" };
