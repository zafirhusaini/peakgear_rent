# PeakGear Rent — Simplified CodeIgniter 4 Refactoring

Revision: simplified-ci4 | December 2026

## 1. Objective and reference precedence
Refactor the existing working CodeIgniter application into readable student-friendly MVC code, preserving its approved design and all business functionality. This document replaces prior refactoring instructions. Read all four files in `references/` on `simplified-ci4`: official IMS566 PDF (academic requirements), IMPLEMENTATION_REQUIREMENTS.md (functional rules), this file (architecture/delivery), and peakgear_rent.sql (actual schema). If a real conflict remains, disclose it rather than silently inventing changes. No switch to Slim or native PHP.

## 2. Git workflow
Repository `zafirhusaini/peakgear_rent`. Target branch `simplified-ci4` was created from static `main`; it is not yet a CI4 application. Fetch and inspect latest `infinityfree` as the working PHP baseline; reuse its tested functionality and assets. Integrate necessary files into `simplified-ci4` while preserving its new references. Use static main only as UI reference. Preserve `main`, `php-localhost`, `infinityfree` and prior releases; commit only to target branch, no merges into main. Remove obsolete static pages/duplicate assets only after replacement routes and visual equivalence are verified. Do not copy old SQL or conflicting migration instructions into the new references. Do not rewrite from scratch unnecessarily.

## 3. Simple folder layout
Use standard CodeIgniter 4 MVC with descriptive filenames and minimal custom layers. Illustrative structure (retain all required framework/configuration files):

```text
peakgear/
  app/
    Config/
    Controllers/
      Home.php
      Auth.php
      Customer.php
      Management.php
    Models/
      UserModel.php
      EquipmentModel.php
      RentalModel.php
      RentalItemModel.php
      StockAdjustmentModel.php
    Views/
      index.php
      equipment.php
      login.php
      register.php
      customer/
      management/
      includes/
    Filters/
    Libraries/       # only necessary shared business logic, e.g. RentalService
    Database/Seeds/
  public/
    css/
    js/
    images/
    uploads/
    index.php
    .htaccess
  database/
    peakgear_rent.sql
  references/
  vendor/
  writable/
  tests/
  .env.example
  .gitignore
  .htaccess
  composer.json
  composer.lock
  spark
  README.md
```

The four controller names are proposed organisation, not a requirement to create oversized controllers. Keep a small shared service where transaction/availability logic is reused; do not duplicate complex rules or remove security layers merely to reduce folders. Views contain presentation, controllers coordinate requests, models/database helpers access data, services handle shared transactional operations. Use CodeIgniter routing, validation, session, filters and model/query builder genuinely. Keep Bootstrap and local libraries/assets, including icon fonts. If asset paths move, update all templates, database image paths, seeders and PDF references coherently. Preserve existing approved photos. Retain required framework files and meaningful tests; no unnecessary architecture, Node build or extra framework.

## 4. New database and compatibility
Local target `peakgear_rent`, a newly created database, not the old `peakgear`. Inspect actual uploaded schema before editing: ordinary rental_days column, no remember_token, INT UNSIGNED IDs, five tables, seven foreign keys, no CHECK clauses in exported file. Update model allowedFields, insert/update logic, seeders and queries accordingly. Explicitly write rental_days at creation. Ensure enum/category values, stock adjustment names, timestamps, image paths and report queries match. No triggers/procedures/functions/views/generated columns or additional tables. Enforce all business rules in PHP and preserve keys, indexes, transactions, concurrency protection and historical pricing. Do not execute destructive SQL on the user's databases. Preserve old `peakgear` as backup; no mandatory migration or automatic copy of existing records. If requested, provide separate opt-in validated migration instructions with backups and mapping.

