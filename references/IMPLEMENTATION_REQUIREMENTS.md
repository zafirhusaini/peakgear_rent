# PeakGear Rent — Final PHP and MySQL Application Development

## 1. Objective and references

The prototyping phase is complete. The existing customer and management UI/UX, branding, layouts, navigation and system workflow are approved. Continue from the existing GitHub repository `zafirhusaini/peakgear_rent` and the previous Codex conversation. Convert the entire prototype into a completed, database-driven web application for IMS566 Advanced Web Design Development and Content Management. Do not deliver another prototype or stop at scaffolding.

Before implementation, read these repository files in full:

- `references/IMPLEMENTATION_REQUIREMENTS.md` — this implementation specification.
- `references/peakgear.sql` — authoritative database schema and automation definitions exported from phpMyAdmin.
- `references/IMS566_Guideline_Group_Project_20264.pdf` — academic requirements and assessment rubric.

Confirm that all three files are accessible and readable. If any reference is missing, identify the exact missing file rather than inventing its contents. Inspect the existing prototype, its assets and earlier specifications before making changes. Preserve the approved scope and design. If the prototype and SQL conflict, prioritise database integrity and the agreed workflow; document the smallest necessary correction.

## 2. Technology stack

- PHP 8.3 or above.
- CodeIgniter 4 as the actual back-end framework, using its MVC architecture, routing, database layer, validation, sessions and filters.
- Bootstrap 5 as the CSS framework, with Bootstrap Icons.
- HTML5, CSS3 and vanilla JavaScript.
- Chart.js for management dashboard visualisation.
- DomPDF for PDF generation.
- MySQL, administered through phpMyAdmin.
- Laragon on Windows for local execution.
- GitHub for version control and distribution.

Use free and open-source frameworks and libraries. Do not introduce Laravel, React, Vue, Node.js, Tailwind or a JavaScript build process. Keep the code understandable for university students. Bundle the required runtime dependencies and local frontend assets in the final release ZIP.

## 3. Preserve the existing prototype

Retain the approved homepage, customer website, management portal, forest-green branding, typography, spacing, layouts, navigation, buttons, forms, tables, status badges, photographs, backgrounds and responsive behaviour. Adapt HTML into CodeIgniter PHP views and reuse the existing CSS and JavaScript wherever appropriate. Use shared layouts for headers, footers and management sidebar. Do not redesign unnecessarily.

Replace simulated authentication, localStorage business records, hard-coded statistics, fictional reports, browser-stored passwords, browser-based image storage, simulated CRUD and bookings, and placeholder buttons with actual server-side functionality. Permanent data must persist in MySQL across refreshes, logout and Laragon restarts. Use server-side sessions for authentication and the temporary cart.

## 4. Existing database and automation

Database name: `peakgear`.

Inspect `peakgear.sql` for actual tables, columns, types, primary and foreign keys, unique and CHECK constraints, ENUM values, generated columns, triggers, functions, procedures and views. Maintain exactly five business tables:

1. `users`
2. `equipment_items`
3. `rentals`
4. `rental_items`
5. `stock_adjustments`

Expected database objects (verify against the actual export): seven foreign keys, eleven triggers, one generated column (`rental_days`), one stored function, five stored procedures and five reporting views.

| Database object | Application use |
|---|---|
| `fn_equipment_available` | Date-based stock availability |
| `sp_create_rental` | Booking confirmation and validation |
| `sp_cancel_rental` | Booking cancellation |
| `sp_collect_rental` | Equipment collection |
| `sp_return_rental` | Complete return and damage inspection |
| `sp_adjust_stock` | Exceptional stock adjustments |
| `vw_dashboard_summary` | Dashboard statistics |
| `vw_inventory_report` | Inventory report |
| `vw_rental_report` | Rental report |
| `vw_rental_details` | Booking details and rental slips |
| `vw_stock_adjustment_report` | Stock adjustment report |

Use existing database automation for final duration, subtotals, total rental amount, stock availability, bookings, cancellation, collection, returns, damage, stock adjustments and reporting. JavaScript may show previews; final amounts and availability must come from the database. Preserve the historical daily rate at booking. Do not write generated columns manually. Handle stored procedure parameters, multiple result sets and connection cleanup correctly. Do not wrap procedures that own their transactions inside another application transaction.

