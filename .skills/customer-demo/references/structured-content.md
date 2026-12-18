# Structured Content mode

Read this when the run is in **Structured Content mode** (see *Inputs* in SKILL.md). In this file
"Structured Content" always means the content type, never the Solutions Consultant.

In this mode the demo keeps one source of content for two channels:

- **The website.** Detail pages (`/en/locations/austin`) are rendered by JSON2HTML from the entry's
  JSON (`/en/locations/austin.json`) with `json2html/<type>.html`, so the first response is full HTML
  (SEO/GEO friendly). Listing pages are ordinary pages whose blocks read collections.
- **The companion app.** `https://scdemos.github.io/frescopa-sc-app/?site=scdemos/<slug>` reads the
  same JSON: the site profile `/en/data/site.json` (brand, theme, tabs, labels, types, features),
  the app screens `/en/data/app/*.json`, the collections and the entries. The app has no customer
  code: everything customer-specific is content. A site without a profile still opens in the app
  (tabs built from its page index), but only a profile gives it the full experience.

The base explains the model in `STRUCTURED-CONTENT.md` (repo root). Read it first.

## Mode detection

**Never in a base.** `scdemos/demo` and `scdemos/demo-sc` are shared bases, not customer demos: stop
before any write when `git remote get-url origin` is either of them, or when `slug=` names one. The
target is always the CloneIt repo `scdemos/<slug>`, and every `sc-setup` call passes that slug.

| Repo has `sc.setup.json` | Prompt says | Mode |
|---|---|---|
| yes | anything but `content=pages` | Structured Content |
| yes | `content=pages` | Pages only. Retire the Structured Content documents and listings in phase 7 |
| no | `content=structured` or "structured content" | Pages only. Say in the one-line announcement that this demo was created from a base without Structured Content, and that the SC should create it in CloneIt from the **demo-sc** template to get it. Note it in the handoff. Don't port the model by hand |
| no | nothing | Pages only (the classic flow) |

## Locale

The base is set up for `/en/` (`sc.setup.json`: `locale`, `profile`, `pages`; the templates in
`json2html/` link to `/en/…`). Paths below say `/<locale>/`. For a demo in another language, first
change those `/en/` values in `sc.setup.json` and the templates to the demo's locale, and open the app
with `&locale=<locale>` (it reads `/<locale>/data/site` and defaults to `en`).

## Phase 3 (discover): classify every page type

For each page type in the discovery, decide **page** or **Structured Content**:

- **Structured Content** when the customer has several pages of one kind with the same fields,
  that a list, a filter, a card or an app would reuse: hotels, stores, branches, offers, events,
  articles, products, people, FAQs. Rule of thumb: 3+ pages that share a template.
- **Page** for one-offs and editorial layouts: home, about, landing pages, legal, contact, campaign
  pages, the 404. These stay ordinary DA documents with blocks, exactly as in the classic flow.

If no page type qualifies, the run is **pages only**: retire the base's Structured Content (as in
phase 7), keep the classic flow and don't run `sc-setup` (it needs at least one type).

Record the decision per page type in `run.json` (`contentModel: { <pageType>: 'page' | '<type>' }`)
and list it in the handoff.

## Phase 5 (map): map customer types onto the base types

The base ships `location`, `event`, `offer`, `story` (plus `collection`, `screen`, `site`,
`membership`, `faq-set`, `update-feed`). Map in this order:

1. **Reuse a base type and relabel it.** Hotels → `location`, packages → `offer`, magazine → `story`.
   Change only the **labels** (`types[].label`, `labelPlural`, the app tab labels) and keep the base
   folders (`locations`, `offers`, `stories`, `events`): the templates in `json2html/` link to those
   folders and their collections by path. Customer-facing URLs then read `/en/locations/<hotel>`;
   that's accepted. A different folder means updating every template link and collection source
   that names the old one. Keep the type id generic.
   **Replace the base's enum values** with the customer's in the clone's `models/` (offer
   `audience`, event types, story categories, …): they carry Frescopa wording, and required enums
   make customer entries fail validation otherwise. Keep type ids, field names and folders; run
   `sc-setup --steps schemas` afterwards.
2. **Add optional fields to a base type** when the customer has data the base lacks (a booking
   link, a services list). Add them to `models/<type>.json` as optional fields with generic names,
   and render them in `json2html/<type>.html` inside a Mustache section. Never rename or remove a
   field the app or another demo reads. Mustache looks a missing nested field up in the parent
   context, so give nested fields names the parent doesn't use (`points.intro` showed the page
   intro when it was empty).
3. **New type** only when nothing fits. Add `models/<type>.json`, `json2html/<type>.html` and a row in
   the profile's `types` (`id`, `folder`, labels): `sc-setup` takes the folders to route, index and
   verify from there. `tools/sc-setup/query.yaml` is the page index and needs no change. The app
   shows unknown types with its generic detail view, so a new type needs no app change. Offer the new
   type to the base (phase 6b) when it's generic.

