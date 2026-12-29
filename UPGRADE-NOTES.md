# Fleet OS round-two upgrade — state

## Done in the working tree
1. `src/i18n.js` — bilingual dictionary (UI strings + data names), `langFromReq`, `dirFor`,
   `translateText`, `translateHtml` (fixed: Arabic now strips the English half too; form values protected).
2. `src/views/layout.js` — `setLang`/`getLang`, `doc()` translates the whole page and sets `lang`/`dir`,
   truck logo lockup (`logoMark`) + subtitle in brand, `langSwitch()` pill linking `/lang/<code>`,
   drawer toggle in the topbar, `الموظفون` nav item, pricing nav/footer links removed, CTA is «دخول».
3. `src/views/landing.js` — pricing/plans section removed, CTA is «دخول».
4. `server.js` — per-request language (`lang` cookie + `?lang=`), `Set-Cookie` on every HTML response,
   `/lang/:code` route, CRUD: shipments create + delete (cascades cash/pods/events/stops),
   vehicles create + delete, staff list/create/delete with self-delete and last-admin guards.
5. `src/views/app.js` — add-shipment form + per-row delete, add-vehicle form + per-row delete, `staffPage`.
6. `src/views/mobile.js` — logo mark in both phone app headers.
7. `public/styles.css` — logo/lang/drawer/responsive block: drawer sidebar <900px, stacked-card tables
   <700px, header row force-hidden <768px, LTR mirroring (`html[dir="ltr"]` body/shell/main/content + sidebar order).

## Still to do
1. **Landing page copy in English.** Dashboard/shipments/fleet/staff/customers/reports are clean; the
   marketing page (`src/views/landing.js`) still has Arabic paragraphs and headings not yet in `DATA_EN`.
   Everything left in the dashboard routes is inside `value="..."` attributes (select options the server
   filters on Arabic values), which is intended and matches Build Manager.
2. Re-check the English scan of all 15 routes after that.
3. Screenshots on a clean `rm -rf data` boot: landing AR/EN, login AR/EN, dashboard AR/EN,
   shipments AR with a created record, delete confirmation + record gone, staff page with an added admin,
   fleet page, both phone apps at 390, dashboard at 390/768/1280/1920.
4. Commit + archive `/workspace/apps/fleet-os-v2.tar.gz` and report to the parent.

Note: no GitHub credentials in this environment — push must be done by the deploy agent.
