# PRB HQ Admin — rebuild

A faithful rebuild of the POS HQ admin console, running entirely on fixtures:
no API, no sign-in.

Live: https://liu-1502.github.io/prb-hq-admin/

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5180 — it opens signed in on Register closes.

For the production build, `npm run build` then `npm start`, which serves
`build/client` on the same port. It is a static SPA: every path falls back to
`index.html`, so deep links work without a server.

## Deploy (GitHub Pages)

The site is the `gh-pages` branch: the static build, served under
`/prb-hq-admin/`. `main` holds the source only.

```
npm run build:pages
```

builds with `BASE_PATH=/prb-hq-admin/` (vite `base` and the router's
`basename`), copies `index.html` to `404.html` so a deep link such as
`/prb-hq-admin/closes` loads the app, and adds `.nojekyll`. Publish
`build/client` to `gh-pages`. Files in `public/` are addressed through
[`asset()`](app/lib/asset.ts), never from the domain root.

## What is here

Same stack as the original: React Router v7 in SPA mode, Tailwind v4, Base UI,
TanStack Query and Table, zustand, sonner. Icons are Lucide, as in the POS
(the original uses Tabler). Type is
Inter (the POS face); figures use Inter's tabular digits.

| Area | Screens |
| --- | --- |
| In the sidebar | Register closes, Stock · Menu (dishes / categories / modifier groups), Stock items, Discounts, Synonyms · Outlets, Floor plan, Tenders · Staff & roles, Audit log · Assistant ("Ask assistant" under the logo, opens a side panel) |
| Opened from another screen | Outlet detail (its own Settings / Tills / Hub tabs), Dish detail, Stock history, Load counted stock |
| Built but hidden from the sidebar (`live: false` in `app/shell/nav.ts`, as in the original) | Dashboard (opens the first sidebar entry), Promotions, Requests, Suppliers, Daily sales, Refunds & voids |
| Outside the shell | Sign in, Invite, Forgot password, Reset password, Not found |

That is the original's 25 URLs plus `/tenders`, which the original does not
have (see the PRD gaps below). To show a hidden screen
in the sidebar, flip its `live` flag in [`app/shell/nav.ts`](app/shell/nav.ts).

## Layout

```
app/
  app.css          design tokens, Tailwind theme, the console's custom utilities
  root.tsx         document shell, theme, query client, toaster
  routes.ts        the route table
  routes/          one file per screen
  shell/           sidebar (with the account), top bar, nav model,
                   change-password dialog
  components/      shared pieces (tables, states, panels, filter bar…)
  components/ui/   primitives (button, badge, input, select, dialog, menu, toast…)
  lib/             formatting, class merge, stores, CSV reader, image checks,
                   mocked write latency
  mock/            fixtures + the hooks the screens read them through
```

### Table columns

Every table orders its columns by what the reader came for: the thing (name),
then its state, then the number that decides the next action, then reference
detail, with housekeeping (sort order, codes, IP, source links) last.
`TableCell` and the `DataTable` column `meta` take `emphasis`: `"strong"`
(semibold) for the one value a row is read for — SST and service charge on
Outlets, unit cost on Stock items, on hand on Stock, the change on Stock
history, line cost on a recipe, the discount value — and `"quiet"` (secondary
grey) for supporting values such as timestamps, expected and counted cash
beside the over / short badge, and employee codes.

## Data

The pilot's floor plan is the real room: the dine-in tables, the L-shaped
counter and the room's size are those of `prototypes/till-v2.html` (`FLOOR`,
`S.marks`, `S.areas`, one area named "Dining room").

`app/mock/data.ts` mirrors what the dev console shows: 2 outlets, 10 tills,
5 categories, 4 modifier groups, 14 dishes, 32 discounts, 40 stock items,
12 register closes, 10 synonyms, 15 staff, 18 sign-in events. `app/mock/demo.ts`
holds the second, made-up chain the original uses for its own demo screens
(Promotions, Requests, Suppliers, Daily sales, Refunds & voids).

