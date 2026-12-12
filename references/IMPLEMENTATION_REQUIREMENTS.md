# PeakGear Rent — Implementation Requirements

Revision: simplified-ci4 | December 2026

## 1. Scope and academic requirements
Digitalise the hiking equipment rental process as a fully functional database-backed web application. Follow the supplied IMS566 assignment guideline, including lecturer approval of the real-world process, ERD, PHP 8.3 or newer, genuine back-end and CSS frameworks, authentication, create/list/detail/update/delete, search/filter, PDF export, responsive navigation, clean commented code and GitHub source. Prepare evidence for the report/user manual and presentation; do not fabricate screenshots, team contributions or test results.

Use CodeIgniter 4, Bootstrap 5, Bootstrap Icons, HTML5, CSS, vanilla JavaScript, Chart.js, DomPDF and MySQL. Keep the existing forest-green branding, approved layouts, typography, photographs and responsive navigation. No redesign or switch to Slim/native PHP. Use two roles (Customer/Hiker and Admin/Management), one login, no customer dashboard and exactly four management modules: Dashboard, Equipment, Rentals and Reports. No payment module, partial returns, extra business tables or fake browser-side records.

## 2. Database contract
Local database: `peakgear_rent`. The actual `references/peakgear_rent.sql` export on `simplified-ci4` is authoritative for column names/types. It contains five tables, five primary keys, seven foreign keys, unique keys and indexes; no records, CHECK clauses, routines, triggers, views or generated columns. Enforce missing business constraints in PHP. Do not add columns or tables without documenting and obtaining approval. Use InnoDB, utf8mb4, compatible collation, parameterised queries and transactions. The hosted database name and credentials are provider-assigned.

| Table | Purpose and important fields |
|---|---|
| users | id, name, email, password, phone, emergency_contact, role, timestamps |
| equipment_items | id, item_code, name, category, description, image, daily_rate, total_stock, company_hold_stock, damaged_stock, is_active, timestamps |
| rentals | id, user_id, collected_by, returned_by, rental_code, pickup_date, return_due_date, actual_pickup_date, actual_return_date, cancelled_at, rental_days, total_amount, status, remarks, timestamps |
| rental_items | id, rental_id, equipment_id, quantity, daily_rate, subtotal, returned_qty, damaged_qty, inspection_notes, timestamps |
| stock_adjustments | id, equipment_id, admin_id, adjustment_type, quantity, reason, created_at |

Relationships: users to rentals (customer, collecting admin, returning admin); rentals and equipment_items to rental_items; equipment_items and users (admin) to stock_adjustments. Preserve all seven foreign keys, unique emails/codes and unique rental/equipment pair. `rental_days` is an ordinary stored integer: PHP must explicitly calculate and insert it. No `remember_token` column. Roles are `hiker` and `admin`. Categories and adjustment/status enum values must match the SQL exactly.

## 3. Authentication and access
Unified login, customer registration and logout with CodeIgniter sessions, password_hash/password_verify, session regeneration and CSRF. Validate name, email, unique email, phone/emergency contact and password (minimum eight characters); reserve `@adminpeakgear.com` for management registration and authenticate/authorise by stored role, not email domain alone. Admin accounts created via secure setup, not public registration. Protect direct URLs, POST actions and PDFs with role and ownership checks. Use session actor IDs only. Preserve full-height login/register design without footer. Add Customer Demo and Admin Demo buttons that only autofill credentials, never bypass authentication or auto-submit. Enable locally only through explicit demo configuration plus development environment; credentials from untracked local configuration, dedicated demo accounts, never real production credentials or committed passwords. Hide/disable on hosted production. Provide secure setup steps for demo accounts.

## 4. Customer website
Keep Home, Equipment, authenticated My Bookings, cart quantity indicator and account/logout navigation. No extra dashboard or navigation items. Display active equipment, correct local images, descriptions, daily rates, search/category filter and detail page. Require login before adding to cart; preserve intended item after login where applicable. Session cart with quantity changes/removal, multiple items and selected items only at checkout. Choose pickup and due dates, preview rental duration, availability, subtotals and total. Revalidate all values server-side; use unique booking reference and atomic booking creation. Clear cart only on success. My Bookings shows own history, status, dates, equipment, costs, detail, eligible cancellation and PDF rental slip. No access to other customers' records.

