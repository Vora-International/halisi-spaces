# Halisi Spaces

Offices, godowns and shops in Nairobi. Each one visited, title-searched and dated before anyone sees it.

**Live:** https://halisi-spaces.vercel.app · Made by [Vora](https://vorainternational.com)

## Run it

```
npm start            # http://localhost:3000, with the same security headers as the live site
npm test             # a real browser clicks through everything (needs Python and Playwright)
npm run test:devices  # every page on 15 screen sizes, from a small phone to a wide screen
npm run pages         # rebuild /offices, /godowns, /shops and the sitemap after changing index.html
npm run format       # tidy the code
```

`npm run pages` also joins the front site's scripts and styles into `public/a/`. Run it after every change, then commit. What is in `public/` is what goes live. Every push to `main` deploys.

## Real spaces

The team signs in at `/manage` and adds spaces with photos. While none is live, the site shows the samples and says so.

- Data is in Supabase (organisation Vora, project `halisi-spaces`, Frankfurt), reached through `/db` (see `vercel.json`).
- Who may sign in: a user made by hand in Supabase, whose email is also in the table `private.staff`. There is no sign-up page.
- The database itself decides who sees and changes what. Its set-up is in `database/`.
- Test it: `node tests/fake_db.mjs`, then `DB=http://localhost:3099 PORT=3022 npm start`, then `python3 tests/manage_test.py`.

## Where things are

| File | What it does |
| --- | --- |
| `public/js/config.js` | WhatsApp number and links. Start here. |
| `public/js/store.js` | All data and the sample listings (`seed`) |
| `public/js/pages.js` | Search, space, compare, shortlist, listing form, owner portal, team checks, site visit |
| `public/js/card.js` | How a space looks: photo, card, dated stamp |
| `public/js/app.js` | Footer, page switching, search, fee calculator |
| `public/js/home.js` | Front page motion: phone, sideways words, line, numbers, row |
| `public/js/nav.js` | Header links, panel, phone menu |
| `scripts/drawing.py` | Draws the front building: `pip install shapely`, then `python3 scripts/drawing.py` |
| `public/css/phone.css` | The live screens inside the two phones |
| `public/css/` | `base` (shared), `spaces` (pages), `home` |
| `tests/customer_test.py` | The customer test |

## Before real customers

- [ ] Add the first real space at `/manage`. The samples go away by themselves
- [ ] Remove the `noindex` line in `public/index.html`, then `npm run pages`, so Google can list the site
- [ ] Requests still travel by WhatsApp. The owner, admin and team portals are open demos with sample data
- [ ] Privacy policy, and registration with the Data Commissioner

## Credits

Schibsted Grotesk and Geist Mono (SIL Open Font License). Photos from Unsplash (Unsplash License). The front building is our own drawing, made by `scripts/drawing.py`.
The Halisi name, logo and code belong to Vora. All rights reserved.
