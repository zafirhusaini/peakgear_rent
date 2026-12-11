# PeakGear Rent

PeakGear Rent digitises an equipment rental from catalogue selection through collection, inspection and return. Hikers book on the public website. Staff manage the catalogue, inventory, rentals and reports. This branch is the PHP application. The approved browser prototype lives on the repository’s main branch.

## Install on Laragon

1. Download **peakgear-laragon.zip** from the PHP release. Extract into **C:\laragon\www**. The resulting folder **C:\laragon\www\peakgear** must contain spark, vendor, public and app. The release includes production dependencies, fonts, photographs and browser libraries.
2. Start Apache and MySQL in Laragon. Use PHP 8.3 or newer with mysqli/mysqlnd, intl, mbstring, fileinfo, dom, iconv, gd and session enabled. Check the PHP version selected in both Apache and Laragon Terminal. MySQL 8.4 matches the supplied export. MySQL 8.0.32 was also tested. The dump uses MySQL JSON routines and utf8mb4_0900_ai_ci.
3. In the project root, copy **.env.example** to **.env**. Set the hostname, port, database name, username and password for your installation. The template uses the local peakgear database on port 3306 and production error handling. Use a restricted account with appropriate table SELECT/INSERT/UPDATE/DELETE and routine EXECUTE grants outside local development. Never publish your .env.
4. For an **existing peakgear database** with the supplied routines, keep your records. Skip the import. For a **fresh installation**, create an empty MySQL database named peakgear in phpMyAdmin and import database/peakgear.sql into it once. The export declares objects with root@localhost as definer. Import as an authorised local database administrator. For binary logging restrictions on function creation, consult your local MySQL administrator. No correction script is required for the tested export.
5. In Laragon's Apache sites-enabled folder, configure the peakgear.test virtual host using docs/peakgear.test.conf. If Laragon auto-generates a virtual host targeting the project root, replace that entry with the supplied public-directory configuration. Enable mod_rewrite. Map **127.0.0.1 peakgear.test** in the Windows hosts file if Laragon has not already added it. Reload Apache. The web server needs write access to writable and public/uploads/equipment.
6. In Laragon Terminal, run the commands below. The catalogue seeder skips existing item codes, including modified records. The admin command prompts for a reserved-domain email and prints a freshly generated random password once. Store it privately. Public registration always creates a hiker.

```bat
cd C:\laragon\www\peakgear
php spark db:seed Catalogue
php spark peakgear:admin
```

7. Open **http://peakgear.test/**. Select Register to create a fictional customer for coursework. Log in with the generated management credentials to open the staff portal. No real customer data is required.

For the built-in development server, set app.baseURL to **http://localhost:8080/** in .env and run **php spark serve --host localhost --port 8080** from the root. Access the site at that exact address. For a source checkout install production dependencies with **composer install --no-dev --prefer-dist** first. No Composer or frontend build is required for the release ZIP.

## Application and database

| Location | Purpose |
|---|---|
| app/Config, Filters | Explicit GET/POST routes, session CSRF tokens and stored-role access checks |
| app/Controllers, Models | Account and catalogue operations, ownership checks, validated procedure calls and reporting |
| app/Views/gear | Shared storefront, authentication screens, management workspace and PDF templates |
| app/Database/Seeds, Commands | Safe initial catalogue and CLI-only management setup |
| public | Only HTTP document root. Contains the front controller, styles, local Bootstrap 5, Bootstrap Icons, Chart.js, fonts, photographs and device uploads |
| database, references | Original schema, implementation brief and academic guideline |
| tests, docs | Integration checks, user manual, ERD and Laragon virtual host |

CodeIgniter 4 provides routing, validation, sessions, database access and MVC views. DomPDF renders rental slips and filtered staff reports locally. Booking selections are temporary session data. The five business tables persist in MySQL. The application calls the supplied inventory and rental procedures, which acquire the shared inventory lock and own their transactions. Database triggers retain historical pricing and calculate totals. Checkout clears the cart after successful confirmation. Overdue collections appear in rental reports. Staff see projected stock shortfalls on the dashboard when confirmed bookings exceed remaining usable stock.

See **docs/User-Manual.pdf**, **docs/DATABASE.md**, **IMPLEMENTATION_CHECKLIST.md**, **TEST_RESULTS.md** and **IMAGE_CREDITS.md**.

## Troubleshooting

- A directory listing, repository README or prototype homepage means the Apache document root is incorrect. Point it to peakgear/public.
- If only the homepage works, enable mod_rewrite and AllowOverride All for public, then reload Apache. For failed redirects, check app.baseURL and the hosts entry.
- For database errors, verify the service, credentials, schema name, definer and routine privileges. Consult writable/logs locally. Do not publish logs or enable detailed errors on a public server.
- If a collection is refused, check that today is within the rental period, the rental is confirmed and physical units are available. Damaged units return to availability only after staff record a repair.
- For rejected photographs, use a JPEG, PNG or WebP up to 4 MB and 6000 × 6000 pixels. Check PHP upload_max_filesize and post_max_size. Back up the database and public/uploads/equipment together.
