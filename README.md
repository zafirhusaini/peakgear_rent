# PeakGear Rent

This CodeIgniter 4 application manages hiking equipment rentals from catalogue selection to inspection. Customers book equipment and download slips. Staff manage equipment, rentals, charts and PDF reports. Both deployment ZIPs contain the installed Composer packages, photographs, fonts, Bootstrap 5, Bootstrap Icons and Chart.js.

## Laragon installation

1. Back up your previous application, database, .env and uploaded photos privately. Retain the previous application and database together for rollback. Extract the complete Laragon ZIP under D:\app\laragon\www so spark and vendor are in D:\app\laragon\www\peakgear. Use a clean application folder to avoid obsolete files.
2. Use PHP 8.3+ with mysqli/mysqlnd, intl, mbstring, session, fileinfo, gd, dom and iconv. Start Apache and MySQL. Enable mod_rewrite and AllowOverride All for the Laragon www directory.
3. In phpMyAdmin select **peakgear_rent** (create it if needed). Import **database/peakgear_rent.sql only if empty**. For an existing schema confirm the five tables and ordinary INT rental_days against references/peakgear_rent.sql. The deployment copy makes InnoDB and utf8mb4_unicode_ci explicit on all five tables. No old records are imported.
4. Copy .env.example to .env and set the local database password if required. Defaults are localhost:3306, peakgear_rent, root. The site URL is http://localhost/peakgear/. PHP uses Asia/Kuala_Lumpur and each web database connection uses +08:00 so CURDATE(), rental dates and TIMESTAMP values agree.
5. From Laragon Terminal in the application folder run **php spark db:seed Catalogue** and **php spark peakgear:admin** for a new installation. The seeder skips existing equipment codes. The CLI prompts for a management email ending in @adminpeakgear.com and prints a generated password. Register a customer on the website.
6. Open the catalogue, sign in, book an item and download the slip. If a framework file is missing, check vendor/codeigniter4/framework/system/Boot.php under the active project. If routes fail, check the Apache rewrite settings and base URL.

## Optional local demonstration

Create a dedicated customer through registration and a dedicated management account with the CLI. In your private local .env set CI_ENVIRONMENT to development, demo.enabled to true and fill demo.customer.email, demo.customer.password, demo.admin.email and demo.admin.password with those accounts. The two buttons populate the form. Select Sign in to authenticate normally. Never use real credentials for the demonstration. Production hides the buttons.

## Final folder structure

| Path | Purpose |
|---|---|
| app/Controllers | Account, Shop, Bookings, Gear and Office handle their own workflows. Site shares response and PDF helpers. |
| app/Models, app/Libraries | UserModel accesses accounts. RentalService handles transactions, availability and pricing. Reports queries the five tables. |
| app/Views | Public pages at the top level, customer and management pages in their respective folders, reusable layout, cards, table and PDF in includes. |
| app/Config, app/Filters | Framework configuration, routes and role checks |
| app/Commands, app/Database/Seeds | CLI admin creation and catalogue setup |
| public | Front controller, assets and equipment uploads |
| database, references | Portable deployment schema and four authoritative course references |
| writable, vendor | Sessions, logs, cache and installed runtime packages |
| docs, tests, tools | Illustrated manual, ERD, verification scripts and ZIP builders |

## InfinityFree deployment

Extract the hosting ZIP locally. Create the provider database, select it in phpMyAdmin and import offline/database/peakgear_rent.sql once if empty. Upload the contents of htdocs using FTP, including hidden .htaccess files. Copy htdocs/private/.env.hosting.example to htdocs/private/.env and fill in the actual HTTPS URL and provider-assigned database hostname, database, user and password. Set production mode. Allow PHP to write private/writable and uploads/equipment. Keep offline files off the server. See HOSTING.md for account initialisation and verification.

Local and hosted records are independent. Team contributions, lecturer approval, contacts and presentation evidence are supplied by the student group. See docs/User-Manual.pdf, docs/DATABASE.md, TEST_RESULTS.md and IMAGE_CREDITS.md.
