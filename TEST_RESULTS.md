# InfinityFree refactoring tests

Verified in an isolated Linux workspace, PHP 8.3.37, CodeIgniter 4.7.7, MySQL 8.0.32 with STRICT_TRANS_TABLES and ONLY_FULL_GROUP_BY, Apache 2.4 and Chromium. No user installation was modified.

- Imported peakgear_hosting.sql into a fresh disposable schema and ran end-to-end HTTP tests with no routines, functions, views or triggers. The generated day count and historical rates were retained.
- Imported the exact export from main and applied migrate_to_hosting.sql twice. Compared dumps of all five tables before and afterwards. Repeated migration testing on a populated disposable copy containing six rentals and 22 stock adjustments, comparing full ordered row dumps and AUTO_INCREMENT values. Checks matched.
- tests/database.php passed peak versus unrelated reservations, inclusive boundaries, full rollback after invalid second line, protected stock reductions, retained historical prices, cancellation, same-day billing, duplicate actions, overdue stock, damage and repair.
- tests/concurrency.py used independent authenticated sessions racing to book one unit and racing a booking against stock-out. Each race produced exactly one winner.
- tests/workflow.py, tests/equipment.py and tests/access.py passed registration/login/logout, reserved domain, role/ownership enforcement, CSRF, cart, multi-item rental, collections, inspections, uploads, delete/deactivate, six adjustments, customer cancellation, rental slip and three report downloads. Apache denied private-file requests.
- Chromium rendered local assets and the dashboard charts and checked eight pages for overflow at 375, 768 and 1366 pixels under the actual /peakgear/ Apache route.

To repeat: import the clean schema into an empty disposable database named peakgear_test_*; set PG_TEST_DATABASE and run php tests/database.php from the configured local project. For HTTP tests select a separate disposable database in .env, seed its catalogue and create a CLI admin. Set PEAKGEAR_TEST_DISPOSABLE=yes, PEAKGEAR_TEST_URL to the explicit localhost port and subdirectory, PEAKGEAR_TEST_ADMIN_EMAIL and PEAKGEAR_TEST_ADMIN_PASSWORD privately. Run the four Python HTTP scripts above with Python 3 and requests installed. Never point these tests at personal records.

Native Windows Laragon and an actual InfinityFree account were unavailable. Provider documentation and per-file package limits were checked. Actual hosted engine/version, SQL modes, PHP extensions, write permissions, sessions, rewrite handling, concurrent transactions, FTP and PDF behaviour must be verified on the account.

Extracted the hosted ZIP, configured its private .env for the disposable server, and served its htdocs as the Apache document root. Homepage, catalogue, login and local image returned 200. Requests for private/.env, private/vendor/autoload.php and private/writable/logs/ returned 403. Repeated the HTTP registration, booking, slip, collection, return and three report exports using this layout. Passed.