Do not drop, truncate, recreate or overwrite the existing database or its records. Do not rename columns or add business tables. If defects exist, supply a separate non-destructive `database/corrections.sql` with explanations and application instructions; preserve data and the five-table structure. Test the actual routines rather than assuming that their creation proves correctness.

Validate inclusive pickup/return date overlap, peak simultaneous reservations (not the sum of all bookings that merely intersect the requested range), overdue physical stock, prevention of double counting, and concurrency between booking and stock operations. Rental billing uses the date difference with a minimum of one day. Protect existing reservations when reducing usable inventory; flag shortages caused by overdue or damaged equipment. All inventory-changing application paths must follow the agreed database procedures and concurrency safeguards. Do not silently bypass validation through direct writes. Verify rollback when any item in a booking fails.

## 5. User roles and authentication

Maintain two roles only: Hiker/Customer (`hiker`) and Admin/Management (`admin`). Use one unified login page. Management email addresses use the reserved `@adminpeakgear.com` domain; public registration must create hiker accounts only and reject that reserved domain. Determine authorisation from the stored role, not the domain alone.

Implement real registration, login, logout, password hashing and verification using PHP `password_hash()` / `password_verify()` or secure framework equivalents, session regeneration after login, session-based authentication, duplicate email checks, role filters and record ownership checks. Never store plaintext passwords or credentials in localStorage. Preserve approved full-height login and registration layouts without the footer. Protect direct URLs and PDF endpoints; customers may access only their own bookings. Use authenticated session IDs for procedure calls, never browser-supplied account IDs.

## 6. Customer website

No customer dashboard. The same public homepage remains the landing page before and after login. Retain the approved header: Home, Equipment, My Bookings when authenticated, cart quantity indicator and account dropdown with logout. Do not add How It Works or About to the header or introduce unnecessary navigation.

### Equipment catalogue

Display active equipment from MySQL, correct photographs, descriptions, categories and daily rates. Implement search, category filtering, equipment details and Add to Cart. Retain the approved catalogue layout and low-opacity outdoor background.

### Cart and booking

Use server-side session storage; do not add a cart table. Allow multiple selected items, quantity increases/decreases, removal and booking checkout. Show only selected equipment on the booking page. Allow pickup/return date selection, quantity changes, rental duration, live availability, subtotals and total cost previews. Confirm using `sp_create_rental`, not browser totals. Generate a unique rental reference. Reject insufficient stock, invalid dates, duplicate equipment entries and overbooking. Clear the cart only after successful booking confirmation, and retain it on validation failure.

### My Bookings

Show the authenticated customer's booking history, references, dates, equipment, costs, status and complete details. Allow cancellation of eligible confirmed rentals via `sp_cancel_rental`. Do not allow cancellation after collection. Provide PDF rental slips generated from actual database records and enforce ownership on downloads.

## 7. Management portal

Preserve the approved sidebar and exactly four modules: Dashboard, Equipment, Rentals and Reports. Do not add separate customer, category, stock, return, maintenance or payment modules.

### 7.1 Dashboard and Chart.js

Retrieve actual database-driven statistics: equipment types and units, available units, confirmed bookings, active rentals, completed and cancelled rentals, company-held and damaged equipment, recent bookings and upcoming collections/returns, consistent with the approved layout.

Include two responsive Chart.js charts:

- Monthly Rental Bookings — bar chart.
- Rental Status Overview — doughnut chart for Confirmed, Picked Up, Returned and Cancelled.

Use actual MySQL data, represent zero-booking months correctly, handle empty datasets, and refresh values when records change (at minimum on dashboard reload). Match the existing forest-green design with readable labels and legends. Do not create new tables for charts or invent chart data. Store Chart.js locally.

### 7.2 Equipment management

Implement list, detail, create, update and delete for eligible equipment. Include search, category and status filters, activation/deactivation and automatic unique equipment codes. Use predefined database categories. No thumbnails in the management equipment list and no visible image URL/path fields. Prevent deletions that violate historical rental or adjustment relationships; deactivate referenced equipment instead.

Allow direct device image uploads on add/edit, with preview, permitted file formats, content/MIME validation, size limits, unique safe filenames and prevention of executable uploads. Store relative image paths in MySQL. Protect uploaded files from script execution. Handle replacement and cleanup safely without removing shared or referenced assets.

