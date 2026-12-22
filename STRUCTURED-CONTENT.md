# Structured Content base

This site is the base for Structured Content (SC) demos. One authored entry (an offer, a story, an event, a location) shows up on the website and in the app with no code change and no copy-paste. The website gets it as server-rendered HTML, so search engines and AI answers see the full content in the first response. The app reads the same JSON.

It's built to be cloned with CloneIt and rebranded: nothing in the code names the brand, the org or the site. The brand lives in one document, the site profile.

## Where things live

| What | Where |
|---|---|
| Site profile (brand, locale, currency, features, content types, app look and tabs) | `/en/data/site` (schema `site`) |
| Schemas (edit in the Schema Editor) | `models/*.json` in git, `/.da/forms/schemas/*.json` in Experience Workspace |
| Entries | `/en/<folder>/<slug>.json`, page at `/en/<folder>/<slug>`. Folders come from the profile's `types`: `locations`, `events`, `offers`, `stories` |
| Collections (hand-picked, ordered lists) | `/en/data/collections/{locations,events,offers,stories}` |
| Singletons | `/en/data/membership`, `/en/data/support-faq`, `/en/data/whats-new` |
| App screens | `/en/data/app/{home,offers,events,locations,circle}` (schema `screen`) |
| Web templates | `json2html/<schema>.html` plus `membership`, `support`, `whats-new` (Mustache) |
| Site data layer | `scripts/sc.js` |
| Setup (config, publish, index) | `sc.setup.json` + `tools/sc-setup/sc-setup.mjs` |
| App document (Frescopa app) | `/en/app/experience` (schema `frescopa-app`, `models/frescopa-app.json`): tabs, screens over the collections, brand, Home rows. Read by [scdemos/frescopa-app](https://github.com/scdemos/frescopa-app) with `?site=demo-sc` |
| App (prototype, still running) | [scdemos/frescopa-sc-app](https://github.com/scdemos/frescopa-sc-app), hosted at https://scdemos.github.io/frescopa-sc-app/, reads `/en/data/site` and `/en/data/app/*` |
| Form definitions and option lists (sheets) | `/en/forms/` (never under `/en/data/`, which opens in the Structured Content editor) |
| Replaced pages, sheets and documents | `/archive/...` in Experience Workspace |

An entry and its page share a path: `/en/offers/member-week` is the page, `/en/offers/member-week.json` is the same entry as JSON for the app. Add `.json` to any detail page and you get its content. Entries reference each other by that path: an event's `location` is `/en/locations/new-york`, a collection's `items` are entry paths. Data that isn't a page (the profile, collections, app screens, singletons) lives under `/en/data/`.

## Content model

| Layer | Schemas | Notes |
|---|---|---|
| Topics | `location`, `event`, `offer`, `story` | One document each, a page each, in the app. They describe the thing, never its layout. |
| Singletons | `membership`, `faq-set`, `update-feed` | Rendered as whole pages; membership is hidden when the profile's `features.loyalty` is false. |
| Lists | `collection` | `type` (a schema name) and ordered `items`. |
| App | `screen` | `sections[]` of `{ component, title, source, limit }`; `component` is what the app can draw. |
| Site | `site` | The profile. Its `types` list says which entry folders exist and what the brand calls them (a `location` is a "House" for Frescopa, a "Hotel" for a hotel brand). |

Enums (event types, story categories, offer audiences) are Frescopa's values. They're there so authors get dropdowns; a rebrand changes them in the clone's schemas. No code depends on their values.

## How a page gets rendered

```
Experience Workspace (SC editor)
  └─ /en/offers/member-week.json             ← preview / publish
        ├─ JSON2HTML overlay (content.overlay in the site config)
        │    /en/offers/member-week  ← json2html/offer.html → hero, offer-summary,
        │                               cards, table, faq blocks; the normal EDS page
        ├─ Listing blocks (catalog, events, locations) read a collection
        └─ App reads the JSON and the SC query index
```

`tools/sc-setup` writes the JSON2HTML config from the profile: one rule per type folder (`/en/<folder>/` → `https://main--<site>--<org>.aem.page/en/<folder>/{{id}}.json`, template `/json2html/<schema>.html`, and `relativeURLPrefix` for that folder so the entry's relative images resolve on this site) plus the singleton pages in `sc.setup.json`. Templates contain no host and no brand name, so they work unchanged in a clone.

Paths that don't match get a 404 from the worker, so authored pages are unaffected. Rich text in the JSON (story body, event details, FAQ answers) is cleaned by the EDS pipeline when the page is previewed. The app runs its own allowlist sanitizer.

## Setting a site up: `tools/sc-setup`

```
node tools/sc-setup/sc-setup.mjs --org scdemos --site <site> [--steps config,publish,index,verify] [--tier preview|live|both] [--dry-run]
```

Run it after a CloneIt clone, after changing the profile's `types`, or to repair a site. It uses `AEM_TOKEN` or the token from the da-auth helper (`~/.aem/da-token.json`), writes only to the given site, and compares before writing, so it's safe to rerun.

| Step | What it does |
|---|---|
| config | JSON2HTML rules, the site's `content.overlay`, `editor.path` rows (form editor for `/en/data` and each type folder), page index config (`tools/sc-setup/query.yaml`) |
| publish | Preview, then live: entries first, then `/en/data` documents, then the pages JSON2HTML renders (a page renders from its entry, so order matters) |
| index | Page index job (waits for it), then the SC query index: rebuild, and reindex every SC document by its `.json` path |
| verify | Per tier and type: the page renders with an `<h1>`, the JSON is there, no base host leaks into a clone, the query index count matches the entries |

Why the index order matters: the page index job also refreshes the SC index for every page, and an entry's page shares the entry's path, so it would replace the entry's data with the page's. A single page publish doesn't do this; only the site-wide job does.

## Publishing an entry

1. Edit the entry in the SC editor, then preview and publish it.
2. Preview and publish its page path (`/en/offers/member-week`), so JSON2HTML renders the new HTML.
3. Reindex it: `POST https://sc-api.aem.services/{preview|live}/<org>/<site>/query.json` with `{"paths":["en/offers/member-week.json"]}`.

Listing pages and the app pick up changes on the next load: they read the JSON directly.

## The app

One hosted app for every site built from this base: `https://scdemos.github.io/frescopa-sc-app/?site=<org>/<site>` (`&tier=live` for published content, `&locale=xx` for another language root). It reads the site profile for its name, colours, font, tabs and labels, and the screen documents for what each tab shows. A clone works as soon as its content is published; a rebrand changes the profile and the screens, not the app. Only `scdemos` sites can be selected.

## Clone and rebrand

1. Clone with CloneIt (template "Structured Content", `demo-sc`).
2. Run `tools/sc-setup` on the new site (CloneIt copies files and editor config but not the overlay, ordered publishing or the SC index yet).
3. Rebrand with the `customer-demo` skill: map the customer's content to the types (and add types), edit the profile, schemas' enums, entries, collections, screens and templates, then rerun `tools/sc-setup`.
4. Open the app with `?site=<org>/<site>`.

## Query index and GraphQL (app)

`https://sc-api.aem.services/preview/<org>/<site>/query.json?q=schemaName:event location:"/en/locations/new-york"` returns the full nested JSON of every matching entry. GraphQL works too: `q={ results(q: "schemaName:offer") { data { path data } } }`. The shared app (`frescopa-app`) lists the result of a query in any screen or Home row: `query:schemaName:event price:free` as its List in `/en/app/experience`, as the *Free events* row does. The index doesn't follow edits: reindex an entry after you change it (see *Publishing an entry*). The prototype app's location screen takes its events from the events collection, and its offers from a query on their `eyebrow` (`schemaName:offer eyebrow:"<city>"`).

## Demo script (10 minutes)

1. **The model.** Open the Schema Editor (Experience Workspace → Apps → Manage Schemas) and show `offer`: nested objects, arrays of objects, enums, patterns, image fields.
2. **One document, deep structure.** Open `/en/offers/member-week` in the SC editor. The outline shows the glance rows, four highlights, a tier comparison table and five FAQs, all one document.
3. **Same entry, web page.** Open https://main--demo-sc--scdemos.aem.page/en/offers/member-week and view source: the whole page is in the first HTML response, built from the entry by JSON2HTML and decorated by the site's own blocks.
4. **Same entry, app.** Open https://scdemos.github.io/frescopa-sc-app/. The home screen is the `screen` document `/en/data/app/home`; reorder its sections in the SC editor and reload the app. The request panel shows every call.
5. **Change once, see it twice.** Edit the Member Week headline, preview the entry and the page. The website and the app both show it.
6. **References.** Open `/en/events/open-house` ("Where" resolves the location entry), then `/en/locations/new-york` (lists only the events there). In the app, the location screen finds its events in the events collection.
7. **Lists without copy-paste.** `/en/offers`, `/en/events`, `/en/locations` and the home page read collections. Reorder `/en/data/collections/events` and reload.
8. **Rebrand.** Change `app.name` and a colour in `/en/data/site`, preview, reload the app.

## Known limits

- Images must be uploaded next to the entry (relative `./media_…` values). Absolute asset URLs (for example AEM Assets) are left as they are by JSON2HTML but haven't been tried.
- JSON-LD is still built in the browser by `scripts/schema.js` from the rendered blocks.
- Template headings ("What's on here", "Good to know") are English text in `json2html/*.html`; a clone in another language edits its templates.
- The site is English only; the German pages were archived.
- The JSON2HTML rules read entries from the preview host (`.aem.page`) for preview and live alike, so a live detail page shows the entry's previewed version, not only what was published. Pointing live at `.aem.live` needs a rule set per tier.
- A bulk page preview or publish can empty the Structured Content query index. Run `node tools/sc-setup/sc-setup.mjs --org scdemos --site <site> --steps index,verify --tier preview` (or `--tier live`) for the tier you wrote.
- A form field can take its options from a collection (`/en/data/collections/locations.json`): the value is the entry's slug, the label its name.
