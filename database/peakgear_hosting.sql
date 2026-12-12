CREATE TABLE `users` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(191) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `emergency_contact` varchar(20) DEFAULT NULL,
  `role` enum('hiker','admin') NOT NULL DEFAULT 'hiker',
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `equipment_items` (
  `id` bigint UNSIGNED NOT NULL,
  `item_code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `category` enum('Camping Tents','Hiking Backpacks','Sleeping Equipment','Trekking Poles','Cooking Equipment','Lighting Equipment','Outdoor Accessories','Safety Equipment') NOT NULL,
  `description` text,
  `image` varchar(255) DEFAULT NULL,
  `daily_rate` decimal(10,2) NOT NULL,
  `total_stock` int UNSIGNED NOT NULL DEFAULT '0',
  `company_hold_stock` int UNSIGNED NOT NULL DEFAULT '0',
  `damaged_stock` int UNSIGNED NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `rentals` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `collected_by` bigint UNSIGNED DEFAULT NULL,
  `returned_by` bigint UNSIGNED DEFAULT NULL,
  `rental_code` varchar(30) NOT NULL,
  `pickup_date` date NOT NULL,
  `return_due_date` date NOT NULL,
  `actual_pickup_date` datetime DEFAULT NULL,
  `actual_return_date` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `rental_days` int UNSIGNED GENERATED ALWAYS AS (greatest(1,(to_days(`return_due_date`) - to_days(`pickup_date`)))) STORED,
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `status` enum('confirmed','picked_up','returned','cancelled') NOT NULL DEFAULT 'confirmed',
  `remarks` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `rental_items` (
  `id` bigint UNSIGNED NOT NULL,
  `rental_id` bigint UNSIGNED NOT NULL,
  `equipment_id` bigint UNSIGNED NOT NULL,
  `quantity` int UNSIGNED NOT NULL,
  `daily_rate` decimal(10,2) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `returned_qty` int UNSIGNED NOT NULL DEFAULT '0',
  `damaged_qty` int UNSIGNED NOT NULL DEFAULT '0',
  `inspection_notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `stock_adjustments` (
  `id` bigint UNSIGNED NOT NULL,
  `equipment_id` bigint UNSIGNED NOT NULL,
  `admin_id` bigint UNSIGNED NOT NULL,
  `adjustment_type` enum('stock_in','stock_out','company_hold','company_release','damaged','repaired') NOT NULL,
  `quantity` int UNSIGNED NOT NULL,
  `reason` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `equipment_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `item_code` (`item_code`),
  ADD KEY `idx_equipment_name` (`name`),
  ADD KEY `idx_equipment_category` (`category`),
  ADD KEY `idx_equipment_active` (`is_active`);

ALTER TABLE `rentals`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `rental_code` (`rental_code`),
  ADD KEY `fk_rentals_collected_by` (`collected_by`),
  ADD KEY `fk_rentals_returned_by` (`returned_by`),
  ADD KEY `idx_rental_status` (`status`),
  ADD KEY `idx_rental_dates` (`pickup_date`,`return_due_date`),
  ADD KEY `idx_rental_user` (`user_id`);

ALTER TABLE `rental_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_rental_equipment` (`rental_id`,`equipment_id`),
  ADD KEY `idx_rental_item_equipment` (`equipment_id`);

ALTER TABLE `stock_adjustments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_stock_admin` (`admin_id`),
  ADD KEY `idx_adjustment_type` (`adjustment_type`),
  ADD KEY `idx_adjustment_date` (`created_at`),
  ADD KEY `idx_adjustment_equipment` (`equipment_id`);

ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

ALTER TABLE `equipment_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `rentals`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `rental_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `stock_adjustments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=1;

ALTER TABLE `rentals`
  ADD CONSTRAINT `fk_rentals_collected_by` FOREIGN KEY (`collected_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rentals_returned_by` FOREIGN KEY (`returned_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rentals_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `rental_items`
  ADD CONSTRAINT `fk_rental_items_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rental_items_rental` FOREIGN KEY (`rental_id`) REFERENCES `rentals` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `stock_adjustments`
  ADD CONSTRAINT `fk_stock_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_stock_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
