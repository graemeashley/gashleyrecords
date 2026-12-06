# gashleyrecords.com

The G.ASHLEY Records website, deployed on Netlify.

- `index.html`: the site
- `stores.json`: dig map shops and records
- `newcops.json`: backup snapshot for New Cops
- `netlify/functions/newcops.mjs`: fetches the newest Discogs additions using the private `DISCOGS_TOKEN` environment variable, served at `/api/newcops`
