# Halisi Spaces

Offices, godowns and shops in Nairobi. Each one visited, title-searched and dated before anyone sees it.

**Live:** https://halisi.vorainternational.com · Made by [Vora](https://vorainternational.com)

## Run it

```
npm start            # http://localhost:3000, with the same security headers as the live site
npm test             # a real browser clicks through everything (needs Python and Playwright)
npm run test:devices  # every page on 15 screen sizes, from a small phone to a wide screen
npm run pages         # rebuild /offices, /godowns, /shops and the sitemap after changing index.html
npm run format       # tidy the code
```

`npm run pages` also joins the front site's scripts and styles into `public/a/`. Run it after every change, then commit. What is in `public/` is what goes live. Every push to `main` deploys.

## Real data

Data is in Supabase (organisation Vora, project `halisi-spaces`, Frankfurt), reached through `/db` (see `vercel.json`). While no real space is live, the site shows the samples and says so.

| Address | Who | What |
| --- | --- | --- |
| `/admin` | Runs Halisi | Requests, checks, viewings, papers, numbers, people |
| `/manage` | Admins | Add and edit a space, with photos |
| `/team` | Visits spaces | Their own route, the visit form, viewings they host |
| `/owner` | Owners | Their own spaces, visits, offers, agreements, files |

- There is no sign-up page. An admin makes a private link under People (once, 7 days), and the person picks a password. A forgotten password is a new link.
- The database itself decides who sees and changes what. Its set-up is in `database/`, run in order. The link is opened by the server function in `supabase/functions/join`.
- Add `?sample` to a portal's address to see it with sample data, on this device only.
- `/HS-0201` is one space on its own address, with its photo for WhatsApp and Google (`api/space.js`).

Tests need a Postgres on this computer and [PostgREST](https://github.com/PostgREST/postgrest/releases). They use the real rules on a throw-away database, never the live one:

```
POSTGREST=/path/to/postgrest node tests/local_db.mjs
DB=http://localhost:3099 PORT=3022 npm start
python3 tests/rules_test.py                             # tries to break in
python3 tests/portal_test.py http://localhost:3022/     # visitor, owner, admin and team, start to finish
python3 tests/manage_test.py http://localhost:3022/
```

## Where things are

| File | What it does |
| --- | --- |
| `public/js/config.js` | WhatsApp number and links. Start here. |
| `public/js/store.js` | The data a page works with, and the sample listings (`seed`) |
| `public/js/live.js` | Signing in to a portal, and sending each change to the database |
| `public/js/pages.js` | Search, space, compare, shortlist |
| `public/js/card.js` | How a space looks: photo, card, dated stamp |
| `public/js/app.js` | Footer, page switching, search |
| `public/js/home.js` | Front page motion: phone, sideways words, line, numbers, row |
| `public/js/nav.js` | Header links, panel, phone menu |
| `scripts/drawing.py` | Draws the front building: `pip install shapely`, then `python3 scripts/drawing.py` |
| `public/css/phone.css` | The live screens inside the two phones |
| `public/css/` | `base` (shared), `spaces` (pages), `home` |
| `tests/customer_test.py` | The customer test |
| `tests/attack_test.py` | Spam, code in the address, closed doors, and very slow internet |
| `scripts/draw.py` | Opens every page once and keeps what it looks like, so pages arrive already drawn (needs Playwright; part of `npm run pages`) |
| `scripts/lost.py` | Draws the 404 and the “not now” sign |
| `api/list.js`, `api/space.js` | Write the spaces of this minute into the page before it is sent |

## Before real customers

- [ ] Add the first real space at `/manage`. The samples go away by themselves
- [x] Google can list the site. The address is set once, in `scripts/site.mjs`; `/sitemap.xml` is made by `api/sitemap.js`
- [ ] Registration with the Data Commissioner, and an advocate reads the privacy page and the terms. We now hold IDs and title deeds
- [ ] Estate agent registration (EARB), or a registered agent to work with

## Credits

Schibsted Grotesk and Geist Mono (SIL Open Font License). Photos from Unsplash (Unsplash License). The front building is our own drawing, made by `scripts/drawing.py`.
The Halisi name, logo and code belong to Vora. All rights reserved.
