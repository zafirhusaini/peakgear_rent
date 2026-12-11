# Verification evidence

The tests used disposable Linux containers with PHP 8.3.37, CodeIgniter 4.7.7, MySQL 8.0.32, DomPDF 3.1.6 and the supplied SQL export. No existing Laragon database was accessed.

| Test | Observed result |
|---|---|
| Fresh SQL import and object counts | Five business tables, seven foreign keys, eleven triggers, five reporting views and six routines. Same-day minimum billing and generated totals passed. |
| Inventory transactions | Peak simultaneous demand, inclusive overlap, failed multi-item rollback, historical rates, cancelled reservations, overdue units, damage, repair and invalid collection/return checks passed. |
| Separate MySQL clients | Two requests for the last units produced one winner. Concurrent booking versus stock reduction also produced one winner. |
| Setup and persistence | Ran Catalogue twice. Existing item codes skipped. CLI generated a staff password and the account authenticated. Booking and stock changes remained visible to separate authenticated sessions. |
| Customer workflow | Registration, reserved domain and duplicate rejection, failed login, real login, add two items, invalid dates retaining cart, successful confirmation, booking details, cancellation, logout and rental slip download passed. |
| Management workflow | Dashboard, collection, damaged return, customer status update, equipment CRUD, direct photo upload, rejection of a non-image, all six adjustment types, delete and history-preserving deactivation passed. |
| Access control | Guest redirected to login. Hiker denied staff dashboard/report. Another user’s rental and slip returned 404. A POST without CSRF token could not change cart. Private configuration, vendor and SQL paths returned 404. |
| PDFs | Downloaded rental slip and all three staff reports. Confirmed PDF signatures and extracted text from the rental slip and a filtered inventory report. Verified the selected item, amounts, filter and page numbering. The six-page user manual is in docs/. |
| Chromium UI | Tested 375, 768 and 1366 px widths on home, catalogue, login, register and all staff modules. Fixed mobile account-menu overflow. Final run found no horizontal page overflow or JS errors. Monthly Chart.js instance rendered. |
| Dependencies | Composer platform checks passed. PHP lint completed. Runtime versions recorded in composer.lock. Extracted the ZIP to a new directory, loaded its bundled framework, listed its routes and ran the catalogue seeder from that copy. |

## Repeat the checks

1. Create an empty MySQL database with a name starting with **peakgear_test_**. Import database/peakgear.sql. Set PG_TEST_DATABASE, PG_TEST_HOST, PG_TEST_USER and PG_TEST_PASSWORD in your terminal environment. Run **php tests/database.php**. This test inserts fixtures and requires a new empty database on every run.
2. For HTTP tests, point a separate localhost instance at a different disposable database. Import the schema, seed Catalogue and create a CLI admin. Run the server on an explicit localhost port. Set PEAKGEAR_TEST_DISPOSABLE=yes, PEAKGEAR_TEST_URL, PEAKGEAR_TEST_ADMIN_EMAIL and PEAKGEAR_TEST_ADMIN_PASSWORD. With Python 3 and requests installed, run **python tests/workflow.py**, **python tests/equipment.py** and **python tests/access.py** in that order. These optional test dependencies are separate from the application runtime.
3. To verify release packaging, install production Composer dependencies on the build machine, then run **python tools/package.py peakgear-laragon.zip**. The script combines tracked source and runtime dependencies, excludes working sessions and uploads, and checks archive integrity.

Native Windows Laragon, its hosts mapping, Apache service configuration and a Windows reboot were not executed here. After configuring Laragon, verify peakgear.test, sign in, make a fictional booking, download its slip and reopen it after restarting Laragon. The screenshots and business data shown in the manual are from the disposable test installation.


## Localhost subdirectory update

Tested Apache 2.4.72 with mod_rewrite, PHP 8.3.37 and disposable MySQL 8.0.32 using /peakgear/ on localhost. Customer registration, authentication, two-item booking, collection, return, cancellation, rental and report PDF downloads passed. Equipment CRUD, upload validation and stock adjustments passed. Chromium followed homepage and customer links into login, rendered the management sidebar and Chart.js, and navigated Equipment, Rentals and Reports with local assets. Requests to .env, database exports, app and vendor were blocked. The physical public directory was blocked for direct requests. Existing Windows Laragon configuration was not available for testing.
