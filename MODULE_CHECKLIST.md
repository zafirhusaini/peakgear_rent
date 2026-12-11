# Module checklist

This checklist records the current implementation, not the project target.

- [x] Unified demo login, registration and logout (existing; not re-tested in full this change).
- [x] Public equipment catalogue with search and category filter (existing).
- [x] Management equipment create, view, edit and delete (existing; rental-reference checks not implemented).
- [x] Category create, view, edit, delete and search (browser-tested); names propagate to equipment, and deletion is blocked when equipment is associated.
- [ ] Six-collection relational data model and migration.
- [ ] Date-based booking, availability and customer booking history.
- [ ] Stock adjustments and audit history.
- [ ] Rental management, collection and return inspections.
- [ ] PDF rental slips and reports.
- [ ] Required dashboard rental figures and customer/management end-to-end lifecycle.
- [ ] Complete requested interface and accessibility, responsiveness and GitHub Pages verification.

Do not use the current application to manage real rentals or personal information. See README for browser-storage and authentication limitations.

## Latest implementation

- [x] Multiple-item booking with date selection, local availability calculation and price totals; a single-item booking was browser-tested.
- [x] Customer booking listing, details and cancellation; cancellation and multi-item edge cases still require end-to-end testing.
- [x] Management rental list, collection and return with damaged quantity; one lifecycle was browser-tested.
- [x] PDF rental slip download (browser-tested for a single booking; pagination and complete required content remain unverified).
- [ ] Dedicated stock adjustment module, transaction audit, rental report exports and inventory/adjustment reports.
- [ ] Six-collection migration and complete safeguards against conflicting stock changes.
- [ ] Booking details, customer dashboard statistics, status filters, full return inspection fields and integrated management layout.
- [ ] Full acceptance suite, migration documentation, ERD, responsive testing and GitHub Pages validation.

The rental data additions use separate legacy-prefixed localStorage keys and do not constitute the requested six-collection schema. Booking and inspection logic is a browser-only work in progress; do not use it for real transactions.

## Subsequent stock and reporting work

- [x] Stock adjustments for additions, reductions, holds, releases, damage and repairs with required reasons and local history. Availability-reducing adjustments are conservatively blocked when the item has an active reservation; date-aware stock reductions remain outstanding. A stock addition and history entry were browser-tested.
- [x] Searchable rental, inventory and stock adjustment tables with PDF export. Stock adjustment PDF download was browser-tested; rental and inventory exports and pagination have not been independently verified.
- [ ] Six-collection data model, full inventory and rental consistency, complete return inspection fields, complete dashboards, and all required tests remain outstanding.

## Six-collection storage migration

- [x] One-time migration from existing v1 user, category, equipment, rental, rental-item and stock-adjustment keys to a versioned snapshot with six collections. Existing identifiers and references are retained and legacy keys remain intact.
- [x] Browser checks for existing-record migration, reference preservation and rejection of malformed legacy data; booking/return and stock/report smoke checks against the migrated store.
- [ ] Exhaustive migration tests for all historical schemas, storage quota failures and concurrent tabs; full project acceptance remains incomplete.

## Five-collection revision in progress

- A v3 snapshot migrates v2 equipment category IDs to category names and keeps the v2 snapshot as a recovery copy. Equipment forms offer predefined categories and the category and stock links have been removed from the main sidebar (stock adjustments remain reachable from Equipment).
- Smoke-tested a new booking, rental-slip download, collection and return, and a stock adjustment and PDF download on the new store. Migration with existing custom categories and comprehensive acceptance tests remain outstanding. Existing custom category values are preserved in storage; the predefined-category edit form cannot retain them without selecting a supported value.
- The requested image upload, full management layout and complete UI revision are not yet implemented. Do not treat this as a complete release.

## Equipment photography

- [x] Equipment form accepts JPEG, PNG and WebP images up to 5 MB, compresses them to a browser-stored JPEG, previews them and supports removal. New equipment codes are generated automatically. The management equipment table no longer shows thumbnails.
- [x] Browser smoke test saved an uploaded PNG and verified its compressed data was stored. Invalid image decoding was also checked.
- [ ] Existing catalogue photographs are still remotely hosted, and image quota and all browser-format edge cases are not exhaustively tested. The remaining system revision is incomplete.

## Reservation-aware stock adjustments

Availability-reducing stock adjustments now check the maximum simultaneous reserved quantity across affected rental periods. Browser checks confirmed that reducing ten units by four is rejected when seven are reserved, while reducing by three succeeds. Equipment referenced by stock adjustments is now protected from deletion. More tests are needed for overlapping reservations, overdue rentals, multi-tab concurrency and the full acceptance suite. The requested four-module layout and full UI revision remain incomplete.

## Management navigation and inspection progress

- Rental management now displays the administrative sidebar and topbar, supports customer/reference search and status filtering, and stores return inspection notes.
- Stock adjustment is accessible through Equipment with `?view=stock`. Browser smoke tests passed for booking through return, rental slip download, a stock adjustment and its PDF report. A 375px browser check showed the rental sidebar opens and the page has no horizontal overflow.
- Comprehensive UI standardisation, shared layout deduplication, removal of obsolete pages, full reporting and full acceptance testing remain outstanding. The application is not complete.

## Dashboard, reports and navigation cleanup

- Management dashboard now calculates equipment availability, confirmed bookings and active rentals from stored records, with recent bookings, collections, returns and low-stock records. Placeholder analytics were removed.
- Rental, inventory and adjustment report PDF downloads were exercised in Chromium; inventory availability is now calculated for today. The test used one booking and twelve equipment types; multipage reports and filter combinations remain unverified.
- Obsolete standalone management category, profile and stock pages and the unreachable category-management code were removed. Stock adjustments remain accessible from Equipment.
- Complete interface standardisation, fuller rental and return validation, customer functionality and acceptance testing remain outstanding.

## Interface and workflow update

- Public, authentication and customer dashboard pages use the bundled Bootstrap assets and shared interface refinements. The hiker dashboard reads actual booking records; obsolete booking-unavailable messages were replaced with current instructions. Browser-only credential warnings remain on authentication forms.
- Equipment listing availability now includes reservations for today. Shared table, form, button, modal and status styles were updated; a mobile-width overflow found on the home page was fixed.
- Chromium checks: booking, rental-slip download, management collection and damaged return passed; all three report types downloaded; 375px public home, catalogue, login and registration had no horizontal overflow. Full cross-browser, accessibility, image licensing and all edge-case checks remain outstanding.

## Customer navigation update

The hiker dashboard was removed. Customers return to the homepage after login, or to the booking form when redirected from it; My Bookings is part of the shared customer navigation. Chromium checks covered both login paths, a booking, rental-slip download, cancellation, management login and mobile navigation.

## Customer shopping experience

- Added a browser-local cart with item counts, quantity controls, date persistence across login and confirmation through the existing rental logic. Cart items do not reserve stock until booking confirmation.
- Customer header links, login/registration layout, catalogue background and bookings search/presentation were updated. Customer searches now match only their booking references.
- Chromium checks covered two-item cart selection, login resumption, rental total, confirmation, PDF download, mobile overflow, authentication layouts and management login.
- Equipment-specific image accuracy, comprehensive cross-browser accessibility and the full project acceptance suite remain unverified; existing catalogue photography may not accurately depict every item.

Customers must now sign in before adding an item to the cart. The selected item is retained for the current browser tab and added after successful customer login; the flow through an invalid password and the existing management login were checked in Chromium.
