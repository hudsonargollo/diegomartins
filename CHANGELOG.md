# Changelog — Diego Martins Barbearia

Latest changes to the Diego Martins POS + public booking app
(diegomartins.clubemkt.digital). Dates in CET. Snapshot taken 2026-11-21.

Repo state at snapshot: branch `main`, working tree clean, **1 commit ahead of
`origin/main`** (`c5adf4e` — not pushed yet).

### `149d69c` — feat(booking): restrict public slots to a configurable whitelist
File: `main/services/booking.ts`, `main/routes/settings.ts`, `main/routes/public-booking.ts`, `main/db.ts`, `frontend/src/app/(dashboard)/settings/page.tsx` (+366/−9)

- `booking.getSlots()` now reads a `booking_slot_times` whitelist ("09:00,10:00,11:00,15:00,16:00,17:00,18:00"). When set, only those starts are offered on every open day, still clipped by `booking_close_time` and still honoring lead time + existing appointments. An empty whitelist returns zero slots (fail closed) instead of silently falling back to the full window.
- New `GET/PUT /api/settings/booking` so the whitelist is editable in the dashboard; PUT rejects an empty list.
- Dashboard gained an **Agenda** tab: enabled toggle, open/close, days of week, checkbox grid of available times (08:00–21:00), slot interval, lead time, advance days.
- Seeded `booking_slot_times` and added `ensureBookingSlotTimes()` (insert-or-ignore) so pre-existing DBs get the default on first boot without overwriting a configured value.
- Public booking config exposes `slotTimes` + `slotInterval`; `booking-types.ts` types updated, so `/agendar` and the staff `/agenda` create/reschedule forms stay in sync.

### `6e23b05` — feat(booking): add branch picker to the public booking flow
Files: `main/routes/branches.ts` (new), `frontend/src/components/booking/branch-modal.tsx` (new), `main/routes/index.ts`, `frontend/src/app/agendar/page.tsx`, `frontend/src/lib/booking-types.ts`, `frontend/src/lib/i18n.ts` (+293/−1)

- Branch storage with soft delete (`deleted_at`) so startup reseeding can't revive a deleted branch; CRUD at `/api/branches`.
- Public config exposes `branches[]`; `/agendar` renders a `BranchModal` with per-branch WhatsApp link + directions (falls back to a direct link when only one branch is active). i18n key `chooseBranch` added.
- Seeded Centro/Norte/Sur branches.

### `6407183` — fix(settings): use Bolivia defaults instead of India/Brazil fallbacks
Files: `main/routes/orders.ts` (+2/−2), `main/routes/printers.ts` (+1/−1), `main/services/tax.ts` (+1/−1)

- `country` defaulted to `IN` in three places and the bill template to `R$`. Now `BO` / `Bs`, matching the Santa Cruz location and the settings values already in the DB.

---

## 2026-11-21

### `c5adf4e` — feat(agendar): cross-fade slideshow transitions (UNPUSHED)
Files: `frontend/src/app/agendar/page.tsx`, `booking.css` (+117/−42)

- Slides no longer hard-cut to an empty frame: the outgoing slide stays
  mounted and fades out (`SLIDE_FADE_MS = 900`) while the incoming one fades
  in over it.
- Incoming slide runs its Ken Burns pan/zoom **and** the fade-in together;
  slide duration moved to a `--kb-dur` CSS variable so the inline
  `animationDuration` no longer clobbers the 900 ms fade.
- Motion and fade durations are now independent (per-slide
  `PHOTO_SLIDE_MS` / `VIDEO_SLIDE_MS` vs. a single fade constant).
- New CSS classes: `slideshow-fadein`, `slideshow-fadeout` alongside
  `slideshow-zoom` / `slideshow-pan`.

### `2eef6c1` — fix(db): columnExists read only the first PRAGMA row, crashing boot
File: `main/db.ts` (+4/−2)

