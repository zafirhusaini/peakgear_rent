# PeakGear Rent

A static, responsive prototype for a hiking equipment rental application. This phase includes a public home page, searchable catalogue, customer registration, unified demo login and a management dashboard.

## Run locally

From this directory run `python3 -m http.server 3000`, then open `http://localhost:3000/`. A static server is needed for JavaScript modules. An internet connection is needed for the pinned Bootstrap CDN, fonts and remote equipment photography; a local image fallback is included.

## Demo accounts

- Hiker: `hiker@gmail.com` / `Hiker123!`
- Management: `admin@adminpeakgear.com` / `Admin123!`

The account role is checked after credentials. Registration is limited to hikers and the management domain is reserved. The prototype stores demo credentials and account records in localStorage; access checks are client-side and can be bypassed. Use fictional details and unique demo passwords only. Data is not shared across browsers or devices. Real authentication and authorization require a secure server.

## GitHub Pages

Commit the contents of this directory (including `index.html`) to the repository root. In GitHub Settings → Pages, select deployment from the desired branch and its root folder. Links use relative paths and work within a repository subdirectory.

## Status

The catalogue uses illustrative outdoor images and fixed sample data. Cart, checkout, booking, inventory management, management CRUD, reports, PDF exports, profile editing and password recovery are not implemented. The existing `assets/js/inventory.js` calculation module is preserved but not yet wired into the UI. No real payment or personal information should be collected. Phase 2 requires server-side authentication, validation and database transactions.

## Management portal progress

The dedicated management dashboard, responsive sidebar, read-only account page and equipment create, view, update and delete screens are implemented. Equipment records are initialized once in `peakgear_v1_equipment` and shared with the public catalogue. Editing stock, held and damaged quantities here is a basic prototype; it does not yet create adjustment logs or check rental reservations. Do not use it for actual inventory. Existing user records are preserved. Rental metrics are deliberately unavailable because a shared rental database does not exist yet. Equipment deletion does not check rental references and must be updated before bookings are introduced.

Categories CRUD, stock adjustment history, booking/collection/returns, customers, reports, PDF export, activity logs and the required rental charts are not implemented. The dashboard's equipment chart and stock indicators are based on local demonstration records. Bootstrap, icons and Chart.js for management are included locally.

Category management is available from the management sidebar. Category records are initialized from existing catalogue categories without overwriting equipment records. Renaming a category updates associated equipment, and a category in use cannot be deleted. This remains the existing browser-only data structure; the requested six-table migration and complete rental lifecycle have not been implemented. See MODULE_CHECKLIST.md for current status.

## Work in progress: rentals

A local browser-only booking flow, booking list, rental slip download, management collection and basic return inspection have been added. They are not a complete implementation of the simplified specification: the six-collection migration, stock adjustments, reports, full return inspection, dashboard integration and extensive validation remain outstanding. Do not use these workflows for actual transactions. Browser storage is not transactional across tabs or devices, and the checks are not a substitute for server-side authorization or database locking.

The management interface also includes basic stock adjustments with a local history and searchable PDF report exports. Availability-reducing stock adjustments check active reservations for date overlap. See MODULE_CHECKLIST.md for test coverage and incomplete work.

## Storage migration

On first use, existing `peakgear_v1_*` collections are copied into a versioned `peakgear_v2_database` snapshot containing six collections: users, equipment_categories, equipment_items, rentals, rental_items and stock_adjustments. Equipment category names are mapped to category IDs; existing record IDs and references are retained. Legacy keys are left untouched as a recovery copy. Invalid JSON, duplicate IDs or broken references stop migration rather than replacing existing data. Data remains local to one browser; localStorage does not provide multi-tab transactions or server-grade security. Existing interfaces use compatibility projections for equipment field names. This migration does not complete the remaining rental-system requirements.

The five-collection revision is in progress. The v3 browser snapshot stores category names directly on equipment records and retains the v2 snapshot for recovery. Existing custom categories are preserved, but editing such equipment requires selecting a supported predefined category. Image upload and the remaining UI and workflow requirements are not yet complete. See MODULE_CHECKLIST.md.

Management equipment forms now support local image uploads (JPEG, PNG or WebP up to 5 MB), compressed before storage. Browser storage limits apply; uploads remain local to the current browser and are not shared with other users. The complete revision is still in progress; see MODULE_CHECKLIST.md.

Stock reductions, company holds and damage adjustments now check overlapping confirmed and picked-up reservations, rather than blocking every adjustment while a reservation exists. The prototype still lacks server-side transactions and does not provide safe multi-user concurrency.

Customers access their bookings through My Bookings in the site navigation. Public pages now use locally bundled Bootstrap, while fonts and existing catalogue photographs may still load from remote services. Use fictional data: browser-only authentication and storage are not suitable for production or real personal information. The end-to-end smoke test and outstanding limitations are recorded in MODULE_CHECKLIST.md.

The customer-facing rental cart is stored temporarily in localStorage and does not reserve equipment until booking confirmation. It is specific to the browser. Existing equipment imagery is externally hosted and has not been fully verified against each item; the application remains a browser-only demonstration and is unsuitable for actual personal data or rental operations.
