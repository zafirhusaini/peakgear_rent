-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 12, 2026 at 03:34 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `peakgear`
--

DELIMITER $$
--
-- Procedures
--
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_adjust_stock` (IN `p_equipment_id` BIGINT UNSIGNED, IN `p_admin_id` BIGINT UNSIGNED, IN `p_type` VARCHAR(30), IN `p_quantity` BIGINT, IN `p_reason` TEXT)   BEGIN

    DECLARE v_total BIGINT DEFAULT NULL;
    DECLARE v_held BIGINT;
    DECLARE v_damaged BIGINT;

    DECLARE v_old_usable BIGINT;
    DECLARE v_new_usable BIGINT;

    DECLARE v_reserved BIGINT DEFAULT 0;
    DECLARE v_peak_reserved BIGINT DEFAULT 0;

    DECLARE v_date DATE;
    DECLARE v_last_date DATE;

    DECLARE v_lock INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF v_lock = 1 THEN
            DO RELEASE_LOCK('peakgear_inventory');
        END IF;
        RESIGNAL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Management permission is required.';
    END IF;

    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Quantity must be greater than zero.';
    END IF;

    IF p_reason IS NULL
        OR CHAR_LENGTH(TRIM(p_reason)) = 0
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Please provide an adjustment reason.';
    END IF;

    SELECT GET_LOCK('peakgear_inventory', 10)
    INTO v_lock;

    IF COALESCE(v_lock, 0) <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inventory is busy. Please try again.';
    END IF;

    START TRANSACTION;

    SELECT
        total_stock,
        company_hold_stock,
        damaged_stock
    INTO
        v_total,
        v_held,
        v_damaged
    FROM equipment_items
    WHERE id = p_equipment_id
    FOR UPDATE;

    IF v_total IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment record not found.';
    END IF;

    SET v_old_usable = v_total - v_held - v_damaged;

    CASE p_type

        WHEN 'stock_in' THEN
            SET v_total = v_total + p_quantity;

        WHEN 'stock_out' THEN
            SET v_total = v_total - p_quantity;

        WHEN 'company_hold' THEN
            SET v_held = v_held + p_quantity;

        WHEN 'company_release' THEN
            SET v_held = v_held - p_quantity;

        WHEN 'damaged' THEN
            SET v_damaged = v_damaged + p_quantity;

        WHEN 'repaired' THEN
            SET v_damaged = v_damaged - p_quantity;

        ELSE
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid adjustment type.';

    END CASE;

    IF v_total < 0
        OR v_held < 0
        OR v_damaged < 0
        OR v_held + v_damaged > v_total
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Adjustment would produce invalid stock quantities.';
    END IF;

    SET v_new_usable = v_total - v_held - v_damaged;

    -- Protect existing reservations when usable stock decreases.

    IF v_new_usable < v_old_usable THEN

        SELECT GREATEST(
            CURDATE(),
            COALESCE(MAX(r.return_due_date), CURDATE())
        )
        INTO v_last_date

        FROM rentals r
        JOIN rental_items ri
            ON ri.rental_id = r.id

        WHERE ri.equipment_id = p_equipment_id
        AND r.status IN ('confirmed', 'picked_up');

        SET v_date = CURDATE();

        WHILE v_date <= v_last_date DO

            SELECT COALESCE(SUM(ri.quantity), 0)
            INTO v_reserved

            FROM rental_items ri
            JOIN rentals r
                ON r.id = ri.rental_id

            WHERE ri.equipment_id = p_equipment_id

            AND (
                (
                    r.status = 'confirmed'
                    AND r.pickup_date <= v_date
                    AND r.return_due_date >= v_date
                )
                OR
                (
                    r.status = 'picked_up'
                    AND DATE(
                        COALESCE(
                            r.actual_pickup_date,
                            r.pickup_date
                        )
                    ) <= v_date
                    AND (
                        r.return_due_date >= v_date
                        OR r.return_due_date < CURDATE()
                    )
                )
            );

            SET v_peak_reserved = GREATEST(
                v_peak_reserved,
                v_reserved
            );

            SET v_date = DATE_ADD(v_date, INTERVAL 1 DAY);

        END WHILE;

        IF v_new_usable < v_peak_reserved THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Adjustment conflicts with existing rental reservations.';
        END IF;

    END IF;

    UPDATE equipment_items
    SET
        total_stock = v_total,
        company_hold_stock = v_held,
        damaged_stock = v_damaged
    WHERE id = p_equipment_id;

    INSERT INTO stock_adjustments (
        equipment_id,
        admin_id,
        adjustment_type,
        quantity,
        reason
    )
    VALUES (
        p_equipment_id,
        p_admin_id,
        p_type,
        p_quantity,
        TRIM(p_reason)
    );

    COMMIT;

    DO RELEASE_LOCK('peakgear_inventory');

END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_cancel_rental` (IN `p_rental_id` BIGINT UNSIGNED, IN `p_user_id` BIGINT UNSIGNED)   BEGIN

    DECLARE v_lock INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF v_lock = 1 THEN
            DO RELEASE_LOCK('peakgear_inventory');
        END IF;
        RESIGNAL;
    END;

    SELECT GET_LOCK('peakgear_inventory', 10)
    INTO v_lock;

    IF COALESCE(v_lock, 0) <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inventory is busy. Please try again.';
    END IF;

    START TRANSACTION;

    UPDATE rentals
    SET status = 'cancelled'
    WHERE id = p_rental_id
    AND user_id = p_user_id
    AND status = 'confirmed';

    IF ROW_COUNT() <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'This booking cannot be cancelled.';
    END IF;

    COMMIT;

    DO RELEASE_LOCK('peakgear_inventory');

