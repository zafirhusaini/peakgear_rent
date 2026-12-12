# PeakGear Rent

PeakGear Rent digitises an equipment rental from catalogue selection through collection, inspection and return. Hikers book on the public website. Staff manage the catalogue, inventory, rentals and reports. This branch is the PHP application. The approved browser prototype lives on the repository’s main branch.

## Installation

Use **HOSTING.md** for the in-place Laragon migration, backup/restore, preflight, clean hosted database import and FTP installation. Existing installations must migrate the database before running this branch. Use the Laragon ZIP at D:\app\laragon\www\peakgear with http://localhost/peakgear/. Use the separate htdocs ZIP on the host. Both include installed Composer dependencies and local browser assets. Local .env.example and hosted .env.hosting.example describe each connection.

## Application and database

| Location | Purpose |
|---|---|
| app/Config, Filters | Explicit GET/POST routes, session CSRF tokens and stored-role access checks |
| app/Controllers, Models | Account and catalogue operations, ownership checks, transactional rental services and reporting |
| app/Views/gear | Shared storefront, authentication screens, management workspace and PDF templates |
| app/Database/Seeds, Commands | Safe initial catalogue and CLI-only management setup |
| public | Only HTTP document root. Contains the front controller, styles, local Bootstrap 5, Bootstrap Icons, Chart.js, fonts, photographs and device uploads |
| database, references | Original schema, implementation brief and academic guideline |
| tests, docs | Integration checks, user manual, ERD and Laragon virtual host |

CodeIgniter 4 provides routing, validation, sessions, database access and MVC views. DomPDF renders rental slips and filtered staff reports locally. Booking selections are temporary session data. The five business tables persist in MySQL. RentalService uses InnoDB transactions, ordered equipment row locks and server-validated quantity and date calculations. Historical pricing and subtotals are saved in integer-cent calculations. Reports builds queries over the five business tables. Checkout clears the cart after successful confirmation. Overdue collections appear in rental reports. Staff see projected stock shortfalls on the dashboard when confirmed bookings exceed remaining usable stock.

See **docs/User-Manual.pdf**, **docs/DATABASE.md**, **IMPLEMENTATION_CHECKLIST.md**, **TEST_RESULTS.md** and **IMAGE_CREDITS.md**.

## Troubleshooting

- If you see a directory listing or source files, enable Apache mod_rewrite and AllowOverride All for the Laragon www directory, then restart Apache.
- If only the homepage works, enable mod_rewrite and AllowOverride All for the Laragon www directory, then reload Apache. For failed redirects, check app.baseURL in your existing .env.
- For database errors, verify the service, credentials, schema name, definer and routine privileges. Consult writable/logs locally. Do not publish logs or enable detailed errors on a public server.
- If a collection is refused, check that today is within the rental period, the rental is confirmed and physical units are available. Damaged units return to availability only after staff record a repair.
- For rejected photographs, use a JPEG, PNG or WebP up to 4 MB and 6000 × 6000 pixels. Check PHP upload_max_filesize and post_max_size. Back up the database and public/uploads/equipment together.