- Root cause of the boot crash-loop: `columnExists()` used
  `PRAGMA table_info(users).get()`, but PRAGMA returns one row **per column** —
  `.get()` only ever read the first row (`id`), so the guard never matched and
  `ALTER TABLE users ADD COLUMN phone` ran on every boot. On any DB that
  already had `phone` this threw `SQLITE_ERROR: duplicate column name: phone`
  and systemd restarted the unit every ~3 s (visible in journal 01:01–01:02).
- Fix: reuse `getColumns()` (reads `.all()`) and test `.includes(column)`.
- Boots after the fix are clean: `Migrations complete`, `integrity_check: ok`.

### `734efeb` — feat(agendar): Ken Burns slideshow, hug hero photo, re-encode media
Files: `page.tsx` (+59), `booking.css` (+47), `scripts/dm-media.sh` (new, 107 lines),
20 media files in `frontend/public/dm/`

- Ken Burns motion on hero photos: per-asset `SLIDE_MOTION` (zoomTo/panX/panY)
  driven by CSS keyframes; separate photo vs. video slide durations.
- New hero photo `hero-hug.webp` (114 KB); hero hugs the photo frame.
- Media quality pass: shop/work photos re-rendered from full-res originals
  (e.g. `shop-3.webp` 55 KB → 389 KB); the 6 `work-*.mp4` clips re-encoded at
  720×404 / ~0.5–0.8 Mbps (old 480×270 @ 100–190 kbps looked pixelated).
- `scripts/dm-media.sh` rebuilds all of it from the originals in `imgs/`
  (`imgs/` is intentionally not in git).

## 2026-11-20

### `69f6b24` — feat(admin access panel): logo sidebar, full-width POS header
Files: `Sidebar.tsx`, `main/db.ts` (+21), `.gitignore`

- Admin sidebar shows `/dm/logo.svg` instead of a scissor icon:
  expanded = w-64 / h-10 logo, collapsed = w-16 / h-9; toggle via PanelLeft
  rotate-90. POS header now full-width.
- Backend: `migrateV1ToV2Backfill()` + `addColumnIfMissing()` /
  `columnExists()` helpers — idempotent backfill of `users.phone` for legacy
  v1 databases (fixes login 500 "no such column: phone").
  (The guard bug in this commit was fixed the next day by `2eef6c1`.)
- `.gitignore`: `backups/`.

### `e7430f6` — feat(agendar): success logo 2x + float; WhatsApp country code
Files: `page.tsx`, `booking.css`, `lib/booking-utils.ts`

- Booking success screen: logo doubled in size with a float animation.
- Identification step: WhatsApp country code is now selectable **and**
  typeable (defaults to Bolivia +591).

### `375cbbb` — style(agendar): compact service cards
File: `components/booking/service-card.tsx` (rewritten layout)

- Icon aligned with the title; duration + price moved onto the title line.

### `cafbd7f` — fix(agendar): remove category label footer from service cards

### `557b611` — fix(agendar): per-service copper icons
- Service cards show scissors / razor / combo / brow icons in copper instead
  of an empty box.

### `137acae` — feat(agendar): video slideshow + auto-scroll gallery
Files: `page.tsx`, `booking.css`, `smart-cart.tsx`, `app/icon.svg`,
6 new `frontend/public/dm/video/work-*.mp4`

- Hero slideshow gained 6 muted video clips appended to `SLIDESHOW_MEDIA`;
  gallery (`GALLERY_MEDIA`) auto-scrolls.
- Copper highlight on the CTA card and the SmartCart button; new app icon.

## 2026-11-19

### `ebae0ea` — docs: repo skill for clone/rebrand/deploy
- `skill/clone-rebrand-deploy/SKILL.md` (264 lines): playbook for cloning this
  base repo, rebranding it, and deploying onto the VPS.

### `0c3620b` — fix: desktop build compatibility (fonts + tsconfig)
Files: `frontend/src/app/layout.tsx`, `tsconfig.json`, `package.json`