Writes (save, archive, approve…) show the real dialogs, in-flight labels and
toasts, but do not change the fixtures.

To exercise the loading, error and empty states, set `MOCK_STATE` in
[`app/lib/resolve.ts`](app/lib/resolve.ts) to `"loading"`, `"error"` or
`"empty"`. All 35 queries go through it.

Google Fonts is the only request that leaves the machine; everything else,
dish photos included, is served from the project.

## Deliberate differences from the original

- **The design system is 02_Whitelabel Base, with the POS brand.** Every
  colour token in [`app/app.css`](app/app.css) takes its value from the
  Whitelabel Base Figma file (text #262626 / #737373, borders #e5e5e5, fills
  #fafafa / #f5f5f5, Informative / Success / Warning / Error as the DS defines
  them), and the type scale is the DS's (Inter, sm 14/24, lg 18/32). The DS's
  blue brand is replaced by the POS brand #0b5144 and its tints. Token names
  stayed the console's own, so no component was renamed; values the DS does
  not have are marked `(derived)` in the file. Success is the DS's green
  #28a228, as decided earlier. Warning text #f9a006 on #fffbeb reaches only
  2.01:1, and is kept as the DS has it.

  The components follow the DS's component sets, read from the exported
  `.fig` (its `canvas.fig` is kiwi-encoded; decoded to JSON and each set's
  variants dumped), with two exceptions decided against the DS: buttons keep
  the original console's style (border, raised bevel, 15px text) and take
  only the DS radius, 12px like the inputs, where the DS draws pills; the
  sidebar stays the light one, where the DS's is dark; and text sits on
  even steps only — 12, 14 (fields, buttons, labels, tabs), 16 (panel
  titles), 18 (dialog titles), 24 — where the DS sets fields at 16/24,
  which read too large here. Inputs and selects are 40 tall, r12, 16/24, with the brand border
  while typing; checkboxes 16px r4; the toggle 51x31, dark grey off; page tabs
  14/20 semibold with a 3px brand underline, in-page tabs as pills; badges
  round with a 1px border in the state colour, 12/16; table cells with a
  semibold header on #fafafa — but 14/20 padded 14 above and below and 16 at
  the sides, so a one-line row is 48px, not the DS's 16/24 padded 16 (56px), by
  decision: HQ is read with a mouse and scanned in long lists. Cells pad 12 at
  the sides (DS 16) and set figures in Inter's tabular digits instead of IBM
  Plex Mono, so every table fits a 1280px screen with the sidebar open without
  a sideways scroll (the widest, Register closes, needs 975px of the 990px).
  Headers and figures never wrap; names and dates wrap when the page is
  narrower. Badges and row buttons reach into the padding so they don't
  stretch the row; dialogs r16 with no
  border, the DS's 68% black overlay and padding 16/24 — every dialog centred
  like a confirmation (title and description in the middle, the close button
  in the corner), its field controls the dialog's full width whatever width
  the page gave them, and its footer buttons sharing the width equally; text
  fields always carry a placeholder ("e.g. 4", "name@company.com") and, while
  focused and filled, a clear button (×) at the end that empties them and
  keeps the focus — not on date, time, number, password or locked fields,
  and a unit beside the field (kg, %, hours) moves left to make room
  ([`input.tsx`](app/components/ui/input.tsx)); toasts as the DS
  alert (Size=md, Border=Yes): the state's tinted surface with a 1px rule in
  its colour, r12, padding 8, a filled 20px icon, 14/24 semibold title, 12/16
  grey description, no shadow — the white Notification sank into the page.
  The surfaces are `--alert-*` in app.css, because Sonner redefines
  `--success-bg` and the like inside the toaster. Not in the DS, so derived: menus
  and input hover.
