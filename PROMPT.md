# PeakGear Rent – Hiking Equipment Rental & Inventory Management System

## 1. Project Overview

Act as an experienced web developer and UI/UX designer. Develop a complete, responsive and functional web application called **PeakGear Rent**, a hiking equipment rental and inventory management system.

The system digitalises manual hiking equipment rental and inventory tracking. Hikers can browse equipment, check availability, submit rental bookings and download rental slips. Administrators can manage equipment inventory, approve rental requests, handle equipment collection and returns, and generate reports.

Keep the system simple, practical and suitable for a university-level group assignment. Avoid unnecessary enterprise-level features and complicated architecture.

All core features must work. Do not create only a static interface or dashboard mockup.

## 2. Technology Stack

Use the following technologies:

- HTML5 — Page structure.
- CSS3 — Custom styling.
- Vanilla JavaScript (ES6+) — Application functionality.
- Bootstrap 5.3 — Main CSS and responsive UI framework.
- Bootstrap Icons — Interface icons.
- Chart.js — Simple dashboard charts.
- SweetAlert2 — Confirmation dialogs and notifications.
- jsPDF and jsPDF-AutoTable — PDF export.
- LocalStorage — Simulated database.
- SessionStorage — Simulated login sessions.

Use CDN libraries where appropriate.

Do not use React, Vue, Angular, PHP, Laravel, Node.js, Firebase or MySQL.

The application must run using VS Code Live Server without requiring package installation or backend configuration.

## 3. Branding and UI Design

**System name:** PeakGear Rent

**Full title:** Hiking Equipment Rental & Inventory Management System

**Tagline:** Gear Up. Explore More.

Create a modern outdoor-inspired design that combines the appearance of a hiking equipment catalogue with a professional management dashboard.

### Colour Palette

