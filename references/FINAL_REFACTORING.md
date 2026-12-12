# PeakGear Rent — Final Application Refactoring for Laragon and InfinityFree

## 1. Objective and precedence

The completed PeakGear Rent PHP application is already working locally in Laragon. Refactor it for InfinityFree free hosting without rebuilding the website or changing the approved UI/UX. Maintain one final application codebase and one permanent local database named `peakgear`. Use environment-specific configuration for local and hosted installations. The hosted database will have its own provider-assigned name and credentials.

This document overrides conflicting database automation, hosting, branch and configuration requirements in the earlier implementation specification. All other approved requirements remain applicable.

## 2. Repository and references

Repository: `zafirhusaini/peakgear_rent`.

- Fetch the latest `main` and `php-localhost` branches. The updated SQL export was uploaded to `main` in commit `a490284`; retrieve that version (or a later explicitly verified update).
- Read `references/FINAL_REFACTORING.md`, `references/peakgear.sql`, `references/IMPLEMENTATION_REQUIREMENTS.md` and `references/IMS566_Guideline_Group_Project_20264.pdf` from `main` completely before implementation.
- Use the latest working `php-localhost` branch as the application baseline, not the HTML prototype on `main`.
- Create `infinityfree` from `php-localhost` and copy the latest reference files from `main` into it. Do not merge the original prototype into the PHP application.
- Preserve both `main` and `php-localhost` as backups. Commit the completed changes to `infinityfree` and report the commit and download links.
- Treat the updated SQL export as the authoritative local migration baseline; inspect actual application code and reconcile any discrepancies explicitly.

## 3. Technology and approved scope

Retain PHP 8.3+, CodeIgniter 4, Bootstrap 5, HTML5, CSS3, vanilla JavaScript, Bootstrap Icons, Chart.js, DomPDF, MySQL, Laragon and GitHub. Use free/open-source frameworks and libraries. Do not introduce Laravel, React, Vue, Node.js, Tailwind or unnecessary architectural complexity. Keep code readable for university students.

Maintain five business tables (`users`, `equipment_items`, `rentals`, `rental_items`, `stock_adjustments`), two roles (Hiker/Customer and Admin/Management), one unified login, and exactly four management modules (Dashboard, Equipment, Rentals, Reports). No customer dashboard, separate category/stock/return modules, additional roles, online payments, partial returns or additional business tables. Use server-side sessions for authentication and cart; no localStorage business records or simulated operations.

## 4. Hosting compatibility

Verify InfinityFree's current free hosting restrictions from official documentation/support before implementing. Record sources and any unresolved restrictions. Remove runtime dependencies on unsupported triggers, stored procedures, stored functions and views. Move required calculations, validation, business rules and reporting queries into CodeIgniter PHP. Verify actual PHP/database versions, InnoDB, foreign keys, unique and CHECK constraints, ENUMs, generated columns, transactions, row locking, SQL modes, PHP extensions, sessions, uploads, file limits, Apache rewrites and DomPDF compatibility. Retain supported constraints. Do not claim compatibility merely because code runs locally.

## 5. Database structure and migration deliverables

Preserve existing five tables, columns wherever possible, keys, relationships, indexes, supported data types/constraints, ENUMs, existing accounts and equipment, rentals, rental items, stock adjustments, historical rates and identifiers. Do not drop, truncate, recreate or reset existing tables or overwrite records. Make only necessary, documented, non-destructive column changes.

Provide `database/migrate_to_hosting.sql` for upgrading the existing local `peakgear` database. It must remove or modify obsolete automation that would conflict with the new PHP implementation, preserve records and AUTO_INCREMENT state, and be safely rerunnable where technically possible. Explicitly list affected objects. Include baseline verification, preflight checks, backup and recovery instructions, and post-migration verification. Account for implicit commits in MySQL DDL; do not promise transactional rollback of schema changes. Test against a representative disposable copy before instructing the user to run it. Never execute it against the user's actual database remotely.