- **IBM Plex Mono stays** for figures, codes and ids, as in the original
  console. The POS ships no mono face at all — it sets
  `font-variant-numeric: tabular-nums` on Inter instead — so this is the one
  place the type does not follow the POS.
- **Seats are editable at HQ.** NR-24 says "HQ can read the floor plan and
  does not edit it", and NR-02 makes the outlet the only writer of its own
  setup. Clicking a table on the Floor plan screen opens a dialog that sets its
  capacity anyway — a decision taken with that rule in view. Only the seat
  count: tables are still added, hidden and moved at the outlet. If the hub
  ever writes seats at the same time, this is the field that will conflict.
- **A whole row opens its page** on Outlets and on the Menu dish tables (the
  Dishes tab and the dishes under a category), with a chevron at its end; the
  original links only the name. With the green brand the link colour
  (`accent-700`, `#0a483c`) sits at 1.49:1 against body text and is not
  underlined, so a name no longer reads as a link. The row carries the cue
  instead ([`row-link.tsx`](app/components/row-link.tsx), and `rowHref` on
  [`DataTable`](app/components/data-table.tsx)); the name stays a real link
  for keyboard and screen readers, and underlines while its row is hovered.
- **The outlet page is laid out like the till's Outlet setup** (`.su-*` in
  `prototypes/till-v2.html`), not as the original's form panels. The tab bar's rule
  runs the full width, and each tab is a column at most 860px wide, centred
  under it, of sections — a heading, a note, an action on the
  right — over a bordered block of rows, label and hint on the left, value or
  control on the right ([`setup.tsx`](app/components/setup.tsx)). Settings
  splits into Outlet, Tax and service charge, and Tables, with Reset and
  Save changes in a bar pinned to the foot of the screen that says when
  there are unsaved changes; a new till is added
  from the section's "Add till" as a row at the foot of the list, as the till
  adds a station. The Hub tab puts the hub first (it has to exist before the
  outlet can write at it): status as a dot and words with the last report,
  the enrolment code as a row with its button; then where the outlet writes,
  as a Hub / Cloud segmented control like the till's Routing rows, which
  still asks before it switches. The controls are the
  console's own, not the till's pill-shaped ones, so the page still matches
  the rest of HQ.