Keep exceptional stock adjustments inside equipment details. Support stock in/out, company hold/release, damaged and repaired equipment, and adjustment history. Require reasons and call `sp_adjust_stock`. Ordinary edit forms must not bypass inventory adjustment validation. Prevent negative quantities and reductions conflicting with existing bookings. Preserve adjustment audit records.

### 7.3 Rentals

List and view all bookings, search by rental reference/customer, filter by status/date, and show customer contact information, selected equipment, quantities and costs.

Allowed transitions:

- `confirmed` → `picked_up` → `returned`
- `confirmed` → `cancelled`

Collection: call `sp_collect_rental`, verify physical stock and eligibility, record responsible admin and actual collection time, prevent duplicate collection.

Return: call `sp_return_rental`; inspect all items, record complete returned quantities, damaged quantities and notes, calculate usable returned quantity, update actual return time and responsible admin, inventory, stock adjustment history and rental status. Support complete returns only, no partial returns. Prevent duplicate returns and damage exceeding returned quantities. Damaged stock remains unavailable until repaired. Identify overdue rentals and shortages affecting future reservations.

### 7.4 Reports and PDF export

Provide Rental Report, Inventory Report and Stock Adjustment Report with relevant filters, search and report previews. Use existing reporting views. Export the filtered records to professional, readable, paginated PDFs through DomPDF. Include logo, report title, generation date, applied filters/date range, relevant data, appropriate totals and page numbering. Ensure report and rental slip PDFs use actual database data, not hard-coded records. Authorise all report endpoints.

## 8. Images and local visual assets

Include all approved visual assets: logo, homepage hero photographs, outdoor landscape/background images, catalogue background, hiking/camping images, individual equipment photographs, login/registration imagery where applicable and supporting icons. Preserve existing assets unless broken, unsuitable or unavailable for lawful reuse. Replace only when necessary with relevant, legally reusable images; do not invent ownership or licence claims. Every equipment image must accurately represent the item. Store permitted images locally, avoid hotlinking, use responsive dimensions, optimised sizes, correct paths and alternative text. Include applicable third-party licences and attribution. Bundle local Bootstrap CSS/JS, Bootstrap Icons and required icon fonts, Chart.js and all images; core functionality must not depend on external CDNs. Do not share font files independently of the application deliverable.

## 9. Data validation and security

Implement three layers: HTML/JavaScript feedback, CodeIgniter server-side validation and MySQL constraints/triggers/procedures. Never trust browser-submitted values. Validate required fields, email, phone/contact fields as appropriate, allowed roles/categories, positive prices and integer quantities, date formats, past pickup dates, reversed date ranges, stock limits, booking ownership, status transitions, adjustment reasons and file uploads. Match the actual database constraints. Prevent duplicate emails, duplicate item selections, invalid stock adjustments, overbooking, duplicate collection/returns and unauthorised deletion or access.

Use CSRF protection for state-changing actions, parameterised queries, output escaping, appropriate session/cookie settings, role-based access filters, secure password handling, safe uploads and user-friendly errors. Do not expose raw SQL errors, credentials or stack traces to users. Protect private application, database export, configuration and framework files from HTTP access. Do not commit actual `.env` credentials or sensitive customer data. Use POST or other appropriate non-GET methods for state changes. Keep MySQL database access credentials configurable and document using a restricted account outside local development.

## 10. Initial data and setup

Transfer the existing equipment catalogue from the prototype into MySQL: item codes, names, categories, descriptions, rates, initial stock and matching local photographs. Provide a safely rerunnable CodeIgniter seeder that does not overwrite existing records or reset modified inventory. Provide a secure CLI setup or seeder for the initial admin account, hashing passwords and avoiding publicly accessible setup endpoints or hard-coded production credentials. Document customer registration for testing. Do not automatically create fake rental transactions or fictional dashboard figures. Handle empty tables gracefully.

## 11. Proposed project folder structure

Use a standard, simple CodeIgniter 4 structure. This is illustrative, not an exhaustive list of required framework files.