## 5. Management
### Dashboard
Actual database-driven equipment/stock and rental status statistics, recent rentals, upcoming collections/returns and shortages where applicable. Chart.js monthly rental bookings bar chart and status doughnut chart; accurate zero months and empty states. Match existing design, no hard-coded chart data.

### Equipment
List/detail/create/edit/delete eligible equipment, search, category/status filtering, automatic unique codes, active/inactive status. No list thumbnails or visible URL/path input. Upload device photos with preview, validated MIME/type/size and safe unique relative paths; prevent execution and unsafe file deletion. Keep original photos. Referenced items cannot be deleted; offer deactivation. Manage stock in/out, company hold/release, damaged/repaired and audit history in equipment detail, with positive integer quantities and reasons. Ordinary edits cannot bypass stock safeguards.

### Rentals
List/detail/search by reference or customer, status/date filtering, customer contacts, items, quantities and costs. Allowed transitions: confirmed -> picked_up -> returned, or confirmed -> cancelled. Collection validates physical stock, records actor and actual timestamp. Full return only: inspect all items, record returned/damaged quantities, notes, responsible admin, timestamp and stock adjustment history atomically. Prevent duplicate transitions. Flag overdue rentals and future shortages.

### Reports
Rental, Inventory and Stock Adjustment reports with search/filter, preview and DomPDF export from actual joins/aggregates. Include logo, report title, generation date, filters, relevant totals and readable pagination. Protect report endpoints. Customer rental slips use actual records and ownership checks.

## 6. Business rules
- Rental days = date difference, minimum 1; pickup cannot be in past for new customer bookings, return due date cannot precede pickup. Use consistent application timezone Asia/Kuala_Lumpur and document database/session timestamp handling.
- Snapshot item rate at booking; subtotal = quantity × daily rate × rental_days; total = sum of subtotals. Use integer cents or exact decimal arithmetic. Browser previews are not authoritative.
- Available capacity excludes company-held and damaged stock; calculate maximum simultaneous reserved quantity within inclusive requested pickup/return dates, not total of unrelated overlapping reservations. Count physical picked-up equipment and overdue outstanding items appropriately without double-counting reservations. Returned/cancelled rentals release capacity. Collection must check physical availability, including outstanding items. Reject overlapping/concurrent overbooking; report shortages after damage/overdue returns.
- Stock counts cannot be negative, held plus damaged cannot exceed total. Stock reductions must respect existing reservations and actual physical stock. Damaged stock stays unavailable until repaired. Returned quantity must equal rented quantity for full return; damaged quantity cannot exceed returned quantity. Historical rates and audit entries must not be edited by ordinary forms.
- Use InnoDB transactions, consistent equipment row locks in deterministic order and current reads for all booking/state/stock operations; revalidate inside transactions, handle deadlocks and rollback completely on failure. No duplicate damage adjustments or partial writes.

## 7. Validation and security
HTML/JS feedback, authoritative CodeIgniter validation and database keys/constraints. Validate required values, permitted enum values, rates, integer quantities, dates, stock, transitions, ownership, reasons and images. Use CSRF on mutations, POST or appropriate non-GET methods, parameterised queries, escaping, session/cookie settings and friendly errors. Deny HTTP access to private files and directories; no passwords, hashes, actual records, .env, logs or sessions in GitHub. Do not rely on unsupported SQL objects or browser data for security.

## 8. Initial data and assets
Seed original approved equipment catalogue, codes, categories, rates, initial stock and matching images using a rerunnable seeder without overwriting modified inventory. Provide secure admin and customer demo account setup; no fixed production password. New database is initially empty. Do not automatically import old records or fabricate bookings. Offer separately documented opt-in migration of old records or synthetic demo data if requested; validate relationships, stock, pricing and statuses. Bundle approved logo, photos, CSS/JS, local Bootstrap/Icons/Chart.js assets, licences and required dependencies. No CDN required for core functions. Preserve upload paths and photo availability.

## 9. Acceptance
Test all customer and management flows, role/ownership denial, CSRF, invalid dates/quantities/uploads, duplicate operations, concurrent booking/stock changes and rollback, overdue availability, pricing, reports, charts, responsive layouts and empty states. Verify actual five-table schema, no advanced SQL dependencies, localhost subdirectory routes/assets and protected private files. Record actual evidence and untested items. Maintain README, concise checklist/test results and ERD documentation for the academic report. The guideline requires introduction, repository link, ERD, system requirements, UI overview, features with screenshots, CRUD workflow, team roles/contributions, support contacts and conclusion/reflection; team supplies actual contributions and presentation evidence.