- **The page header lives in the top bar.** Each page's title, description
  and actions are portalled into the bar ([`PageHeader`](app/components/states.tsx),
  [`header-slot.ts`](app/lib/header-slot.ts)), so the actions stay in view
  however far the page scrolls and always sit at the right end. A detail page
  leads its title with its parent on the same line ("Outlets › PRB Pilot
  123") instead of a breadcrumb row that repeated the title. Titles are 18px.
  Page descriptions are rewritten to one short sentence (under 60
  characters) and held to one line, so the bar is the same height on every
  page; the original's ran to 198 characters and wrapped. What they explained
  about mechanics is dropped, except the one working instruction — "Leave an
  item empty to keep its balance" — which moved to the Counts panel of Load
  counted stock, where the counts are typed.
  Only seven pages keep a description, each one saying something the page
  does not show by itself: Menu (shared by every outlet), Stock items (the
  master list, not the balances), Tenders and Assistant synonyms (what the
  term means), Discounts (order-level only), Load counted stock (the three
  steps) and a dish (its code and category). The rest only restated their
  title or their columns and are gone. The bar keeps the two-line height
  (61px) on every page, with a lone title centred in it, so moving between
  pages doesn't make it jump.
  The sidebar's logo row is kept as tall as the bar, so their rules meet.
  That row shows the brand's mark (`public/img/brand-logo.png`, the same
  PappaRich mark the till uses on its rail and sign-in) at 32px, centred on
  the menu's icon column, and the brand name on one line in the page title's
  type (18px semibold), 12px after the mark (the menu's icon-to-label gap) and
  level with the title across the rule. The console's name is left to the browser tab. Mark and name are fixed until a
  brand setting supplies them. Together they are a link home, as a logo is
  everywhere. Collapsed, the mark is the expand button and turns into the
  expand icon on hover or keyboard focus.
  The assistant is not a page: it is a panel beside whatever page is open.
  At HQ it does three jobs that belong to the work around it — change prices
  and recipes by typing (T-071), look back at what outlet staff did through
  it, with undo (T-070, T-074), and its monthly cap (T-088) — so it is opened
  from where it is always in view and works over the page you are on.
  "Ask assistant" sits right under the logo, shaped like a field (12px
  corners, the till's avatar, the ⌘J / Ctrl+J shortcut), with a warning dot
  on the avatar from 80% of the cap; collapsed, the avatar alone. It opens
  the panel docked on the right (360px, so the Menu table still fits beside
  it at 1440px and a price changed from the chat shows in it), full screen
  on a phone; Esc or × closes it. The panel holds the usage meter and two
  tabs, Chat and Activity; the chat stays put while you look at the log, and
  its filters are its own, not the page's query string
  ([`assistant-panel.tsx`](app/components/assistant-panel.tsx),
  [`lib/assistant-panel.ts`](app/lib/assistant-panel.ts)). An old link to
  `/assistant` or `/assistant?tab=activity` opens the panel on the home page.
  The account sits at the foot of the sidebar as a ringed pill with a solid
  brand avatar; its menu opens to the right. The rule under page tabs runs
  the full width of the page.
- **The AI assistant page has two tabs, as the till's assistant does**:
  "Assistant", the chat for price and recipe changes, and "Activity log",
  what managers asked at an outlet (`?tab=activity`; the filters stay in the
  URL too). The chat is the primary job, so it takes the whole height under
  the tabs in an 860px column, with the composer at its foot; it is drawn as
  the till draws it (avatar and tinted bubbles, a dark bubble for what you
  typed, ready-made lines over a pill input with a round dark send button;
  the avatar is the till's own, copied to `public/img`). The log's four
  counts are one line under its filters instead of four tiles. Usage (T-088)
  is a meter in the page header and opens a dialog with the cap form, since
  the cap is set rarely. Someone who cannot command sees the log alone, with
  no tabs. With no outlet in the URL the log opens on the outlet with an
  enrolled hub, as Floor plan does.
- **Stock is ordered by urgency**, not by name: items stopping a dish (or
  flagged unavailable) first, then out, then low, then the rest —
  alphabetical within each. Columns follow how HQ reads a row: item, status,
  the quantities the status comes from (on hand less reserved against low
  at), the dishes it stops (T-068), then cost and value, with the money
  columns quieter. The dishes column sits after the quantities, not beside the
  status: the sort and the summary already put those rows first, and the
  column is mostly empty. The summary is one line under the filters, the
  consequence first ("6 of 14 dishes off · 39 out · 0 low · stock value"),
  with the "as of" time at its right end, instead of a row of small badges
  above the table and a note under it. Quantities and costs no longer wrap,
  so a row stays one or two lines. With no outlet in the URL the page opens
  on the outlet with an enrolled hub.
- **Tables turn into cards when they don't fit.** Every table measures its
  own narrowest width against the space it has
  ([`table.tsx`](app/components/table.tsx)) and, where a sideways scroll would
  start, shows each row as a card instead — no fixed breakpoint, so Register
  closes switches at about 1265px of screen and Tenders only on a phone. A
  card's title is the row's first column; the other cells are fields in a
  grid, as many columns as fit (two on a phone), each the column's header in
  small grey type over the value; fields that only show a dash are left out,
  and the row's actions take the last free column (on a tablet). On a phone
  the actions get a row of their own under a hairline and the buttons share it
  equally, each with its word (View too). A row whose only action is a
  "more" menu (Staff's ⋯, marked `data-row-menu`) keeps it icon-only in the
  card's top right corner instead. Cards pad 16. Header sorting is not
  available in cards. In a card the labels are grey and every value is in the
  main ink, except dates and times, which are always the least emphasis
  (regular, grey; `TableCell time` / column `meta.time`): a card whose first
  column is a time shows it as a grey line on top and takes its title from the
  next column. A field too wide for its grid column (a long badge) spans the
  card instead of spilling out of its border.
- **Row actions are buttons with an icon.** One component
  ([`row-action.tsx`](app/components/row-action.tsx)) draws every table's
  row actions as the DS's stroked button (Style=Outline: white, 1px #e5e5e5,
  dark text, brand-tint hover — the DS's "Secondary" is a dark filled button)
  with its own icon: Edit a pencil, Archive in the error colour across the
  whole button, Restore, History, Conversation, Pause / Resume, View an eye
  (the eye alone in a card). Edit, Archive and Restore are a 32px square icon
  alone in a table and a tablet's card (the DS tooltip with its name on hover
  and focus — [`tooltip.tsx`](app/components/ui/tooltip.tsx): #262626, r8,
  padding 8, white 14px, arrow, the DS shadow — and an accessible name with
  the row's name, e.g. "Edit Birthday treat RM 10"; Stock's History link is
  drawn the same way, "History of Calamansi lime"), so two of them take 93px
  and the data comes first; on a phone every action keeps its word. Review — the one thing to do on a close or a
  request — is filled.
- **Register closes is one table, what needs action on top**, sized to how
  it is used in phase 1 (one pilot outlet, a close per till per day, read by
  the HQ admin about once a day): differences waiting for a review (PRD 7.8)
  first, then shifts left open past their day, then every other close newest
  first, today's open shift included. The status filter is a row of tabs
  over the table, All first and the default: All · Needs review · Reviewed ·
  Balanced · Still open, with counts on Needs review and Still open (the two
  that ask HQ to act). The outlet, date and over/short filters narrow every
  tab. The "N closes need review" button in the header is gone: the tab with
  its count does the same. As on Outlets and Menu, the whole row opens the
  close (the till's name is the button for the keyboard) and ends in a
  chevron; only a close waiting for review keeps a filled Review button.
- **Filters are set apart by a short light-grey rule**
  ([`FilterBar`](app/components/filter-bar.tsx); none on a phone, where they
  stack). A date range is one `FilterGroup`, the start date without a "From"
  label (it keeps it as its accessible name) and "To" between the two.
- **In a cell set strong only the value is semibold**: a grey note beside or
  under it ("Set by hand", "No cost yet") stays regular.
- **Card buttons on a phone are the DS's 40px size**, 14px text, full width
  or sharing the row; a chevron-only cell is left out of the card.
- **A lone action is centred in its cell.** In a table, an action column
  (no visible header) holding a single chevron, icon or button centres it;
  two or more buttons stay right-aligned together, and the action column is
  only as wide as its buttons (app.css).
- **On a phone the page header wraps** its buttons under the title instead of
  cutting the title, and the menu button lines up with the title.
- **A close's reason is one line.** The Reason column is 128px on a 1280
  screen, 176 from 1366 and 256 from 1536, and
  the reason is cut to one line, whole on hover and in the close's detail, so
  a long reason doesn't make the row tall. The "expected cash changed after
  sync" flag no longer sits under the reason: it is on the Expected figure it
  is about — a warning icon with the amount in the warning colour, the
  sentence on hover and, in full, in the detail.
- **Register closes carries a count in the sidebar**: the closes whose
  difference still needs an HQ review (7.8), the same rule as the page's own
  "needs review" filter ([`lib/closes.ts`](app/lib/closes.ts)). The original
  sidebar has no counts. It is the only queue HQ has in phase 1; stock
  approvals and supplier orders would join it in phase 2.
- **The sign-in screens are on the brand** ([`auth-card.tsx`](app/components/auth-card.tsx)):
  sign in, forgot, reset and invite keep one centred card, on a full-screen
  background that is the till's brand panel (#0b5144 with faint white rings).
  Above the card, the mark in a white disc, "PappaRich" and "HQ Admin", so
  the page can't be taken for the till; under it, "For HQ staff. Outlet staff
  sign in on the till." Signing in: mail and lock icons in the fields, the
  cursor starts in the password (the demo fills the email), the email is
  checked for its shape, Show / Hide password, a warning while Caps Lock is
  on, "Forgot password?" right under the password, errors under each field.
- **The floor plan fills its card.** The room keeps the till's layout and
  grows evenly with the width, up to 1.5× the till's size, and never taller
  than the screen has left below it, so the whole room stays in view.
- **Result screens carry the till's state illustrations** (success, fail,
  warning — `prototypes/img/state-*.png`, copied to `public/img` at 240px),
  used as the till uses them: 120px over a centred result, never in a toast or
  an inline alert ([`state-illustration.tsx`](app/components/state-illustration.tsx)).
  Every confirmation (Archive, write authority…) is one too: the warning
  illustration, the question and what follows centred, Cancel and the action
  sharing the footer ([`confirm-dialog.tsx`](app/components/confirm-dialog.tsx)).
  Success: password changed, reset link sent, counts loaded. Warning: counts
  sent to HQ for approval, as the till warns on a close that still waits to
  reach HQ. Fail: an invite or reset link that is not complete.
- **Service charge says it is for dine-in only.** The original's outlet form
  says "Tax and service charge apply to every order at this outlet", but the
  PRD charges service on dine-in orders only (T-043, 7.x). That line is gone,
  and the service charge field carries "Dine-in orders only."
- **The sidebar is ordered by how often HQ uses a screen**, not by module as
  the original has it (Outlets · Menu · Inventory · Sales · AI assistant ·
  Team). Four groups, top to bottom: Review (register closes, stock, the
  assistant — daily), Catalogue (master data HQ writes, NR-02 — weekly),
  Outlets (set up once), Team. The original puts the set-up-once screens first
  and the daily queue fourth. "Activity log" is now "Assistant", the name of
  the page it opens, whose first job is the HQ price and recipe chat. The
  frequencies are read off the PRD's workflows, not measured: the pilot is not
  live. The home page
  opens the first entry the signed-in user may open — Register closes for
  anyone who can review closes — where the original opens Outlets.
- **Light only.** The DS defines no dark mode and the POS is light-only, so
  the theme toggle, the pre-render theme script and next-themes are gone.
## Built from the PRD, not from the original console

These close Phase 1 gaps the consolidated PRD (27 Nov 2026) asks of the HQ
admin and the original console does not have.

- **Tenders** (`/tenders`) — "HQ owns … tenders", "a list HQ configures,
  e-wallets included". Kind, sort, counted-at-close, opens-drawer, rounds,
  and the two NR-51 asks: shown up front or under More, and whether the
  cashier must type the terminal's reference (T-051) — columns Shown and
  Reference in the list.
- **Hub tab** on an outlet — write authority hub/cloud (NR-04) and the
  one-time enrolment code an HQ admin issues for a technician (NR-05), with
  the connected / disconnected rule of 7.10 (30s without a report). The
  Outlets list has a Hub column too (NR-03): Connected, "Disconnected since
  hh:mm" (the last report, with the date when it is not today) or Not
  enrolled ([`lib/hub.ts`](app/lib/hub.ts)). In the fixtures a reporting hub
  keeps reporting: its last report is a few seconds old at every read.
- **A dish with no recipe is not on sale** (NR-17): a "Not on sale" badge by
  its name in Menu, "No recipe" in the warning colour for its plate cost, and
  a warning notice on the dish ("A dish with no recipe can't be sold at any
  outlet…") instead of the old line saying its sales would simply take
  nothing from stock. A recipe without a dine-in price now shows its plate
  cost, not "No recipe".
- **Load counted stock** opens on the outlet whose hub is enrolled, as Stock
  and Floor plan do, not on whichever outlet comes first.
- **Reserved** column on Stock (T-068), and the status now reads on hand minus
  reserved, so a dish blocks the way 7.3 describes.
- **Expiry date** on a staff account, required for the Outlet technician role
  (§4). That role was missing from the role list too.
- **HQ assistant chat** on the assistant screen (NR-80, T-071) — price and
  recipe commands are HQ's. Each instruction becomes a card with the exact
  change (T-073), nothing is written until Confirm, an applied card can be
  undone (T-074), an ambiguous word is asked back (T-075), and stock, order
  and payment commands are declined (T-076). Item names resolve through the
  synonym dictionary.
- **Usage this month** (T-088) — spend against the monthly cap HQ sets.
- **Floor plan** (`/floor-plan`) (6.4) — a map of
  the room drawn to scale, not a grid: the area's own width and height, each
  table at its real centre, and the counter and dividers as blocks (NR-20,
  NR-21). Geometry and the look of a table follow the till
  (`prototypes/till-v2.html`): one unit is a table width (`tbExt` returns half
  extents, so a square table is 1u across), tables sit 1.55u apart, and a table
  is a rounded square with a chair bar per seat (`tbChairs`). A free table is
  white with a grey outline, a seated one solid accent (`.tb.busy`), a hidden
  one dashed at 42% (`.ed-t.hid`). The strip over the map is the till's
  `.flr-stat`, with every count labelled. The scale stops at 60px a unit.
  Only dine-in tables are on the map. NR-21 also makes takeaway and delivery
  slots (TA1, GF1) a kind of table, as the outlet's Raptor screen has them;
  they are left out on purpose, because those orders have no limit and a fixed
  set of slots would cap them. The till already runs both as open lists, so
  NR-21 is the one to correct. Adding, hiding and moving tables stays at the
  outlet, as NR-24 says — NR-25 defers the drag-and-drop *editor*, not a
  read-only map. It is a sidebar screen with an outlet picker kept in
  `?outlet=`, the way Stock and Register closes are, and not a tab on the
  outlet: the outlet's tabs are what HQ does to commission it (settings,
  tills, hub), while the floor plan is made at the outlet afterwards and read
  here. Neither page links to the other: each is its own sidebar entry,
  one above the other, and the floor plan opens on the pilot outlet.
- **Close a paid table after … hours** (NR-27), on the outlet's Settings tab
  beside the service charge. NR-27 calls the limit "outlet configuration"
  without naming who sets it; the PO answered HQ. 0.5 to 24 hours, 2 by
  default.
- The Stock screen's own description said balances "change a balance only
  after HQ approves them". That is the phase 2 rule; NR-70 gives phase 1 no
  approval step, so it now says they change at once and are logged.

## Known gaps against the original

The rebuild runs on mock data with no server, so a few code paths of the
original never render here. Writes pause for `MOCK_LATENCY`
([`app/lib/pending.ts`](app/lib/pending.ts)) so each in-flight label
(`Saving…`, `Importing…`, `Checking…` …) shows as it does on the real console.

- **Server error copy** — the per-code messages (`FORBIDDEN`, `RATE_LIMITED`,
  `VALIDATION_ERROR`, name-taken, unit-locked, version conflict …) and the
  conflict screens they lead to (`Reload the recipe`,
  `Someone has already reviewed this close.`).
- **Cursor pagination** — `Load more` on the audit, stock-history and
  assistant lists. The fixtures fit on one page.
- `Used in` on stock items is the figure captured from dev, while the recipe
  fixtures cover only the 14 dishes captured. For 23 of the 40 items the two
  disagree, so a list derived from the recipes (the stock-item editor, the
  recipe-review toast) does not match the count beside it.
- The register-count result always takes the **Counts loaded** branch, because
  the mock marks every line `applied`. The **Sent to HQ for approval** branch
  is built and renders when a line comes back `pending`; which one a deployment
  takes is not visible in the original's bundles.
