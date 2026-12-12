# Database relationships

The authoritative schema is database/peakgear_rent.sql. One rental has many lines. Each line records one equipment type, its booked price, quantity, subtotal and final inspection. Users are linked to transactions in their customer or staff capacity. The rental/equipment pair must be unique.

```mermaid
erDiagram
    users ||--o{ rentals : books
    users o|--o{ rentals : collects
    users o|--o{ rentals : receives
    rentals ||--|{ rental_items : includes
    equipment_items ||--o{ rental_items : supplies
    equipment_items ||--o{ stock_adjustments : affects
    users ||--o{ stock_adjustments : records
```

- users stores credentials as PHP password hashes and authorises using the stored role.
- equipment_items stores the immutable unique code, category, price, physical units, held units and damaged units.
- rentals stores the customer, collection/return staff, dates, status, PHP-calculated rental_days and transaction total.
- rental_items preserves historical prices and returned/damaged quantities.
- stock_adjustments stores the responsible admin and reason for each exceptional change, including damage during return.

The new database has seven foreign keys and a PHP-calculated rental_days column. RentalService locks equipment in primary-key order before reading current reservations at READ COMMITTED isolation. Confirmations, cancellations, collections, inspections and adjustments commit atomically. Availability counts peak simultaneous reservations using date events. Overdue picked-up units stay reserved. Dashboard and reports use joins over the five tables. See HOSTING.md for setup and recovery.
