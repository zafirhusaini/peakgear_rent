# PeakGear Rent

PeakGear Rent digitises an equipment rental from catalogue selection through collection, inspection and return. Hikers book on the public website. Staff manage the catalogue, inventory, rentals and reports. This branch is the PHP application. The approved browser prototype lives on the repository’s main branch.

## Install or update on Laragon

1. Extract the release ZIP into **D:\app\laragon\www**, producing **D:\app\laragon\www\peakgear**. If updating an existing installation, preserve your existing **.env** and **public/uploads/equipment** files, which contain your connection settings and uploaded photographs. The release ZIP contains no .env or user-uploaded images.
2. Start Apache and MySQL in Laragon. The application defaults to **http://localhost/peakgear/** and connects to the existing **peakgear** database at localhost port 3306, using **root** and a blank password. Apache must have mod_rewrite enabled and allow .htaccess overrides in its www directory. PHP 8.3+ needs mysqli/mysqlnd, intl, mbstring, fileinfo, dom, iconv, gd and session.
3. If your root password is not blank, copy **.env.example** to **.env** and set database.default.password. When you already have a .env, keep its existing credentials and update **app.baseURL = 'http://localhost/peakgear/'** and **app.indexPage = ''**. Use the database settings already configured for your installation.
4. Open **http://localhost/peakgear/**. Sign in with your existing account. Your database and its equipment, accounts and rental records stay in place. This update does not import SQL or run seeders.

The project root .htaccess sends public requests through the public directory and blocks direct access to private project paths. The public/uploads/equipment directory must be writable by Apache for image uploads. Back up that directory together with the database. If CSS or routes fail, check mod_rewrite and AllowOverride All, then restart Apache. If the database connection fails, check the service and the settings in .env. The configuration defaults are intended for the local Laragon installation.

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

- If you see a directory listing or source files, enable Apache mod_rewrite and AllowOverride All for the Laragon www directory, then restart Apache.
- If only the homepage works, enable mod_rewrite and AllowOverride All for the Laragon www directory, then reload Apache. For failed redirects, check app.baseURL in your existing .env.
- For database errors, verify the service, credentials, schema name, definer and routine privileges. Consult writable/logs locally. Do not publish logs or enable detailed errors on a public server.
- If a collection is refused, check that today is within the rental period, the rental is confirmed and physical units are available. Damaged units return to availability only after staff record a repair.
- For rejected photographs, use a JPEG, PNG or WebP up to 4 MB and 6000 × 6000 pixels. Check PHP upload_max_filesize and post_max_size. Back up the database and public/uploads/equipment together.