```text
peakgear/
├── app/
│   ├── Config/
│   ├── Controllers/
│   │   └── Management/
│   ├── Models/
│   ├── Views/
│   │   ├── layouts/
│   │   ├── auth/
│   │   ├── customer/
│   │   └── management/
│   ├── Filters/
│   └── Database/
│       └── Seeds/
├── public/
│   ├── css/
│   │   ├── bootstrap.min.css
│   │   └── style.css
│   ├── js/
│   │   ├── bootstrap.bundle.min.js
│   │   ├── chart.umd.min.js
│   │   └── script.js
│   ├── images/
│   │   ├── logo/
│   │   ├── equipment/
│   │   └── backgrounds/
│   ├── uploads/
│   │   └── equipment/
│   ├── .htaccess
│   └── index.php
├── database/
│   ├── peakgear.sql
│   └── corrections.sql (only if needed)
├── vendor/ (in packaged release)
├── writable/
├── tests/
├── .env.example
├── .gitignore
├── composer.json
├── composer.lock
├── spark
├── README.md
├── IMPLEMENTATION_CHECKLIST.md
└── TEST_RESULTS.md
```

Retain all required CodeIgniter files and necessary assets, including icon/font directories where required. Avoid excessive architectural complexity. Do not expose the project root as the public document root.

## 12. Laragon compatibility and offline execution

Target Windows Laragon with PHP 8.3+ and MySQL. The release should extract to `C:\laragon\www\peakgear\`.

Local configuration defaults (verify actual environment):

```ini
CI_ENVIRONMENT = development
app.baseURL = 'http://peakgear.test/'
database.default.hostname = localhost
database.default.database = peakgear
database.default.username = root
database.default.password =
database.default.DBDriver = MySQLi
database.default.port = 3306
database.default.charset = utf8mb4
database.default.DBCollat = utf8mb4_unicode_ci
```

Provide `.env.example`, configurable credentials and clear instructions to create the local `.env`. Configure Laragon Apache virtual host for `http://peakgear.test/` with document root pointing to `C:\laragon\www\peakgear\public\` and appropriate rewrite configuration; document a local `php spark serve` alternative. Verify navigation, routes, CSS, JS, fonts, images, upload paths, forms, authentication redirects and PDFs. State required PHP extensions and supported database versions based on actual dependencies and SQL. Existing database users should not need to reimport the schema unless a documented correction is necessary. Include separate instructions for fresh installations.

Bundle CodeIgniter and all required Composer runtime dependencies (`vendor/`) in the downloadable release ZIP so no separate framework download or Composer installation is required for a compatible local environment. Include local assets, no Node.js build requirement. Core features should work without internet once installed.

## 13. GitHub and release packaging

Continue using `zafirhusaini/peakgear_rent`. Create a separate `php-localhost` branch and preserve `main` and the existing GitHub Pages prototype. Commit complete PHP source with clear commit messages. Push the branch or provide a pull request if permissions allow; do not claim a push or release that was not performed. Do not merge into main without approval.

Exclude private credentials, sensitive SQL data, temporary files, logs and normal vendor dependencies from version control. Keep `composer.json` and `composer.lock`. Separately prepare a release ZIP containing installed runtime dependencies, complete assets, application files and documentation. GitHub's ordinary source ZIP is not sufficient if vendor is excluded. If the execution environment cannot publish a release asset, provide the actual available artifact or exact reproducible packaging instructions and clearly disclose the limitation. Ensure no real credentials or private user data are included in the release.

## 14. UI/UX quality

Keep the existing approved design consistent across desktop, tablet and mobile. Retain branding, typography, photographs, spacing, navigation, forms, tables, badges and dialogs. Provide helpful success/error feedback, confirmation for important actions, accessible navigation and meaningful empty/loading states. No unfinished pages, broken buttons, excessive animations or unnecessary decorative elements. Do not change the approved design merely to accommodate the framework.

## 15. Implementation and acceptance checklist

Create `IMPLEMENTATION_CHECKLIST.md` in the repository and track each item. Mark completion only when actually implemented. Record tests separately in `TEST_RESULTS.md` with commands, environment, outcomes and limitations. Use a disposable test database for integration and destructive tests rather than the user's existing records.

### Database and framework

- [ ] CodeIgniter 4 and Bootstrap 5 genuinely used; PHP 8.3+ compatible.
- [ ] Actual SQL export inspected and database connection verified.
- [ ] Five business tables, foreign keys, constraints, generated column, triggers, procedures, function and views verified.
- [ ] Database routines integrated and any necessary non-destructive corrections documented.
- [ ] Positive and negative transaction tests, rollback, concurrent reservation protection, date overlap, overdue stock and historical pricing verified.
- [ ] Persistent records and safe rerunnable equipment seeding verified.

### Authentication and security

