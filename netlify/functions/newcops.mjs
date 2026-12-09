// New Cops: the 12 most recent additions to Graeme's Discogs collection.
// Runs on Netlify, so the Discogs token (DISCOGS_TOKEN, set in Netlify's
// environment variables) never reaches the browser.
// The username is looked up from the token, so it never appears in this code.
let USER = null;
const HEADERS = (token) => ({
  Authorization: `Discogs token=${token}`,
  "User-Agent": "GAshleyRecordsSite/1.0 +https://gashleyrecords.com",
});

const clean = (name) => String(name || "").replace(/ \(\d+\)$/, "").replace(/\*$/, "");

export default async () => {
  const token = Netlify.env.get("DISCOGS_TOKEN");
  if (!token) {
    return Response.json({ error: "DISCOGS_TOKEN is not set" }, { status: 500 });
  }

  if (!USER) {
    const who = await fetch("https://api.discogs.com/oauth/identity", { headers: HEADERS(token) });
    if (!who.ok) return Response.json({ error: `Discogs answered ${who.status}` }, { status: 502 });
    USER = (await who.json()).username;
  }

  const url = `https://api.discogs.com/users/${encodeURIComponent(USER)}/collection/folders/0/releases?sort=added&sort_order=desc&per_page=12`;
  const res = await fetch(url, { headers: HEADERS(token) });

  if (!res.ok) {
    return Response.json({ error: `Discogs answered ${res.status}` }, { status: 502 });
  }

  const data = await res.json();
  const records = (data.releases || []).map((r) => {
    const b = r.basic_information || {};
    const label = (b.labels || [])[0] || {};
    const format = (b.formats || [])[0] || {};
    return {
      artist: (b.artists || []).map((a) => clean(a.name)).join(", "),
      title: b.title || "",
      label: label.name || "",
      cat: label.catno || "",
      fmt: [format.name, ...(format.descriptions || [])].filter(Boolean).slice(0, 2).join(", ") + (b.year ? `, ${b.year}` : ""),
      img: b.cover_image || "",
      url: b.id ? `https://www.discogs.com/release/${Number(b.id)}` : "",
      added: r.date_added || "",
    };
  });

  return Response.json(
    { updated: new Date().toISOString(), records },
    {
      headers: {
        // Browsers re-check every 5 minutes; Netlify's CDN keeps a copy for 30 minutes
        // and serves the last good copy for up to a day if Discogs is down.
        "Cache-Control": "public, max-age=300",
        "Netlify-CDN-Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
      },
    }
  );
};

export const config = { path: "/api/newcops" };