- Primary: Forest Green (#166534)
- Secondary: Olive Green (#4D7C0F)
- Accent: Amber (#D97706)
- Background: Off White (#F8FAF7)
- Cards: White (#FFFFFF)
- Text: Dark Charcoal (#1F2937)
- Muted Text: Grey (#6B7280)

Use Inter or Poppins as the main font.

Design requirements:

- Clean and professional layout.
- Responsive Bootstrap components.
- High-quality hiking equipment images.
- Consistent buttons, forms and status badges.
- Rounded cards with subtle shadows.
- Clear typography and spacing.
- Collapsible administrator sidebar.
- Mobile-friendly navigation.
- Accessible form labels and readable text.

Avoid excessive animations, gradients, oversized headings and unnecessary decorative elements.

## 4. User Roles

Implement exactly two user roles.

### Hiker (User)

- Register, log in and log out.
- View dashboard.
- Browse available equipment.
- Search and filter equipment.
- View equipment details.
- Create multi-item rental bookings.
- View rental history and booking status.
- Edit or cancel pending bookings.
- Download rental slips in PDF format.
- Manage personal profile.

### Administrator

- Log in and log out.
- View administrative dashboard.
- Manage equipment categories.
- Manage equipment inventory.
- Review rental bookings.
- Approve or reject rental requests.
- Record equipment collection.
- Process equipment returns.
- Record damaged or lost equipment.
- Generate PDF reports.

Implement simulated role-based access control using JavaScript.

Users must not be able to access administrator pages through normal application navigation.

## 5. Authentication Module

Create login and registration pages.

### Login Form

- Email address.
- Password.
- Show or hide password.
- Login button.
- Registration link.

### Registration Form

- Full name.
- Email address.
- Phone number.
- Emergency contact.
- Password.
- Confirm password.

Implement required field validation, duplicate email detection, password confirmation and invalid login feedback.

Redirect users to their respective dashboards after login.

Provide the following demonstration accounts:

**Administrator**

- Email: admin@peakgear.com
- Password: Admin123!

**Hiker**

- Email: hiker@peakgear.com
- Password: Hiker123!

Public registration must only create hiker accounts.

Use demonstration credentials only. Clearly document that frontend authentication is simulated and not suitable for production security.

## 6. Landing Page

Create a simple, attractive public landing page containing:

- PeakGear logo and navigation bar.
- Outdoor-themed hero section.
- Brief introduction to the rental service.
- Browse equipment button.
- Featured hiking equipment.
- Equipment categories.
- Simple explanation of the rental process.
- Login and registration links.
- Footer with contact information.

The landing page should resemble a modern hiking equipment rental website.

## 7. Hiker Dashboard

Create a personalised dashboard showing:

- Welcome message.
- Total rental bookings.
- Pending bookings.
- Active rentals.
- Completed rentals.
- Upcoming equipment collection.
- Recent rental records.
- Quick button to browse equipment.

Calculate all dashboard statistics dynamically from LocalStorage data.

## 8. Administrator Dashboard

Create a responsive administrative dashboard with a sidebar and top navigation bar.

Display summary cards for:

- Total equipment types.
- Available equipment units.
- Pending rental requests.
- Active rentals.
- Overdue returns.
- Total completed rental value.

Include:

- Monthly rental trend chart.
- Rental status distribution chart.
- Recent rental requests.
- Low-stock equipment list.

Use Chart.js for simple visualisations.

Do not hardcode dashboard statistics. Calculate all values from existing records.

## 9. Equipment Category Management

Implement complete CRUD operations for equipment categories.

Category fields:

- Category ID.
- Category name.
- Description.

Example categories:

- Tents & Shelters.
- Backpacks.
- Sleeping Systems.
- Lighting & Navigation.
- Cooking & Hydration.

Allow administrators to add, view, edit and delete categories.

Prevent category deletion when equipment records are still associated with the category.

## 10. Equipment Inventory Management

Implement complete CRUD operations for hiking equipment.

Equipment fields:

- Equipment ID.
- Equipment code.
- Equipment name.
- Category.
- Description.
- Equipment image.
- Weight in grams.
- Daily rental rate (RM).
- Total stock.
- Available stock.
- Condition status.
- Active or inactive status.

Equipment conditions:

- Good.
- Fair.
- Maintenance.
- Damaged.

Administrators can:

- Add equipment.
- View equipment details.
- Edit equipment information.
- Update rental rates.
- Update stock quantities.
- Update equipment conditions.
- Delete unused equipment records.
- Deactivate equipment with rental history.

Display inventory in a responsive table with search and category filters.

Ensure available stock never becomes negative or exceeds total usable stock.

## 11. Equipment Catalogue

Create a user-facing equipment catalogue using Bootstrap cards.

Each equipment card should display:

- Equipment image.
- Equipment name.
- Category.
- Daily rental price.
- Available stock.
- Condition.
- View details button.
- Add to rental button.

Provide search and filters for:

- Equipment name.
- Equipment code.
- Category.
- Availability.

Create an equipment details view containing the complete equipment information.

Inactive, damaged or unavailable equipment must not be selectable for new rentals.

## 12. Rental Booking Module

Allow hikers to rent multiple equipment items within a single booking.

### Rental Booking Form

Include:

- Automatically generated rental reference.
- Hiker information.
- Pickup date.
- Expected return date.
- Selected equipment items.
- Quantity for each item.
- Daily rental rate.
- Rental duration.
- Item subtotal.
- Total rental amount.
- Deposit amount, if applicable.
- Additional remarks.

Allow users to add and remove equipment items before submitting a booking.

### Automatic Rental Calculation

Calculate the rental duration based on the pickup and expected return dates. Use a minimum rental duration of one day and apply a consistent calendar-day counting rule throughout the system.

Calculate each item subtotal using:

Subtotal = Quantity × Daily Rate × Rental Days

Calculate the total rental amount using the sum of all item subtotals.

Display a clear rental summary before submission.

Example:

- Camping Tent: 2 units × RM25 × 3 days = RM150
- Hiking Backpack: 1 unit × RM15 × 3 days = RM45
- Total Rental Amount: RM195

Keep deposits separate from rental revenue. Do not implement actual online payments.

### Booking Validation

Prevent:

- Pickup dates in the past.
- Return dates earlier than pickup dates.
- Invalid or zero quantities.
- Quantities exceeding date-specific equipment availability.
- Bookings without equipment items.
- Duplicate equipment entries.
- Duplicate form submissions.
- Bookings containing inactive or damaged equipment.

Generate rental references automatically using the format:

RNT-2026-0001

Use the current year dynamically.

## 13. Rental CRUD Operations

Implement the complete CRUD cycle.

**Create:** Hikers submit new rental bookings.

**Read All:** Hikers view their rental history.

**Read One:** Hikers view individual rental details and item breakdowns.

**Update:** Hikers edit pending bookings, including rental dates and equipment quantities.

**Delete:** Hikers may delete eligible cancelled or rejected bookings that have no collection or return history.

Allow hikers to cancel pending bookings.

Users must only be able to access their own rental records through the application interface.

## 14. Rental Approval Module

Create an administrator rental management page.

Display all bookings in a responsive table containing:

- Rental reference.
- Hiker name.
- Pickup date.
- Expected return date.
- Total equipment quantity.
- Total rental amount.
- Booking status.
- Actions.

Administrators can:

- View rental details.
- Review selected equipment and quantities.
- Approve pending bookings.
- Reject pending bookings.
- Enter administrative remarks.

Require a reason when rejecting a booking.

Use SweetAlert2 confirmation dialogs before approving or rejecting bookings.

### Rental Statuses

- Pending.
- Confirmed.
- Picked Up.
- Returned.
- Rejected.
- Cancelled.

Main status workflow:

Pending → Confirmed → Picked Up → Returned

Alternative transitions:

- Pending → Rejected
- Pending → Cancelled
- Confirmed → Cancelled

Prevent invalid status transitions.

## 15. Equipment Availability and Stock Management

Implement a simple date-based equipment availability system.

Before accepting or approving a rental, calculate the quantity already reserved for the requested rental period.

Only confirmed and picked-up rentals should reserve equipment. Pending requests do not guarantee stock availability.

For the same equipment item, rental periods overlap when their occupied rental dates intersect.

Available quantity for requested dates equals usable equipment stock minus overlapping reserved quantities.

Recheck stock availability before approving a booking.

Ensure:

- Two bookings cannot reserve more equipment than the usable stock.
- Non-overlapping rental periods can use the same equipment.
- Cancelling a confirmed booking releases its reservation.
- Equipment already collected remains unavailable until returned.
- Damaged or lost equipment does not become available again.
- Stock is not deducted twice during approval and collection.

Derive date-specific availability from rental records rather than relying only on a single stored available-stock number.

Keep the inventory logic simple and consistent.

## 16. Equipment Collection Module

Administrators can process equipment collection for confirmed rentals.

Display:

- Rental reference.
- Hiker name.
- Pickup date.
- Equipment list.
- Approved quantities.
- Rental amount.

Allow administrators to mark the rental as Picked Up.

Validate that:

- The rental is confirmed.
- The collection date is valid.
- The required equipment remains physically available.
- The rental has not already been collected.

Record the responsible administrator.

Update the inventory availability display.

## 17. Equipment Return and Inspection Module

Administrators can process returns for picked-up rentals.

For each rented equipment item, record:

- Rented quantity.
- Returned quantity.
- Damaged quantity.
- Lost quantity.
- Return condition.
- Inspection remarks.

Return conditions:

- Good.
- Fair.
- Damaged.
- Lost.

Calculate lost quantity as rented quantity minus returned quantity.

Damaged quantity must not exceed returned quantity.

When processing a return:

- Record the actual return date.
- Release the active rental reservation.
- Return usable equipment to availability.
- Remove damaged and lost units from usable stock.
- Update equipment stock information.
- Change the rental status to Returned.

Prevent duplicate return processing.

Display an overdue indicator for rentals that have passed their expected return date and have not been returned.

Do not implement automatic late fees, insurance claims or repair management.

## 18. Search and Filter Module

Implement functional search and filtering for equipment and rental records.

Equipment filters:

- Keyword.
- Category.
- Availability.
- Condition.

Rental filters:

- Rental reference.
- Hiker name, for administrators.
- Rental status.
- Pickup date range.

Include:

- Search input.
- Filter dropdowns.
- Reset filters button.
- Matching record count.
- Appropriate empty-state messages.

Use simple JavaScript filtering and pagination where necessary.

## 19. PDF Export Module

Use jsPDF and jsPDF-AutoTable.

### Hiker Rental Slip

Allow hikers to download an individual rental slip containing:

- PeakGear logo or system name.
- Rental reference.
- Hiker name.
- Contact information.
- Pickup date.
- Expected return date.
- Rental duration.
- Equipment list.
- Quantities.
- Daily rental rates.
- Item subtotals.
- Total rental amount.
- Rental status.
- Administrator remarks.

Clearly identify pending rental requests as unconfirmed.

### Administrator Reports

Provide two main PDF reports:

1. Equipment inventory report.
2. Rental records report.

Reports should contain:

- Report title.
- Generation date.
- Applied filters.
- Summary information.
- Formatted data table.
- Page numbers.

Ensure the exported PDF reflects the currently filtered records.

## 20. Simulated Database Structure

Use LocalStorage to store six relational-style data collections based on the original PeakGear database proposal.

### users

- id
- name
- email
- password
- phone
- emergency_contact
- created_at
- updated_at

### admins

- id
- staff_code
- name
- email
- password
- phone
- position
- created_at
- updated_at

### equipment_categories

- id
- name
- description
- created_at
- updated_at

### equipment_items

- id
- category_id
- item_code
- name
- description
- image
- weight_grams
- daily_rate
- total_stock
- available_stock
- condition_status
- is_active
- created_at
- updated_at

### rentals

- id
- rental_code
- user_id
- admin_id
- pickup_date
- return_due_date
- actual_return_date
- rental_days
- total_amount
- deposit_amount
- status
- remarks
- created_at
- updated_at

### rental_items

- id
- rental_id
- equipment_id
- quantity
- daily_rate
- subtotal
- returned_qty
- damaged_qty
- return_condition
- created_at
- updated_at

Calculate lost quantity from existing rental item fields rather than creating another data collection.

### Database Relationships

- One user can have many rentals.
- One administrator can manage many rentals.
- One equipment category can contain many equipment items.
- One rental can contain many rental items.
- One equipment item can appear in many rental items.
- Rentals and equipment items have a many-to-many relationship resolved through rental_items.

Use JavaScript to simulate primary keys, foreign keys, unique constraints and referential integrity.

Preserve rental item prices when equipment rental rates are updated so historical rental amounts remain accurate.

## 21. Application Navigation

### Hiker Navigation

- Dashboard
- Browse Equipment
- New Rental
- My Rentals
- My Profile
- Logout

### Administrator Navigation

- Dashboard
- Equipment Inventory
- Equipment Categories
- Rental Management
- Equipment Collection
- Equipment Returns
- Reports
- My Profile
- Logout

Reuse the navigation layout across pages.

Avoid creating separate pages for every small action. Use Bootstrap modals for simple forms, detail views and confirmation actions where appropriate.

## 22. Project Folder Structure

Keep the project structure compact and easy to understand.

    peakgear/
    ├── index.html
    ├── login.html
    ├── register.html
    ├── user/
    │   ├── dashboard.html
    │   ├── equipment.html
    │   ├── booking.html
    │   └── rentals.html
    ├── admin/
    │   ├── dashboard.html
    │   ├── equipment.html
    │   ├── categories.html
    │   ├── rentals.html
    │   └── reports.html
    ├── assets/
    │   ├── css/
    │   │   └── style.css
    │   ├── js/
    │   │   ├── database.js
    │   │   ├── auth.js
    │   │   ├── layout.js
    │   │   ├── equipment.js
    │   │   ├── rentals.js
    │   │   ├── dashboard.js
    │   │   └── reports.js
    │   └── images/
    └── README.md

Implement equipment collection and return actions through modals within the administrator rental management page.

Implement profile editing through a reusable profile modal.

Keep CSS and JavaScript separate from HTML wherever practical.

## 23. Demonstration Data

Generate realistic demonstration data containing:

- 1 administrator.
- 5 hikers.
- 5 equipment categories.
- 10 equipment items.
- 12 rental bookings.
- Associated rental item records.

Example equipment:

- 2-Person Camping Tent — RM25/day.
- 4-Person Camping Tent — RM40/day.
- 50L Hiking Backpack — RM15/day.
- 70L Expedition Backpack — RM20/day.
- Sleeping Bag — RM10/day.
- Camping Sleeping Mat — RM8/day.
- LED Headlamp — RM5/day.
- Portable Camping Lantern — RM8/day.
- Portable Camping Stove — RM12/day.
- Camping Cookware Set — RM10/day.

Provide realistic stock quantities and equipment conditions.

Include examples of pending, confirmed, picked-up, returned, rejected and cancelled rentals.

Generate rental dates relative to the current date so the demonstration remains relevant.

Use Malaysian Ringgit (RM) and Malaysian date and time formatting.

Initialise demonstration data only when LocalStorage has no existing application data.

## 24. Functional and Technical Requirements

Ensure that:

- All navigation links work.
- All buttons perform their intended actions.
- CRUD operations work correctly.
- Data persists after refreshing the browser.
- Rental calculations are accurate.
- Stock validation prevents overbooking.
- Booking statuses follow valid transitions.
- Dashboard statistics update dynamically.
- PDF downloads work.
- Forms provide meaningful validation feedback.
- Destructive actions require confirmation.
- The interface is responsive.
- There are no broken links or browser console errors.

Use safe DOM manipulation when displaying user-generated content.

Create reusable JavaScript functions for data retrieval, record creation, updates, deletion, validation and rental calculations.

Avoid unnecessary code duplication and overly complicated architecture.

## 25. Testing Requirements

Test the following complete scenario:

1. Log in as a hiker.
2. Browse available equipment.
3. Create a rental containing multiple equipment items.
4. Verify automatic rental cost calculations.
5. Submit the rental request.
6. Log out and log in as an administrator.
7. Review and confirm the rental.
8. Verify the equipment reservation.
9. Process equipment collection.
10. Process equipment return and condition inspection.
11. Verify stock adjustments.
12. Download an administrative PDF report.
13. Log in as the hiker and verify the updated rental status.

Also test overlapping bookings, insufficient stock, invalid dates, damaged equipment returns, cancelled bookings and duplicate return processing.

## 26. Scope Limitations

Do not implement:

- Online payment gateways.
- Email or SMS notifications.
- Live chat.
- AI recommendations.
- GPS tracking.
- QR code scanning.
- Multiple rental branches.
- Equipment repair management.
- Advanced financial accounting.
- Additional user roles.
- External API integrations.
- Complex calendar libraries.

Focus on the core equipment rental and inventory management workflow.

## 27. Final Deliverables

Generate:

- Complete HTML files.
- Custom CSS stylesheet.
- Functional JavaScript modules.
- Bootstrap integration.
- Sample equipment images or suitable placeholders.
- LocalStorage demonstration database.
- Working CRUD operations.
- Rental cost calculations.
- Equipment availability validation.
- Equipment collection and return workflow.
- Working PDF exports.
- README.md.

The README should explain the project overview, technology stack, setup instructions, demonstration credentials, database relationships, core features and known limitations.

## 28. Final Instruction

Build the complete application, not just the landing page.

Prioritise functionality, consistent design, accurate rental calculations and reliable inventory management.

Keep the code beginner-friendly and suitable for students who are learning web application development.

The final application must demonstrate the complete workflow:

Browse Equipment → Create Rental → Admin Approval → Equipment Collection → Equipment Return → Stock Update → PDF Reporting.

Treat this as a functional frontend prototype. Do not claim that LocalStorage provides secure authentication, server-side database integrity or real multi-user synchronisation.

Keep the project compact, professional and easy to migrate to Laravel and MySQL in the future.