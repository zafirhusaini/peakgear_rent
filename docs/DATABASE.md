# Database relationships

The authoritative schema is database/peakgear.sql. One rental has many lines. Each line records one equipment type, its booked price, quantity, subtotal and final inspection. Users are linked to transactions in their customer or staff capacity. The rental/equipment pair must be unique.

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
- rentals stores the customer, collection/return staff, dates, status, generated rental_days and transaction total.
- rental_items preserves historical prices and returned/damaged quantities.
- stock_adjustments stores the responsible admin and reason for each exceptional change, including damage during return.

The export declares seven foreign keys, eleven triggers, five procedures, one function and five final views. phpMyAdmin's temporary stand-in tables are replaced by views during a fresh import. Quantity and role checks rely on declared types, triggers and routines. There are no separate named CHECK constraints in the export. Equipment with transaction history is deactivated when removed. No additional business table is needed for charts, the cart or sessions.