Provide `database/peakgear_hosting.sql` for a fresh hosted database. Include the five tables, keys, indexes and supported constraints. Exclude unsupported routines, triggers, views, privileged DEFINER clauses, CREATE DATABASE and USE statements. No personal records, private credentials or fabricated transactions. Preserve the original SQL reference separately. Document whether `rental_days` remains generated or becomes a normal column and ensure PHP writes it only if appropriate. Ensure import order and compatibility with both local MySQL and the verified hosting database engine.

## 6. Replace database automation

Inspect every original trigger and routine rather than blindly duplicating behavior. Implement equivalent services/models and correct documented defects.

Replace `fn_equipment_available`, `sp_create_rental`, `sp_cancel_rental`, `sp_collect_rental`, `sp_return_rental`, `sp_adjust_stock` with PHP services and parameterised queries. Replace `vw_dashboard_summary`, `vw_inventory_report`, `vw_rental_report`, `vw_rental_details`, `vw_stock_adjustment_report` with appropriate joins and aggregates. Ensure no runtime dependency on these original objects remains.

Preserve rental duration (date difference, minimum one day), inclusive pickup/return dates for stock reservation, equipment rate snapshots, subtotals and total amount. Use exact decimal or integer-cent arithmetic, not floating-point money calculations. Final amounts and availability are server-authoritative; JavaScript may preview only. Calculate maximum simultaneous reserved quantity across the requested range, not a sum of unrelated overlapping reservations. Consider physical stock, company holds, damaged units, picked-up rentals and overdue equipment; avoid double counting. Returned/cancelled bookings release reservations. Identify future reservation shortages caused by damage or overdue items.

## 7. Transaction safety

Use InnoDB transactions and a consistent row-locking strategy for all inventory-changing operations. Lock equipment rows in deterministic order, coordinate rental state changes and inventory adjustments, and recheck availability inside the transaction using current locked data rather than stale snapshots. Handle deadlocks and failed operations safely. Prevent concurrent overbooking, negative stock, duplicate collection/return, duplicate damage records, incomplete bookings and inconsistent rental totals. All failed operations must roll back fully. Preserve stock adjustment history. Prevent ordinary equipment editing from bypassing inventory rules. Validate stock decreases against existing reservations and actual physical stock.

Status transitions: `confirmed` → `picked_up` → `returned`, or `confirmed` → `cancelled`. Only complete returns. Record responsible management account, actual timestamps, returned and damaged quantities, inspection notes and stock adjustment records atomically. Damaged stock stays unavailable until repaired. Damaged quantities cannot exceed returned quantities. Prevent unauthorised changes to historical rates and bookings.

## 8. Validation and security

Retain frontend validation, authoritative CodeIgniter server-side validation and supported database constraints. Replace all validation formerly enforced by triggers. Validate required fields, account roles, names, email format/uniqueness, reserved management domain, passwords, equipment categories, rates, quantities, dates, availability, rental transitions, return inspections, damage quantities, stock adjustment reasons and uploaded images. Preserve role-based access, ownership checks, password hashing/verification, session regeneration, secure logout, CSRF, parameterised queries, output escaping and safe image uploads. Use authenticated session IDs, never trust browser-provided actor IDs, permissions, rates or totals. Reject invalid actions with friendly errors; do not expose SQL errors, stack traces or credentials. Restrict uploads to safe verified image types and sizes, prevent execution, use unique filenames and relative paths.

## 9. Preserve customer website and management design

Retain approved homepage, forest-green branding, typography, layouts, navigation, photos, forms, tables, status badges, responsive design and confirmation dialogs. Retain unified login and registration, reserved management domain `@adminpeakgear.com` and role checks based on stored role, not domain alone. No customer dashboard. Retain existing customer header and account/cart behavior.

Customer functions: registration/login/logout, active equipment catalogue, search/category filter, details and photos, session cart, quantity changes/removal, date selection, duration and cost previews, availability checks, booking creation with unique reference, My Bookings, own booking details, eligible cancellation and PDF rental slip. Customers may only access their own records and PDFs.

Management Dashboard: preserve actual database-driven statistics, recent bookings, upcoming collections/returns and shortages as applicable. Keep Chart.js monthly booking bar chart and rental-status doughnut chart. Use real records, correct zero/empty states and responsive presentation.

