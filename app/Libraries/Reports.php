<?php

namespace App\Libraries;

class Reports
{
    private const QUERIES = [
        'dashboard_summary' => <<<'SQL'
SELECT (select count(0) from `equipment_items` where (`equipment_items`.`is_active` = true)) AS `total_equipment_types`, (select coalesce(sum(`equipment_items`.`total_stock`),0) from `equipment_items`) AS `total_equipment_units`, (select coalesce(sum(GREATEST(0, CAST(equipment_items.total_stock AS SIGNED)-CAST(equipment_items.company_hold_stock AS SIGNED)-CAST(equipment_items.damaged_stock AS SIGNED)-COALESCE((SELECT SUM(i.quantity) FROM rental_items i JOIN rentals b ON b.id=i.rental_id WHERE i.equipment_id=equipment_items.id AND (b.status='picked_up' OR (b.status='confirmed' AND CURDATE() BETWEEN b.pickup_date AND b.return_due_date))),0))),0) from `equipment_items` where (`equipment_items`.`is_active` = true)) AS `available_equipment_units`, (select count(0) from `rentals` where (`rentals`.`status` = 'confirmed')) AS `confirmed_bookings`, (select count(0) from `rentals` where (`rentals`.`status` = 'picked_up')) AS `active_rentals`, (select count(0) from `rentals` where (`rentals`.`status` = 'returned')) AS `completed_rentals`, (select count(0) from `rentals` where (`rentals`.`status` = 'cancelled')) AS `cancelled_rentals`, (select coalesce(sum(`equipment_items`.`company_hold_stock`),0) from `equipment_items`) AS `company_held_units`, (select coalesce(sum(`equipment_items`.`damaged_stock`),0) from `equipment_items`) AS `damaged_equipment_units`
SQL,
        'inventory_report' => <<<'SQL'
SELECT `e`.`id` AS `id`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `e`.`daily_rate` AS `daily_rate`, `e`.`total_stock` AS `total_stock`, `e`.`company_hold_stock` AS `company_hold_stock`, `e`.`damaged_stock` AS `damaged_stock`, GREATEST(0, CAST(e.total_stock AS SIGNED)-CAST(e.company_hold_stock AS SIGNED)-CAST(e.damaged_stock AS SIGNED)-COALESCE((SELECT SUM(i.quantity) FROM rental_items i JOIN rentals b ON b.id=i.rental_id WHERE i.equipment_id=e.id AND (b.status='picked_up' OR (b.status='confirmed' AND CURDATE() BETWEEN b.pickup_date AND b.return_due_date))),0)) AS `available_stock`, (case when (`e`.`is_active` = false) then 'Inactive' when (GREATEST(0, CAST(e.total_stock AS SIGNED)-CAST(e.company_hold_stock AS SIGNED)-CAST(e.damaged_stock AS SIGNED)-COALESCE((SELECT SUM(i.quantity) FROM rental_items i JOIN rentals b ON b.id=i.rental_id WHERE i.equipment_id=e.id AND (b.status='picked_up' OR (b.status='confirmed' AND CURDATE() BETWEEN b.pickup_date AND b.return_due_date))),0)) = 0) then 'Unavailable' else 'Available' end) AS `equipment_status` FROM `equipment_items` AS `e`
SQL,
        'rental_details' => <<<'SQL'
SELECT `r`.`id` AS `rental_id`, `r`.`rental_code` AS `rental_code`, `u`.`name` AS `customer_name`, `u`.`phone` AS `customer_phone`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `r`.`pickup_date` AS `pickup_date`, `r`.`return_due_date` AS `return_due_date`, `r`.`rental_days` AS `rental_days`, `ri`.`quantity` AS `quantity`, `ri`.`daily_rate` AS `daily_rate`, `ri`.`subtotal` AS `subtotal`, `ri`.`returned_qty` AS `returned_qty`, `ri`.`damaged_qty` AS `damaged_qty`, (`ri`.`returned_qty` - `ri`.`damaged_qty`) AS `usable_returned_qty`, `ri`.`inspection_notes` AS `inspection_notes`, `r`.`total_amount` AS `total_amount`, `r`.`status` AS `status` FROM (((`rental_items` `ri` join `rentals` `r` on((`r`.`id` = `ri`.`rental_id`))) join `users` `u` on((`u`.`id` = `r`.`user_id`))) join `equipment_items` `e` on((`e`.`id` = `ri`.`equipment_id`)))
SQL,
        'rental_report' => <<<'SQL'
SELECT `r`.`id` AS `id`, `r`.`rental_code` AS `rental_code`, `u`.`name` AS `customer_name`, `u`.`email` AS `customer_email`, `u`.`phone` AS `customer_phone`, `r`.`pickup_date` AS `pickup_date`, `r`.`return_due_date` AS `return_due_date`, `r`.`rental_days` AS `rental_days`, `r`.`total_amount` AS `total_amount`, `r`.`status` AS `status`, `r`.`actual_pickup_date` AS `actual_pickup_date`, `r`.`actual_return_date` AS `actual_return_date`, `r`.`cancelled_at` AS `cancelled_at`, `collector`.`name` AS `collected_by_name`, `receiver`.`name` AS `returned_by_name`, (case when ((`r`.`status` = 'picked_up') and (`r`.`return_due_date` < curdate())) then 'Yes' else 'No' end) AS `is_overdue`, `r`.`created_at` AS `created_at` FROM (((`rentals` `r` join `users` `u` on((`u`.`id` = `r`.`user_id`))) left join `users` `collector` on((`collector`.`id` = `r`.`collected_by`))) left join `users` `receiver` on((`receiver`.`id` = `r`.`returned_by`)))
SQL,
        'stock_adjustment_report' => <<<'SQL'
SELECT `sa`.`id` AS `id`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `u`.`name` AS `admin_name`, `sa`.`adjustment_type` AS `adjustment_type`, `sa`.`quantity` AS `quantity`, `sa`.`reason` AS `reason`, `sa`.`created_at` AS `created_at` FROM ((`stock_adjustments` `sa` join `equipment_items` `e` on((`e`.`id` = `sa`.`equipment_id`))) join `users` `u` on((`u`.`id` = `sa`.`admin_id`)))
SQL,
    ];
    public static function query(string $name, string $alias = 'report_rows')
    {
        $db = db_connect();
        $source = $db->newQuery()->select(new \CodeIgniter\Database\RawSql(substr(self::QUERIES[$name], 7)));
        return $db->newQuery()->fromSubquery($source, $alias);
    }
}