- `NEXT_BUILD_MODE=desktop` now uses a system font stack instead of
  `next/font/google` (Cormorant Garamond / Inter): the static export cannot
  fetch Google Fonts at build time. CSS variables are kept so the UI doesn't
  break.

### `0b10473` — feat: WhatsApp login flow + booking page enhancements
Files: setup page, `highlight-card.tsx`, `service-card.tsx`, `store/auth.ts`,
agenda/dashboard pages; original WhatsApp photos added under `imgs/`.

### `a239027` — feat(agendar): new logo, slideshow hero, remove circle + hero text
- First webp asset set: `logo.webp`, `diegomartins-logo.webp`, `badge.webp`,
  `shop-1..4.webp`, `work-*.webp`.
- Slideshow hero replaces the old circle + hero text.
- Booking i18n introduced: `src/lib/i18n.ts`, ES default → PT → EN toggle,
  persisted in `localStorage dm_booking_lang`.
- `frontend/pnpm-lock.yaml` added.

## 2026-11-17

### `412310f` — feat: Diego Martins Barbearia POS — Salon domain model
51 files (+724/−648). The rebrand from Estética Radiante to Diego Martins:

- Palette: copper `#c98a4b` / wood / cream on charcoal `#16120e`
  (`brand.css`), replacing the old lime; `/dm/*` SVG assets replace `/er/*`.
- `main/db.ts`: Bolivia catalog + settings — Bs (BOB), America/La_Paz, +591
  phones; services `dm-corte` (100 Bs/40 min), `dm-barba` (80/30),
  `dm-cabello-barba` (160/70), `dm-cejas` (30/15), category `dm-cat-servicios`.
- Auth, booking, appointments, database routes and Electron entry updated for
  the new brand; README refreshed.

### Earlier foundation (2026-11-12 → 11-14, pre-rebrand)
Headless web entry (`dist/web.js`, data-dir override), appointment system
(`appointments` / `appointment_items`, schema v2, public booking endpoints),
same-origin `/api` resolution, pt-BR admin panel, WebSocket broadcast to the
admin panel on new bookings, mobile POS layout fixes.

---

## Production state — verified 2026-11-21

- `diegomartins.service` **active** since 01:07:42 CET (after the `2eef6c1`
  fix); `/api/health` → 200 both on localhost:3020 and via
  https://diegomartins.clubemkt.digital; `/agendar/` → 200.
- Frontend export rebuilt 05:42 (after `c5adf4e`): the live agendar chunk
  `page-2b01d90e308f7a46.js` is **sha256-identical** to the local
  `frontend/out` copy → the cross-fade slideshow is live.
- Backend `dist/` rebuilt 02:59; no `main/*.ts` modified since 00:59, so the
  running process (started 01:07) already executes the current backend code.
  A restart is only required when `main/` changes.
- DB `/var/lib/diegomartins/diegomartins.db`: schema v2, `users.phone`
  present. Users: `admin@diego.com` (owner, active),
  `barbeiro@diegomartins.local` (stylist, active), `diego@martins.com`
  (owner, deactivated). 2 appointments on record.
- The log still contains the pre-fix crash-loop (`duplicate column name:
  phone`, 01:01–01:02); every boot since 01:07 is clean.
- Branch table and `booking_slot_times` exist in the live DB (both
  insert-or-ignore on boot); `GET /api/settings/booking` returns the
  whitelist on localhost:3020.
- Deployed to production (`main`: 149d69c, 6e23b05, 6407183, 66ade1d) and
  verified over https: `/api/public/booking/config` returns 3 branches and
  the 7 whitelisted times; `/api/public/booking/slots` returns exactly
  09:00/10:00/11:00/15:00/16:00/17:00/18:00 and rejects a 12:00 booking;
  the `/agendar` chunk sha256 matches `frontend/out` (branch picker live).

## Outstanding

- `git push` — `c5adf4e` (cross-fade slideshow) is committed locally but not
  on `origin/main`.
- This changelog is uncommitted; commit it when convenient.