Management Equipment: complete CRUD, search/filter, detail, auto equipment codes, predefined categories, active/inactive status, direct photo uploads, no visible URL/path input and no thumbnails in listing. Delete only eligible records; deactivate where historical relationships prevent deletion. Keep stock in/out, company hold/release, damage/repair and adjustment history inside Equipment. Require reasons and enforce reservation protections.

Management Rentals: search/filter, details, customer contacts, collection and complete return inspections with notes and damaged/usable quantities. Maintain automatic inventory changes and timestamps. Flag overdue items and resulting shortages.

Management Reports: rental, inventory and stock adjustment reports, search/filter, previews and PDF export using DomPDF. Preserve logos, report headings, relevant filters, dates, totals and readable pagination. Use actual database queries rather than views or fictional data.

## 10. Images and local assets

Preserve all approved logos, hero photographs, outdoor backgrounds, equipment photographs, supporting imagery, fonts, CSS and JS. Bundle Bootstrap, Bootstrap Icons, Chart.js and core assets locally; no CDN requirement. Correct missing/broken paths, retain lawful image/library attribution and optimise files for hosting limits. Preserve existing uploaded photographs during upgrades and explain how to transfer them to hosting. Ensure secure image uploads and PDF image references work in both environments.

## 11. Localhost configuration

Windows Laragon path: `D:\app\laragon\www\peakgear\`.

Required URL: `http://localhost/peakgear/`.

Database defaults: hostname `localhost`, port `3306`, database `peakgear`, username `root`, configurable password (empty default), utf8mb4. Provide a local configuration template; never commit real credentials.

Do not require a separate permanent local database or project folder, `.test` domain, virtual host, Spark Serve, Node build or separate framework installation. Use the existing Apache and MySQL services. Correct CodeIgniter base URLs, routing and Apache rules for subdirectory access. Verify navigation, assets, fonts, images, uploads, authentication redirects, forms, Chart.js and PDF downloads. Secure private application directories, framework files, SQL exports and `.env` from direct HTTP access. Test actual access denial; do not assume rewrite rules suffice.

Do not require reseeding or recreating the existing management account after migration. For fresh installations, retain safely rerunnable equipment seeding and secure account setup.

## 12. InfinityFree deployment

Use the same source code with environment-specific configuration. Prepare a secure hosting-compatible web root and directory layout. Verify hosting file/directory restrictions and access protection, including `.env`, application/vendor files, logs and SQL exports. Provide FTP/file manager instructions, including how to extract the deployment package locally and upload files where appropriate. Account for no SSH, terminal or server-side Composer. Bundle `vendor` and dependencies. No background workers, cron requirement or Node build.

Provide a hosting configuration template for actual website URL, database hostname/name/username/password, environment and session settings. Do not assume hosted database hostname is localhost or database name is exactly `peakgear`. Use production error handling. Document PHP extensions, limits, writable paths, uploads and PDF compatibility. Provide secure account initialisation without terminal access for fresh hosting installations (or secure migration of existing hashed accounts). Any temporary web setup must be protected and removed/disabled after use. Document private data transfer and image transfer procedures without publishing records or passwords/hashes to GitHub. Document that local and hosted databases are independent unless deliberately migrated; no automatic sync is required.

## 13. Git and packaging

Commit changes only to `infinityfree`. Preserve `main` and `php-localhost`. Do not commit real `.env`, sensitive records, backups, password hashes, sessions or logs. Retain composer.json and composer.lock. Do not expose private reference files through the deployed web root.

Provide two complete downloadable packages of the same source code: Laragon upgrade ZIP and InfinityFree deployment ZIP. Include installed framework/Composer dependencies (`vendor`), local assets, photographs, fonts and required files. Do not substitute an ordinary source-only GitHub ZIP. Verify archive contents and checksum; if release assets cannot be uploaded, provide a verified alternative download and explain it. Include configuration templates and concise setup instructions.

## 14. Testing and acceptance checklist

Use isolated disposable test databases; never change the user's actual local database during development. Test against a database with no triggers, routines, functions or views and verify no hidden dependencies. Test migration on representative existing records and fresh import separately. Verify preservation of record counts, IDs, relationships, historical prices, account hashes, stock adjustment history, uploaded file paths and AUTO_INCREMENT where applicable. Test restart/persistence and rollback. Verify migration does not duplicate calculations.