Provide a clean importable `database/peakgear_rent.sql` derived from reference; no CREATE DATABASE/USE, private data or privileged statements. The reference explicitly specifies utf8mb4_0900_ai_ci on users and omits explicit engine/charset on four other tables. For portable deployment, verify supported collation and use explicit InnoDB and a common utf8mb4 collation (e.g. utf8mb4_unicode_ci if supported) consistently in the deployment copy. Document this compatibility-only change; do not silently edit the user's reference or actual database. Test foreign keys and imports on target engine. No reliance on CHECK clauses, and no claim of hosting compatibility without evidence.

## 5. Local setup
Windows Laragon folder `D:\app\laragon\www\peakgear\`; required URL `http://localhost/peakgear/`. Keep Apache/MySQL; no .test domain, Spark Serve or separate virtual host required. Supply secure root-to-public routing for this subdirectory; deny direct access to private files (including .env, app, vendor, writable, database, references, tests, backups and config). Verify actual HTTP access denial, prevent upload execution, and test routes/assets/forms/redirects/PDFs. Do not simply expose the full project root. If actual Apache setup requires a configuration adjustment, document it precisely.

Local .env.example values:

```ini
CI_ENVIRONMENT = development
app.baseURL = 'http://localhost/peakgear/'
app.indexPage = ''
database.default.hostname = localhost
database.default.database = peakgear_rent
database.default.username = root
database.default.password =
database.default.DBDriver = MySQLi
database.default.port = 3306
database.default.charset = utf8mb4
database.default.DBCollat = utf8mb4_unicode_ci
```

Actual credentials configurable; never commit .env. Supply explicit local-only demo configuration and secure seed/setup commands. Reuse safe equipment seeding and admin creation; update for schema. Provide a simple sequence: backup old folder/database/uploads; extract complete new package into active peakgear folder; configure .env; verify already-created new database (import schema only if empty and not yet created); seed equipment and create admin/demo accounts; open URL and smoke-test. Do not require reimporting tables that already exist. Keep old app/database together as rollback. Old and new code must not share a mismatched schema.

## 6. InfinityFree deployment
Same source with environment-specific configuration. Verify current provider limits and official support information: PHP/database versions, InnoDB/transactions/row locks, foreign keys, collation, extensions, sessions, Apache rewrites, upload limits and DomPDF. Bundle vendor and assets for FTP deployment without server Composer/SSH/terminal. No cron/background worker/Node build required. Provide hosting .env template with actual assigned database host/name/user/password and URL, production error handling, secure private-file protection and writable path instructions. Disable demo buttons in production. Provide safe initial admin creation without terminal (prefer securely generated hash imported privately or an appropriately protected one-time setup removed after use); never publish credentials. Document local and hosted databases are independent, optional private migration and image transfer. Verify actual hosted behavior before declaring deployment successful.

## 7. Testing
Use isolated disposable databases. Confirm fresh import, five tables and seven FKs, no unsupported objects, correct rental_days and rates, safe seeding. Test registration/login/logout, role and record ownership, CRUD, search, photos, cart, availability, concurrent reservations and stock adjustments, cancellations, collection/return, damage/repair, overdue shortage, invalid operations and rollback. Test charts, rental slips and three filtered PDF reports, empty states, responsive layouts, actual subdirectory URL, assets and blocked private paths. Compare approved UI. Use Chrome for browser testing as required by assignment. Record commands/environment/pass/fail and unverified Windows or hosting tests; don't fabricate results. Keep concise README, implementation checklist and test results; update old MODULE_CHECKLIST if retained so it cannot contradict current scope.

## 8. Packaging and completion
Commit source and lockfile on simplified-ci4 only; exclude real .env, passwords/hashes, private records, backups, logs and sessions. Provide complete downloadable Laragon and InfinityFree ZIP packages with installed vendor dependencies, local assets/photos, schema, configuration templates and concise installation/deployment guidance. Normal GitHub source ZIP is insufficient when vendor excluded. Verify archives and checksums, report actual links or packaging limitations. Keep private references and database exports outside accessible web paths. Include licence attribution where applicable. Document changed files, branch/commit, test results, unresolved issues and exact setup steps. Complete implementation rather than only planning; do not claim successful push, release, hosting or tests without actual evidence.