END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_collect_rental` (IN `p_rental_id` BIGINT UNSIGNED, IN `p_admin_id` BIGINT UNSIGNED)   BEGIN

    DECLARE v_lock INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF v_lock = 1 THEN
            DO RELEASE_LOCK('peakgear_inventory');
        END IF;
        RESIGNAL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Management permission is required.';
    END IF;

    SELECT GET_LOCK('peakgear_inventory', 10)
    INTO v_lock;

    IF COALESCE(v_lock, 0) <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inventory is busy. Please try again.';
    END IF;

    START TRANSACTION;

    IF NOT EXISTS (
        SELECT 1 FROM rentals
        WHERE id = p_rental_id
        AND status = 'confirmed'
        AND CURDATE() BETWEEN pickup_date AND return_due_date
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Booking is not eligible for collection.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM rental_items
        WHERE rental_id = p_rental_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Booking contains no equipment.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM rental_items ri
        JOIN equipment_items e
            ON e.id = ri.equipment_id
        WHERE ri.rental_id = p_rental_id

        AND ri.quantity > (
            CAST(e.total_stock AS SIGNED)
            - e.company_hold_stock
            - e.damaged_stock
            - (
                SELECT COALESCE(SUM(ri2.quantity), 0)
                FROM rental_items ri2
                JOIN rentals r2
                    ON r2.id = ri2.rental_id
                WHERE ri2.equipment_id = e.id
                AND r2.status = 'picked_up'
            )
        )
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient physical stock for collection.';
    END IF;

    UPDATE rentals
    SET
        status = 'picked_up',
        collected_by = p_admin_id
    WHERE id = p_rental_id
    AND status = 'confirmed';

    IF ROW_COUNT() <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment collection could not be completed.';
    END IF;

    COMMIT;

    DO RELEASE_LOCK('peakgear_inventory');

END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_create_rental` (IN `p_user_id` BIGINT UNSIGNED, IN `p_pickup_date` DATE, IN `p_return_date` DATE, IN `p_items` JSON)   BEGIN

    DECLARE v_rental_id BIGINT UNSIGNED;
    DECLARE v_equipment_id BIGINT UNSIGNED;
    DECLARE v_quantity BIGINT;
    DECLARE v_available BIGINT;
    DECLARE v_rental_code VARCHAR(30);
    DECLARE v_count INT;
    DECLARE v_index INT DEFAULT 0;
    DECLARE v_lock INT DEFAULT 0;
    DECLARE v_raw_id VARCHAR(100);
    DECLARE v_raw_qty VARCHAR(100);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF v_lock = 1 THEN
            DO RELEASE_LOCK('peakgear_inventory');
        END IF;
        RESIGNAL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = p_user_id
        AND role = 'hiker'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid customer account.';
    END IF;

    IF p_pickup_date IS NULL
        OR p_return_date IS NULL
        OR p_pickup_date < CURDATE()
        OR p_return_date < p_pickup_date
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid rental dates.';
    END IF;

    IF p_items IS NULL
        OR JSON_TYPE(p_items) <> 'ARRAY'
        OR JSON_LENGTH(p_items) = 0
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Select at least one equipment item.';
    END IF;

    SELECT GET_LOCK('peakgear_inventory', 10)
    INTO v_lock;

    IF COALESCE(v_lock, 0) <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inventory is busy. Please try again.';
    END IF;

    START TRANSACTION;

    SET v_rental_code = CONCAT(
        'PGR-',
        LEFT(REPLACE(UUID(), '-', ''), 24)
    );

    INSERT INTO rentals (
        user_id,
        rental_code,
        pickup_date,
        return_due_date,
        status
    )
    VALUES (
        p_user_id,
        v_rental_code,
        p_pickup_date,
        p_return_date,
        'confirmed'
    );

    SET v_rental_id = LAST_INSERT_ID();
    SET v_count = JSON_LENGTH(p_items);

    WHILE v_index < v_count DO

        SET v_raw_id = JSON_UNQUOTE(
            JSON_EXTRACT(
                p_items,
                CONCAT('$[', v_index, '].equipment_id')
            )
        );

        SET v_raw_qty = JSON_UNQUOTE(
            JSON_EXTRACT(
                p_items,
                CONCAT('$[', v_index, '].quantity')
            )
        );

        IF v_raw_id IS NULL
            OR v_raw_id NOT REGEXP '^[1-9][0-9]{0,17}$'
            OR v_raw_qty IS NULL
            OR v_raw_qty NOT REGEXP '^[1-9][0-9]{0,8}$'
        THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid equipment ID or quantity.';
        END IF;

        SET v_equipment_id = CAST(v_raw_id AS UNSIGNED);
        SET v_quantity = CAST(v_raw_qty AS UNSIGNED);

        IF NOT EXISTS (
            SELECT 1
            FROM equipment_items
            WHERE id = v_equipment_id
            AND is_active = TRUE
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Selected equipment is inactive or unavailable.';
        END IF;

        IF EXISTS (
            SELECT 1 FROM rental_items
            WHERE rental_id = v_rental_id
            AND equipment_id = v_equipment_id
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Duplicate equipment item in booking.';
        END IF;

        SET v_available = fn_equipment_available(
            v_equipment_id,
            p_pickup_date,
            p_return_date
        );

        IF v_quantity > v_available THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Insufficient equipment availability.';
        END IF;

        INSERT INTO rental_items (
            rental_id,
            equipment_id,
            quantity,
            daily_rate,
            subtotal
        )
        VALUES (
            v_rental_id,
            v_equipment_id,
            v_quantity,
            0,
            0
        );

        SET v_index = v_index + 1;

    END WHILE;

    COMMIT;

    DO RELEASE_LOCK('peakgear_inventory');
    SET v_lock = 0;

    SELECT *
    FROM rentals
    WHERE id = v_rental_id;

END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_return_rental` (IN `p_rental_id` BIGINT UNSIGNED, IN `p_admin_id` BIGINT UNSIGNED, IN `p_inspection` JSON)   BEGIN

    DECLARE v_lock INT DEFAULT 0;
    DECLARE v_item_id BIGINT UNSIGNED;
    DECLARE v_last_id BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_equipment_id BIGINT UNSIGNED;
    DECLARE v_quantity INT;
    DECLARE v_damaged INT;
    DECLARE v_damage_text VARCHAR(100);
    DECLARE v_notes TEXT;
    DECLARE v_item_count INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF v_lock = 1 THEN
            DO RELEASE_LOCK('peakgear_inventory');
        END IF;
        RESIGNAL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Management permission is required.';
    END IF;

    SELECT GET_LOCK('peakgear_inventory', 10)
    INTO v_lock;

    IF COALESCE(v_lock, 0) <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inventory is busy. Please try again.';
    END IF;

    START TRANSACTION;

    IF NOT EXISTS (
        SELECT 1 FROM rentals
        WHERE id = p_rental_id
        AND status = 'picked_up'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Rental is not eligible for return.';
    END IF;

    SELECT COUNT(*)
    INTO v_item_count
    FROM rental_items
    WHERE rental_id = p_rental_id;

    IF v_item_count = 0
        OR p_inspection IS NULL
        OR JSON_TYPE(p_inspection) <> 'OBJECT'
        OR JSON_LENGTH(p_inspection) <> v_item_count
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Inspect every rented equipment item.';
    END IF;

    inspection_loop:LOOP

        SELECT MIN(id)
        INTO v_item_id
        FROM rental_items
        WHERE rental_id = p_rental_id
        AND id > v_last_id;

        IF v_item_id IS NULL THEN
            LEAVE inspection_loop;
        END IF;

        SELECT equipment_id, quantity
        INTO v_equipment_id, v_quantity
        FROM rental_items
        WHERE id = v_item_id;

        SET v_damage_text = JSON_UNQUOTE(
            JSON_EXTRACT(
                p_inspection,
                CONCAT(
                    '$."',
                    v_equipment_id,
                    '".damaged_qty'
                )
            )
        );

        IF v_damage_text IS NULL
            OR v_damage_text NOT REGEXP '^[0-9]{1,9}$'
        THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Enter a valid damaged quantity for every item.';
        END IF;

        SET v_damaged = CAST(v_damage_text AS UNSIGNED);

        IF v_damaged > v_quantity THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Damaged quantity exceeds rented quantity.';
        END IF;

        SET v_notes = JSON_UNQUOTE(
            JSON_EXTRACT(
                p_inspection,
                CONCAT(
                    '$."',
                    v_equipment_id,
                    '".notes'
                )
            )
        );

        UPDATE rental_items
        SET
            returned_qty = v_quantity,
            damaged_qty = v_damaged,
            inspection_notes = v_notes
        WHERE id = v_item_id;

        IF v_damaged > 0 THEN

            UPDATE equipment_items
            SET damaged_stock = damaged_stock + v_damaged
            WHERE id = v_equipment_id;

            INSERT INTO stock_adjustments (
                equipment_id,
                admin_id,
                adjustment_type,
                quantity,
                reason
            )
            VALUES (
                v_equipment_id,
                p_admin_id,
                'damaged',
                v_damaged,
                CONCAT(
                    'Damage recorded during return of rental ',
                    p_rental_id,
                    '. ',
                    COALESCE(v_notes, '')
                )
            );

        END IF;

        SET v_last_id = v_item_id;

    END LOOP;

    UPDATE rentals
    SET
        status = 'returned',
        returned_by = p_admin_id
    WHERE id = p_rental_id
    AND status = 'picked_up';

    IF ROW_COUNT() <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Rental return could not be completed.';
    END IF;

    COMMIT;

    DO RELEASE_LOCK('peakgear_inventory');

END$$

--
-- Functions
--
CREATE DEFINER=`root`@`localhost` FUNCTION `fn_equipment_available` (`p_equipment_id` BIGINT UNSIGNED, `p_pickup_date` DATE, `p_return_date` DATE) RETURNS BIGINT READS SQL DATA BEGIN

    DECLARE v_usable_stock BIGINT DEFAULT NULL;
    DECLARE v_reserved BIGINT DEFAULT 0;
    DECLARE v_max_reserved BIGINT DEFAULT 0;
    DECLARE v_date DATE;

    IF p_pickup_date IS NULL
        OR p_return_date IS NULL
        OR p_return_date < p_pickup_date
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid rental date range.';
    END IF;

    SET v_usable_stock = (
        SELECT
            CAST(total_stock AS SIGNED)
            - company_hold_stock
            - damaged_stock
        FROM equipment_items
        WHERE id = p_equipment_id
    );

    IF v_usable_stock IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment record does not exist.';
    END IF;

    SET v_date = p_pickup_date;

    WHILE v_date <= p_return_date DO

        SELECT COALESCE(SUM(ri.quantity), 0)
        INTO v_reserved
        FROM rental_items ri
        INNER JOIN rentals r
            ON r.id = ri.rental_id

        WHERE ri.equipment_id = p_equipment_id

        AND (
            (
                r.status = 'confirmed'
                AND r.pickup_date <= v_date
                AND r.return_due_date >= v_date
            )

            OR

            (
                r.status = 'picked_up'
                AND DATE(
                    COALESCE(
                        r.actual_pickup_date,
                        r.pickup_date
                    )
                ) <= v_date

                AND (
                    r.return_due_date >= v_date
                    OR r.return_due_date < CURDATE()
                )
            )
        );

        SET v_max_reserved = GREATEST(
            v_max_reserved,
            v_reserved
        );

        SET v_date = DATE_ADD(v_date, INTERVAL 1 DAY);

    END WHILE;

    RETURN GREATEST(
        0,
        v_usable_stock - v_max_reserved
    );

END$$

DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `equipment_items`
--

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
) ;

--
-- Dumping data for table `equipment_items`
--

INSERT INTO `equipment_items` (`id`, `item_code`, `name`, `category`, `description`, `image`, `daily_rate`, `total_stock`, `company_hold_stock`, `damaged_stock`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'PGR-001', 'Alpine Ridge 2-Person Tent', 'Camping Tents', 'A lightweight, weather-ready shelter for two.', 'assets/images/equipment-01.jpg', 45.00, 10, 0, 0, 1, '2026-12-11 15:26:28', '2026-12-11 15:26:28'),
(2, 'PGR-002', 'Summit 4-Person Tent', 'Camping Tents', 'A roomy basecamp shelter for group adventures.', 'assets/images/equipment-02.jpg', 70.00, 10, 0, 0, 1, '2026-12-11 15:26:28', '2026-12-11 15:26:28'),
(3, 'PGR-003', 'Trail 45L Backpack', 'Hiking Backpacks', 'A comfortable, adjustable pack for weekend hikes.', 'assets/images/equipment-03.jpg', 25.00, 10, 0, 0, 1, '2026-12-11 15:26:28', '2026-12-11 15:26:28'),
(4, 'PGR-004', 'Expedition 65L Backpack', 'Hiking Backpacks', 'Supportive storage for longer journeys.', 'assets/images/equipment-04.jpg', 35.00, 10, 0, 0, 1, '2026-12-11 15:26:28', '2026-12-11 15:26:28'),
(5, 'PGR-005', 'Down Sleeping Bag', 'Sleeping Equipment', 'A warm, packable sleeping bag for cool nights.', 'assets/images/equipment-05.jpg', 22.00, 10, 0, 0, 1, '2026-12-11 15:26:28', '2026-12-11 15:26:28'),
(6, 'PGR-006', 'Insulated Sleeping Mat', 'Sleeping Equipment', 'Comfort and insulation between you and the ground.', 'assets/images/equipment-06.jpg', 12.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(7, 'PGR-007', 'Carbon Trekking Poles', 'Trekking Poles', 'Adjustable support for steep trails.', 'assets/images/equipment-07.jpg', 15.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(8, 'PGR-008', 'Trail Cooking Set', 'Cooking Equipment', 'Compact cookware for meals outdoors.', 'assets/images/equipment-08.jpg', 18.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(9, 'PGR-009', 'LED Headlamp', 'Lighting Equipment', 'Hands-free light for early starts and camp.', 'assets/images/equipment-09.jpg', 10.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(10, 'PGR-010', 'Waterproof Dry Bag', 'Outdoor Accessories', 'Keep your essentials dry on wet trails.', 'assets/images/equipment-10.jpg', 8.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(11, 'PGR-011', 'First Aid Kit', 'Safety Equipment', 'A portable kit for minor trail emergencies.', 'assets/images/equipment-11.jpg', 12.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29'),
(12, 'PGR-012', 'Camp Lantern', 'Lighting Equipment', 'Soft, portable light for your campsite.', 'assets/images/equipment-12.jpg', 12.00, 10, 0, 0, 1, '2026-12-11 15:26:29', '2026-12-11 15:26:29');

--
-- Triggers `equipment_items`
--
DELIMITER $$
CREATE TRIGGER `trg_equipment_before_insert` BEFORE INSERT ON `equipment_items` FOR EACH ROW BEGIN

    SET NEW.name = TRIM(NEW.name);

    IF NEW.name IS NULL OR CHAR_LENGTH(NEW.name) < 2 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment name is required.';
    END IF;

    IF NEW.daily_rate IS NULL OR NEW.daily_rate <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Daily rental price must be greater than zero.';
    END IF;

    IF NEW.total_stock IS NULL
        OR NEW.company_hold_stock IS NULL
        OR NEW.damaged_stock IS NULL
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Stock quantities are required.';
    END IF;

    IF NEW.company_hold_stock + NEW.damaged_stock
        > NEW.total_stock
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Held and damaged stock cannot exceed total stock.';
    END IF;

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_equipment_before_update` BEFORE UPDATE ON `equipment_items` FOR EACH ROW BEGIN

    SET NEW.name = TRIM(NEW.name);

    IF NEW.name IS NULL OR CHAR_LENGTH(NEW.name) < 2 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment name is required.';
    END IF;

    IF NEW.daily_rate IS NULL OR NEW.daily_rate <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Daily rental price must be greater than zero.';
    END IF;

    IF NEW.company_hold_stock + NEW.damaged_stock
        > NEW.total_stock
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid inventory quantities.';
    END IF;

    IF NEW.item_code <> OLD.item_code THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment code cannot be changed.';
    END IF;

END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rentals`
--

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
) ;

--
-- Triggers `rentals`
--
DELIMITER $$
CREATE TRIGGER `trg_rentals_before_insert` BEFORE INSERT ON `rentals` FOR EACH ROW BEGIN

    DECLARE v_role VARCHAR(10);

    SET v_role = (
        SELECT role FROM users
        WHERE id = NEW.user_id
    );

    IF v_role IS NULL OR v_role <> 'hiker' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Only customers can create rental bookings.';
    END IF;

    IF NEW.pickup_date IS NULL
        OR NEW.return_due_date IS NULL
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Pickup and return dates are required.';
    END IF;

    IF NEW.pickup_date < CURDATE() THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Pickup date cannot be in the past.';
    END IF;

    IF NEW.return_due_date < NEW.pickup_date THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Return date cannot be before pickup date.';
    END IF;

    IF NEW.status <> 'confirmed' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'New bookings must have Confirmed status.';
    END IF;

    IF NEW.collected_by IS NOT NULL
        OR NEW.returned_by IS NOT NULL
        OR NEW.actual_pickup_date IS NOT NULL
        OR NEW.actual_return_date IS NOT NULL
        OR NEW.cancelled_at IS NOT NULL
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid information for a new booking.';
    END IF;

    SET NEW.total_amount = 0.00;

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_rentals_before_update` BEFORE UPDATE ON `rentals` FOR EACH ROW BEGIN

    IF NEW.pickup_date <> OLD.pickup_date
        OR NEW.return_due_date <> OLD.return_due_date
        OR NEW.user_id <> OLD.user_id
        OR NEW.rental_code <> OLD.rental_code
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Confirmed booking information cannot be changed.';
    END IF;

    IF NEW.status <> OLD.status THEN

        IF NOT (
            (OLD.status = 'confirmed'
                AND NEW.status IN ('picked_up', 'cancelled'))
            OR
            (OLD.status = 'picked_up'
                AND NEW.status = 'returned')
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid rental status transition.';
        END IF;

        IF NEW.status = 'picked_up' THEN

            IF NEW.collected_by IS NULL OR NOT EXISTS (
                SELECT 1 FROM users
                WHERE id = NEW.collected_by
                AND role = 'admin'
            ) THEN
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'A valid management account is required.';
            END IF;

            SET NEW.actual_pickup_date = NOW();

        ELSEIF NEW.status = 'returned' THEN

            IF NEW.returned_by IS NULL OR NOT EXISTS (
                SELECT 1 FROM users
                WHERE id = NEW.returned_by
                AND role = 'admin'
            ) THEN
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'A valid management account is required.';
            END IF;

            IF EXISTS (
                SELECT 1 FROM rental_items
                WHERE rental_id = OLD.id
                AND returned_qty <> quantity
            ) THEN
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Complete the equipment return inspection first.';
            END IF;

            SET NEW.actual_return_date = NOW();

        ELSEIF NEW.status = 'cancelled' THEN

            SET NEW.cancelled_at = NOW();

        END IF;

    END IF;

END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rental_items`
--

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
) ;

--
-- Triggers `rental_items`
--
DELIMITER $$
CREATE TRIGGER `trg_rental_items_after_delete` AFTER DELETE ON `rental_items` FOR EACH ROW BEGIN

    UPDATE rentals
    SET total_amount = total_amount - OLD.subtotal
    WHERE id = OLD.rental_id;

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_rental_items_after_insert` AFTER INSERT ON `rental_items` FOR EACH ROW BEGIN

    UPDATE rentals
    SET total_amount = total_amount + NEW.subtotal
    WHERE id = NEW.rental_id;

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_rental_items_before_insert` BEFORE INSERT ON `rental_items` FOR EACH ROW BEGIN

    DECLARE v_days INT;
    DECLARE v_rate DECIMAL(10,2);
    DECLARE v_status VARCHAR(20);

    SELECT rental_days, status
    INTO v_days, v_status
    FROM rentals
    WHERE id = NEW.rental_id;

    SET v_rate = (
        SELECT daily_rate
        FROM equipment_items
        WHERE id = NEW.equipment_id
        AND is_active = TRUE
    );

    IF v_status IS NULL OR v_status <> 'confirmed' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment can only be added to a confirmed booking.';
    END IF;

    IF v_rate IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment is not available for rental.';
    END IF;

    IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Equipment quantity must be greater than zero.';
    END IF;

    IF NEW.returned_qty <> 0 OR NEW.damaged_qty <> 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'New rental items cannot contain return quantities.';
    END IF;

    SET NEW.daily_rate = v_rate;

    SET NEW.subtotal = ROUND(
        NEW.quantity * NEW.daily_rate * v_days,
        2
    );

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_rental_items_before_update` BEFORE UPDATE ON `rental_items` FOR EACH ROW BEGIN

    DECLARE v_status VARCHAR(20);

    SET v_status = (
        SELECT status
        FROM rentals
        WHERE id = OLD.rental_id
    );

    IF NEW.rental_id <> OLD.rental_id
        OR NEW.equipment_id <> OLD.equipment_id
        OR NEW.quantity <> OLD.quantity
        OR NEW.daily_rate <> OLD.daily_rate
        OR NEW.subtotal <> OLD.subtotal
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Original rental item details cannot be changed.';
    END IF;

    IF NEW.returned_qty > NEW.quantity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Returned quantity exceeds rented quantity.';
    END IF;

    IF NEW.damaged_qty > NEW.returned_qty THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Damaged quantity exceeds returned quantity.';
    END IF;

    IF v_status <> 'picked_up' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Return inspection requires a collected rental.';
    END IF;

END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `stock_adjustments`
--

CREATE TABLE `stock_adjustments` (
  `id` bigint UNSIGNED NOT NULL,
  `equipment_id` bigint UNSIGNED NOT NULL,
  `admin_id` bigint UNSIGNED NOT NULL,
  `adjustment_type` enum('stock_in','stock_out','company_hold','company_release','damaged','repaired') NOT NULL,
  `quantity` int UNSIGNED NOT NULL,
  `reason` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ;

--
-- Triggers `stock_adjustments`
--
DELIMITER $$
CREATE TRIGGER `trg_stock_adjustments_before_insert` BEFORE INSERT ON `stock_adjustments` FOR EACH ROW BEGIN

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = NEW.admin_id
        AND role = 'admin'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Only management can record stock adjustments.';
    END IF;

    IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Adjustment quantity must be greater than zero.';
    END IF;

    IF NEW.reason IS NULL
        OR CHAR_LENGTH(TRIM(NEW.reason)) = 0
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'An adjustment reason is required.';
    END IF;

END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `phone`, `emergency_contact`, `role`, `remember_token`, `created_at`, `updated_at`) VALUES
(1, 'PeakGear Management', 'admin@adminpeakgear.com', '$2y$10$FqvJSIHKUowd.JrSzXKFwe8L9a6ak5r.hIZMGpYisFDzMPSt9Zpsy', NULL, NULL, 'admin', NULL, '2026-12-11 15:29:04', '2026-12-11 15:29:04');

--
-- Triggers `users`
--
DELIMITER $$
CREATE TRIGGER `trg_users_before_insert` BEFORE INSERT ON `users` FOR EACH ROW BEGIN

    SET NEW.name = TRIM(NEW.name);
    SET NEW.email = LOWER(TRIM(NEW.email));

    IF NEW.name IS NULL OR CHAR_LENGTH(NEW.name) < 2 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Please enter a valid name.';
    END IF;

    IF NEW.email IS NULL OR NEW.email NOT REGEXP
        '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid email address.';
    END IF;

    IF NEW.password IS NULL OR CHAR_LENGTH(NEW.password) = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Password is required.';
    END IF;

    IF NEW.role IS NULL OR NEW.role NOT IN ('hiker', 'admin') THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid user role.';
    END IF;

    IF NEW.role = 'admin'
        AND SUBSTRING_INDEX(NEW.email, '@', -1)
            <> 'adminpeakgear.com'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid management email domain.';
    END IF;

    IF NEW.role = 'hiker'
        AND SUBSTRING_INDEX(NEW.email, '@', -1)
            = 'adminpeakgear.com'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'This email domain is reserved for management.';
    END IF;

END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_users_before_update` BEFORE UPDATE ON `users` FOR EACH ROW BEGIN

    SET NEW.name = TRIM(NEW.name);
    SET NEW.email = LOWER(TRIM(NEW.email));

    IF NEW.name IS NULL OR CHAR_LENGTH(NEW.name) < 2 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Please enter a valid name.';
    END IF;

    IF NEW.email IS NULL OR NEW.email NOT REGEXP
        '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid email address.';
    END IF;

    IF NEW.password IS NULL OR CHAR_LENGTH(NEW.password) = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Password is required.';
    END IF;

    IF NEW.role <> OLD.role THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Changing an existing account role is not allowed.';
    END IF;

    IF NEW.role = 'admin'
        AND SUBSTRING_INDEX(NEW.email, '@', -1)
            <> 'adminpeakgear.com'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid management email domain.';
    END IF;

    IF NEW.role = 'hiker'
        AND SUBSTRING_INDEX(NEW.email, '@', -1)
            = 'adminpeakgear.com'
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'This email domain is reserved for management.';
    END IF;

END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Stand-in structure for view `vw_dashboard_summary`
-- (See below for the actual view)
--
CREATE TABLE `vw_dashboard_summary` (
`total_equipment_types` bigint
,`total_equipment_units` decimal(32,0)
,`available_equipment_units` decimal(41,0)
,`confirmed_bookings` bigint
,`active_rentals` bigint
,`completed_rentals` bigint
,`cancelled_rentals` bigint
,`company_held_units` decimal(32,0)
,`damaged_equipment_units` decimal(32,0)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `vw_inventory_report`
-- (See below for the actual view)
--
CREATE TABLE `vw_inventory_report` (
`id` bigint unsigned
,`item_code` varchar(30)
,`equipment_name` varchar(150)
,`category` enum('Camping Tents','Hiking Backpacks','Sleeping Equipment','Trekking Poles','Cooking Equipment','Lighting Equipment','Outdoor Accessories','Safety Equipment')
,`daily_rate` decimal(10,2)
,`total_stock` int unsigned
,`company_hold_stock` int unsigned
,`damaged_stock` int unsigned
,`available_stock` bigint
,`equipment_status` varchar(11)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `vw_rental_details`
-- (See below for the actual view)
--
CREATE TABLE `vw_rental_details` (
`rental_id` bigint unsigned
,`rental_code` varchar(30)
,`customer_name` varchar(100)
,`customer_phone` varchar(20)
,`item_code` varchar(30)
,`equipment_name` varchar(150)
,`category` enum('Camping Tents','Hiking Backpacks','Sleeping Equipment','Trekking Poles','Cooking Equipment','Lighting Equipment','Outdoor Accessories','Safety Equipment')
,`pickup_date` date
,`return_due_date` date
,`rental_days` int unsigned
,`quantity` int unsigned
,`daily_rate` decimal(10,2)
,`subtotal` decimal(12,2)
,`returned_qty` int unsigned
,`damaged_qty` int unsigned
,`usable_returned_qty` bigint unsigned
,`inspection_notes` text
,`total_amount` decimal(12,2)
,`status` enum('confirmed','picked_up','returned','cancelled')
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `vw_rental_report`
-- (See below for the actual view)
--
CREATE TABLE `vw_rental_report` (
`id` bigint unsigned
,`rental_code` varchar(30)
,`customer_name` varchar(100)
,`customer_email` varchar(191)
,`customer_phone` varchar(20)
,`pickup_date` date
,`return_due_date` date
,`rental_days` int unsigned
,`total_amount` decimal(12,2)
,`status` enum('confirmed','picked_up','returned','cancelled')
,`actual_pickup_date` datetime
,`actual_return_date` datetime
,`cancelled_at` datetime
,`collected_by_name` varchar(100)
,`returned_by_name` varchar(100)
,`is_overdue` varchar(3)
,`created_at` timestamp
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `vw_stock_adjustment_report`
-- (See below for the actual view)
--
CREATE TABLE `vw_stock_adjustment_report` (
`id` bigint unsigned
,`item_code` varchar(30)
,`equipment_name` varchar(150)
,`category` enum('Camping Tents','Hiking Backpacks','Sleeping Equipment','Trekking Poles','Cooking Equipment','Lighting Equipment','Outdoor Accessories','Safety Equipment')
,`admin_name` varchar(100)
,`adjustment_type` enum('stock_in','stock_out','company_hold','company_release','damaged','repaired')
,`quantity` int unsigned
,`reason` text
,`created_at` timestamp
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `equipment_items`
--
ALTER TABLE `equipment_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `item_code` (`item_code`),
  ADD KEY `idx_equipment_name` (`name`),
  ADD KEY `idx_equipment_category` (`category`),
  ADD KEY `idx_equipment_active` (`is_active`);

--
-- Indexes for table `rentals`
--
ALTER TABLE `rentals`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `rental_code` (`rental_code`),
  ADD KEY `fk_rentals_collected_by` (`collected_by`),
  ADD KEY `fk_rentals_returned_by` (`returned_by`),
  ADD KEY `idx_rental_status` (`status`),
  ADD KEY `idx_rental_dates` (`pickup_date`,`return_due_date`),
  ADD KEY `idx_rental_user` (`user_id`);

--
-- Indexes for table `rental_items`
--
ALTER TABLE `rental_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_rental_equipment` (`rental_id`,`equipment_id`),
  ADD KEY `idx_rental_item_equipment` (`equipment_id`);

--
-- Indexes for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_stock_admin` (`admin_id`),
  ADD KEY `idx_adjustment_type` (`adjustment_type`),
  ADD KEY `idx_adjustment_date` (`created_at`),
  ADD KEY `idx_adjustment_equipment` (`equipment_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `equipment_items`
--
ALTER TABLE `equipment_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `rentals`
--
ALTER TABLE `rentals`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `rental_items`
--
ALTER TABLE `rental_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

-- --------------------------------------------------------

--
-- Structure for view `vw_dashboard_summary`
--
DROP TABLE IF EXISTS `vw_dashboard_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_dashboard_summary`  AS SELECT (select count(0) from `equipment_items` where (`equipment_items`.`is_active` = true)) AS `total_equipment_types`, (select coalesce(sum(`equipment_items`.`total_stock`),0) from `equipment_items`) AS `total_equipment_units`, (select coalesce(sum(`fn_equipment_available`(`equipment_items`.`id`,curdate(),curdate())),0) from `equipment_items` where (`equipment_items`.`is_active` = true)) AS `available_equipment_units`, (select count(0) from `rentals` where (`rentals`.`status` = 'confirmed')) AS `confirmed_bookings`, (select count(0) from `rentals` where (`rentals`.`status` = 'picked_up')) AS `active_rentals`, (select count(0) from `rentals` where (`rentals`.`status` = 'returned')) AS `completed_rentals`, (select count(0) from `rentals` where (`rentals`.`status` = 'cancelled')) AS `cancelled_rentals`, (select coalesce(sum(`equipment_items`.`company_hold_stock`),0) from `equipment_items`) AS `company_held_units`, (select coalesce(sum(`equipment_items`.`damaged_stock`),0) from `equipment_items`) AS `damaged_equipment_units` ;

-- --------------------------------------------------------

--
-- Structure for view `vw_inventory_report`
--
DROP TABLE IF EXISTS `vw_inventory_report`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_inventory_report`  AS SELECT `e`.`id` AS `id`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `e`.`daily_rate` AS `daily_rate`, `e`.`total_stock` AS `total_stock`, `e`.`company_hold_stock` AS `company_hold_stock`, `e`.`damaged_stock` AS `damaged_stock`, `fn_equipment_available`(`e`.`id`,curdate(),curdate()) AS `available_stock`, (case when (`e`.`is_active` = false) then 'Inactive' when (`fn_equipment_available`(`e`.`id`,curdate(),curdate()) = 0) then 'Unavailable' else 'Available' end) AS `equipment_status` FROM `equipment_items` AS `e` ;

-- --------------------------------------------------------

--
-- Structure for view `vw_rental_details`
--
DROP TABLE IF EXISTS `vw_rental_details`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_rental_details`  AS SELECT `r`.`id` AS `rental_id`, `r`.`rental_code` AS `rental_code`, `u`.`name` AS `customer_name`, `u`.`phone` AS `customer_phone`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `r`.`pickup_date` AS `pickup_date`, `r`.`return_due_date` AS `return_due_date`, `r`.`rental_days` AS `rental_days`, `ri`.`quantity` AS `quantity`, `ri`.`daily_rate` AS `daily_rate`, `ri`.`subtotal` AS `subtotal`, `ri`.`returned_qty` AS `returned_qty`, `ri`.`damaged_qty` AS `damaged_qty`, (`ri`.`returned_qty` - `ri`.`damaged_qty`) AS `usable_returned_qty`, `ri`.`inspection_notes` AS `inspection_notes`, `r`.`total_amount` AS `total_amount`, `r`.`status` AS `status` FROM (((`rental_items` `ri` join `rentals` `r` on((`r`.`id` = `ri`.`rental_id`))) join `users` `u` on((`u`.`id` = `r`.`user_id`))) join `equipment_items` `e` on((`e`.`id` = `ri`.`equipment_id`))) ;

-- --------------------------------------------------------

--
-- Structure for view `vw_rental_report`
--
DROP TABLE IF EXISTS `vw_rental_report`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_rental_report`  AS SELECT `r`.`id` AS `id`, `r`.`rental_code` AS `rental_code`, `u`.`name` AS `customer_name`, `u`.`email` AS `customer_email`, `u`.`phone` AS `customer_phone`, `r`.`pickup_date` AS `pickup_date`, `r`.`return_due_date` AS `return_due_date`, `r`.`rental_days` AS `rental_days`, `r`.`total_amount` AS `total_amount`, `r`.`status` AS `status`, `r`.`actual_pickup_date` AS `actual_pickup_date`, `r`.`actual_return_date` AS `actual_return_date`, `r`.`cancelled_at` AS `cancelled_at`, `collector`.`name` AS `collected_by_name`, `receiver`.`name` AS `returned_by_name`, (case when ((`r`.`status` = 'picked_up') and (`r`.`return_due_date` < curdate())) then 'Yes' else 'No' end) AS `is_overdue`, `r`.`created_at` AS `created_at` FROM (((`rentals` `r` join `users` `u` on((`u`.`id` = `r`.`user_id`))) left join `users` `collector` on((`collector`.`id` = `r`.`collected_by`))) left join `users` `receiver` on((`receiver`.`id` = `r`.`returned_by`))) ;

-- --------------------------------------------------------

--
-- Structure for view `vw_stock_adjustment_report`
--
DROP TABLE IF EXISTS `vw_stock_adjustment_report`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_stock_adjustment_report`  AS SELECT `sa`.`id` AS `id`, `e`.`item_code` AS `item_code`, `e`.`name` AS `equipment_name`, `e`.`category` AS `category`, `u`.`name` AS `admin_name`, `sa`.`adjustment_type` AS `adjustment_type`, `sa`.`quantity` AS `quantity`, `sa`.`reason` AS `reason`, `sa`.`created_at` AS `created_at` FROM ((`stock_adjustments` `sa` join `equipment_items` `e` on((`e`.`id` = `sa`.`equipment_id`))) join `users` `u` on((`u`.`id` = `sa`.`admin_id`))) ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `rentals`
--
ALTER TABLE `rentals`
  ADD CONSTRAINT `fk_rentals_collected_by` FOREIGN KEY (`collected_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rentals_returned_by` FOREIGN KEY (`returned_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rentals_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `rental_items`
--
ALTER TABLE `rental_items`
  ADD CONSTRAINT `fk_rental_items_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rental_items_rental` FOREIGN KEY (`rental_id`) REFERENCES `rentals` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  ADD CONSTRAINT `fk_stock_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_stock_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