- [ ] Fresh schema import and non-destructive migration tested.
- [ ] Existing records and historical rates preserved.
- [ ] Registration, login, logout, password verification and role/ownership restrictions.
- [ ] Equipment CRUD, activation/deactivation, search/filter and secure photo uploads.
- [ ] Cart, dates, duration, prices, availability, booking and cancellation.
- [ ] Collection, complete return, damage, repair, company hold/release and stock adjustments.
- [ ] Concurrent bookings and concurrent stock changes; consistent locks and rollback.
- [ ] Invalid dates, quantities, prices, stock, transitions, duplicate collection/return and invalid damage rejected.
- [ ] CSRF, SQL injection resistance, output escaping and unauthorised access prevention.
- [ ] Dashboard and Chart.js real data, empty states.
- [ ] Rental slips and all three filtered PDF reports.
- [ ] Desktop/tablet/mobile, navigation and approved UI/UX preserved.
- [ ] Actual `/peakgear/` Apache subdirectory routing, local assets and private-file HTTP access denial.
- [ ] Complete ZIP extraction, dependency availability and installation instructions.
- [ ] Hosting restrictions verified, with unresolved platform-specific tests explicitly listed.

Report actual executed tests, environment, results and failures. Distinguish implemented, tested locally/in development, Windows Laragon unverified, and actual InfinityFree unverified. Do not claim hosting deployment has passed unless it was actually tested there. Do not mark checklist items complete without evidence.

## 15. Assignment compliance and documentation

Review the supplied IMS566 guidelines and rubric. Preserve back-end and CSS framework usage, PHP version, relational design, authentication, CRUD, search, PDF export, validation, responsiveness, usability, code quality and GitHub source. Do not reduce functional complexity. Update the architecture explanation to reflect PHP business logic and supported database constraints. Update README, IMPLEMENTATION_CHECKLIST.md, TEST_RESULTS.md, installation/deployment guides, database documentation and user manual as necessary. Include system requirements, extensions, folder structure, configuration, backup, migration, rollback, fresh installation, account setup, FTP, image transfer, permissions, troubleshooting and known limitations. Keep student-friendly instructions.

## 16. Safe local upgrade sequence

1. Back up the full existing `peakgear` database including data and original automation privately; back up the application folder, `.env` and uploaded photos. Verify backups and explain restore procedure.
2. Stop web access/writes to the old application while keeping MySQL available for migration. Do not allow old/new code to operate against mismatched schemas.
3. Verify migration baseline and apply `database/migrate_to_hosting.sql` using phpMyAdmin only after preflight succeeds.
4. Verify migration results. Replace application files with the new Laragon ZIP in the same `D:\app\laragon\www\peakgear\` directory; restore compatible configuration and uploaded photos.
5. Start/resume Apache and MySQL as appropriate, open `http://localhost/peakgear/`, log in with the existing account and test all workflows. If migration or smoke tests fail, stop writes and recover the old database and application together using the backups; document how.
6. Deploy the verified compatible application and clean hosting schema to InfinityFree, transferring records/images privately if needed. Verify actual hosted functionality before declaring success.

No permanent second local database, no dropping existing tables, no re-registration/reseeding for existing records, no `.test` domain and no redesign.

## 17. Final deliverables and instruction

Deliver the complete refactored application on `infinityfree`, original SQL reference, `database/migrate_to_hosting.sql`, `database/peakgear_hosting.sql`, local and hosting configuration templates, safe migration/rollback guide, updated documentation and checklist, actual test results, verified Laragon ZIP and InfinityFree deployment package including dependencies and all assets. Report changed files, removed dependencies, how records are preserved, test results, remaining limitations, GitHub branch/commit, actual download links and exact upgrade/deployment steps.

Proceed with the complete refactoring, testing, documentation and packaging once reference access is verified. Do not stop at planning or scaffolding. Preserve everything already implemented successfully and change only what is necessary for correctness and portability. If any required access or test environment is unavailable, state the blocker accurately and complete the remaining feasible work.
