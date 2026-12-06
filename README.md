# PeakGear Rent

PeakGear Rent is a frontend prototype for hiking equipment rental and inventory management. Hikers can browse gear, book multiple items, track a request, edit pending bookings, and download rental slips. Administrators manage equipment and categories, review requests, record collections and inspections, and export filtered PDF reports.

## Run locally

1. Open this repository in VS Code.
2. Open `index.html` with the Live Server extension.
3. Use the same browser and Live Server URL for both roles so they share the demo inventory and bookings.

The site is static. No package installation, backend, or database configuration is needed. The required libraries and Inter font are bundled under `assets/vendor` with their licenses. The demo gear uses generated images that illustrate the equipment categories.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Hiker | `hiker@peakgear.com` | `Hiker123!` |
| Administrator | `admin@peakgear.com` | `Admin123!` |

The first load seeds one administrator, five hikers, five categories, ten equipment types, and twelve rentals with dates relative to the current date in Malaysia. Public registration creates hiker accounts. To reset demo data, clear this site's browser storage.

## Try the complete workflow

1. Log in as the hiker, add a tent and backpack to a rental, and choose today for pickup and a later date for return.
2. Check the quantities, daily rates, and total. Submit the booking and download its pending rental slip from **My rentals**.
3. Log out, log in as the administrator, and approve the booking in **Rental management**. Check the reservation in **Equipment inventory**.
4. Open **Equipment collection** and mark the booking as picked up.
5. Open **Equipment returns** and enter the returned and damaged quantities. A missing unit counts as lost. A return can contain usable, damaged, and lost units.
6. Verify that damaged and missing units were removed from usable stock. Filter and download a report from **Reports**.
7. Log in as the hiker again and open the completed rental and its updated slip.

Pickup is the first occupied rental day. The expected return date is excluded from charged and reserved days, with a minimum of one day. Pending requests do not reserve gear. Confirmed bookings reserve their date range. Collected gear stays unavailable until a return is recorded. The collection screen also checks physical stock, which matters if a previous renter is late. Deposits are tracked separately from rental totals and default to RM0.

## Data and implementation

HTML and Bootstrap 5.3 provide page structure and components. Custom CSS and vanilla JavaScript implement the interface and business rules. Bootstrap Icons supplies icons, Chart.js draws dashboard charts, SweetAlert2 handles confirmation and feedback, and jsPDF with AutoTable exports reports.

LocalStorage stores six collections in one document. SessionStorage stores the active account and the hiker's draft equipment selection.

| Collection | Relationships |
| --- | --- |
| `users` | One hiker can have many rentals. |
| `admins` | One administrator can process many rentals. |
| `equipment_categories` | One category can contain many equipment types. |
| `equipment_items` | Each type belongs to a category and can appear on many rental lines. |
| `rentals` | Each booking belongs to a hiker and can reference a processing administrator. |
| `rental_items` | Each line links a rental to equipment and keeps the booked rate and inspection quantities. |

Rental references are generated sequentially by year. Booking prices are retained when inventory rates change. Administrative actions recheck the current booking status and inventory before saving. A browser lock serializes writes where Web Locks is supported.

## Prototype limitations

Authentication and access checks run in the browser. Demo passwords and records are visible to anyone with access to browser storage. Use fictional accounts and contact details. Data lives in one browser profile and origin, with no server-side integrity, multi-user synchronisation, online payments, or notifications.