- [ ] Customer registration, unified customer/admin login and logout.
- [ ] Secure password hashing, duplicate email and reserved domain validation.
- [ ] Session regeneration, CSRF protection, parameterised SQL and output escaping.
- [ ] Role filters, direct URL restrictions and booking/PDF ownership enforcement.
- [ ] Invalid input and malicious upload tests; no exposed credentials or private files.

### Customer

- [ ] Approved homepage, navigation, images and responsive catalogue preserved.
- [ ] Search, category filters, equipment details and session cart work.
- [ ] Dates, quantity controls, live previews, actual availability and cost calculation work.
- [ ] Booking confirmation, history, details, eligible cancellation and PDF slip work.
- [ ] Invalid dates, insufficient stock and overlapping/concurrent bookings rejected correctly.

### Management

- [ ] Exactly four modules with approved sidebar.
- [ ] Real dashboard statistics and two Chart.js charts, including empty/zero data handling.
- [ ] Equipment list/detail/create/edit/delete or deactivation, search, category/status filters and unique codes.
- [ ] Direct secure image upload and replacement; correct local images.
- [ ] Stock in/out, hold/release, damaged/repaired quantities, reasons and history.
- [ ] Invalid stock reductions and adjustments rejected.
- [ ] Rental list/detail/search/filter, collection and complete return inspection.
- [ ] Damage, availability and stock history update correctly; duplicate/invalid transitions rejected.
- [ ] Overdue rentals and future shortages identified.
- [ ] Rental, inventory and stock adjustment reports, filters and PDF exports work.

### UI, delivery and academic compliance

- [ ] Desktop/tablet/mobile layouts, all navigation, forms and buttons tested.
- [ ] All images, CSS, JS, icons, charts and PDF formatting checked; no broken paths.
- [ ] No localStorage business records, fake authentication, hard-coded statistics or placeholder operations remain.
- [ ] Actual localhost configuration and release ZIP completeness verified where possible.
- [ ] Source committed on separate branch; main preserved.
- [ ] README, implementation checklist, actual test results and licences included.
- [ ] IMS566 system requirements and rubric reviewed against the actual assignment PDF.

Do not claim successful PHP, database, browser or Laragon tests if the corresponding execution environment is unavailable. Clearly distinguish implemented, tested, failed and locally unverified functions. Record known issues and the precise tests the user must run. Review and correct defects rather than stopping at initial implementation.

## 16. Documentation and deliverables

README must include project introduction/objectives, stack, system requirements, PHP extensions, folder structure, framework details, database setup for existing and fresh databases, Laragon virtual host setup, `.env` configuration, seed and secure admin setup commands, customer registration, access URL, testing and troubleshooting. Include `IMPLEMENTATION_CHECKLIST.md`, `TEST_RESULTS.md`, SQL reference, correction script if needed, image/library licence information and relevant database/ERD documentation.

Review actual IMS566 requirements for real-world functionality, PHP version, backend and CSS framework usage, relational design, authentication, CRUD, search/filtering, PDF export, data validation, responsiveness, navigation, code quality, GitHub source and documentation. Do not claim guaranteed marks or completion of academic deliverables that were not produced.

Final deliverables: complete application source, CodeIgniter dependencies, Bootstrap, Bootstrap Icons, Chart.js, DomPDF, CSS/JS, all website and equipment images, database reference and safe setup/seeding scripts, local configuration template, documentation, checklist, test results, separate GitHub branch and downloadable release ZIP with installed dependencies.

Expected user installation:

1. Download the complete release ZIP.
2. Extract to `C:\laragon\www\peakgear\`.
3. Configure `.env` and the Laragon public-directory virtual host.
4. Start Laragon and connect to existing `peakgear` database.
5. Apply only documented necessary SQL corrections and run safe equipment/admin setup.
6. Open `http://peakgear.test/` and test the full workflow.

## 17. Final scope and completion instructions

Retain five business tables, two roles, four management modules, one unified login, no customer dashboard, no extra modules, no online payments and no partial returns. Preserve the approved visual design, actual database-driven functionality, three-layer validation, Chart.js dashboard, complete local assets and Laragon compatibility.

Proceed through the full implementation, verification and packaging. Do not stop at planning, installing the framework, connecting the database or converting a few pages. At completion report the actual branch/commit or PR, release ZIP location (or packaging limitation), implementation checklist, testing evidence, setup instructions and outstanding technical limitations. Do not claim actions were performed unless they were actually completed.