**Drop base types the customer has no use for:** remove the type from the profile's `types`, remove
its app tab and every screen section, collection and listing block that points at it, and retire
its entries (see *retire* below), collection and listing page. The feature flags only do what the code reads:
`features.events: false` hides events in the app's location view, `features.loyalty: false` drops
the membership page and the app's tiers section. A singleton page whose document is gone
(`/en/data/membership`) is skipped by `sc-setup`; unpublish the page itself too.

## Phase 7 (content): entries, collections, profile, app screens

Write them after the brand and before the pages that list them.

- **Entries** at `/<locale>/<folder>/<slug>.json`, in the Structured Content envelope
  `{ "metadata": { "schemaName": "<type>", "title": "…" }, "data": { … } }`, real customer copy
  only. Images are uploaded next to the entry and referenced relatively
  (`./media_<hash>.jpg#width=…&height=…`); never hotlink.
- **Validate every document against its model** before upload, the shared `$ref`s included. A
  document that fails the schema doesn't open in the editor.
- **Collections** at `/<locale>/data/collections/<folder>.json` (schema `collection`, `items` = entry
  paths in the order the customer shows them). Listing pages and the app read these.
- **Site profile** `/<locale>/data/site.json`: `data.brand`, `data.app.name`, `data.app.theme` (the
  customer's colours), `data.app.font`, `data.app.tabs` (3–5, in the customer's words),
  `data.app.labels`, `data.types`, `data.features`. The model is `models/site.json`.
- **App screens** `/<locale>/data/app/<tab>.json` (schema `screen`): sections that point at
  collections or entries, titled in the customer's words. One screen per tab.
- **Retire every base entry, collection and screen**: copy it to `/drafts/demo-backup/` (with the base
  pages of 7a), then unpublish and unpreview it and remove it from its folder. An entry is published
  twice, as `<entry>.json` and as its page `<entry>`: retire both, then rebuild the indexes. The
  backup stays until the gates pass and goes with the page backup in the post-gate cleanup. No base
  entry may stay reachable: parity and the app both show it.
- **Sheets never go under `/<locale>/data/`.** That folder opens in the Structured Content editor
  (`editor.path`), where a sheet shows "Unsupported resource". Forms and option lists go in
  `/<locale>/forms/` (or `/forms/`). A form field can take its options from a collection
  (`options: /en/data/collections/locations.json`): the value is the entry slug, the label its name.
- **Listing pages** (`/en/locations`, `/en/offers`, …) are ordinary pages; their listing block reads
  the collection.

## Wire it up: `tools/sc-setup`

During the build (phase 7) work on **preview only**: after the pages are previewed, run

```
node tools/sc-setup/sc-setup.mjs --org scdemos --site <slug> --tier preview
```

Publishing waits for the gates like everything else: once phase 10a passes, run it again with
`--tier live --steps publish,index,verify`.

`--tier` covers publishing and indexing only. The `schemas` and `config` steps are site-wide: the
editor's schemas, the JSON2HTML rules and the overlay apply to preview and live at once, and the
rules read entries from the preview host, so a live detail page shows the entry's previewed
content. That's a known limit of the base (`STRUCTURED-CONTENT.md`, Known limits), accepted because a
demo's live site isn't customer-facing until handoff.

It copies the models to the editor (`schemas`), writes the JSON2HTML rules, overlay, `editor.path`
and index config (`config`), previews and publishes entries, data and pages in order (`publish`),
rebuilds the Structured Content query index (`index`) and checks one page, its JSON and the index
counts per type (`verify`). Verify also fails on any non-Structured Content document in the data
folder. It must end with `done, no problems`.

**Rebuild the index after any bulk page preview or publish**, on the tier you just wrote: during the
build `--steps index,verify --tier preview`, after publishing `--steps index,verify --tier live`. A page
index job can empty the Structured Content query index (seen on demo-sc: every type dropped to 0
entries).

## QA additions (phases 9, 10a)

- Every detail page: HTTP 200, one H1, the entry's content in the **first response HTML**
  (`curl` the page, not the rendered DOM).
- Every listing page and listing block shows all entries of its collection.
- **The app**, at 390 px: open `https://scdemos.github.io/frescopa-sc-app/?site=scdemos/<slug>`
  (plus `&locale=<locale>` when it isn't `en`, and `&tier=live` after publishing). Check the customer's name and colours, every tab, one detail
  per type, that images load, and that no base (Frescopa) content shows anywhere. Add it to the
  parity matrix as an extra row ("App").
- Search for base copy across the published site: every page of the query index plus nav, footer
  and 404 must have no base brand mentions, metadata included (the search page kept them in the
  Four Seasons pilot).
- `sc-setup --steps verify --tier preview` passes during the build, and `--tier live` after publishing.

## Handoff additions

- Which page types are Structured Content and which are pages, and why.
- The app link (`?site=scdemos/<slug>`, plus `&locale=<locale>` when it isn't `en`), and the editor links for one entry per type
  (`https://da.live/form#/scdemos/<slug>/<locale>/<folder>/<entry-slug>`) and for the site profile.
- The demo story: edit an entry in the form editor, publish, and show it change on the website and
  in the app.
