-- Read-only. Save results privately before migration and compare afterwards.
SELECT DATABASE() AS selected_database, VERSION() AS server_version, @@sql_mode AS sql_mode;
SELECT TABLE_NAME,ENGINE,AUTO_INCREMENT FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME;
SELECT TABLE_NAME,COLUMN_NAME,EXTRA FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND EXTRA LIKE '%GENERATED%';
SELECT CONSTRAINT_NAME,TABLE_NAME,REFERENCED_TABLE_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE();
SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE();
SELECT ROUTINE_NAME FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA=DATABASE();
SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE();
SELECT (SELECT COUNT(*) FROM users) users_count,(SELECT COUNT(*) FROM equipment_items) equipment_count,
(SELECT COUNT(*) FROM rentals) rentals_count,(SELECT COUNT(*) FROM rental_items) lines_count,
(SELECT COUNT(*) FROM stock_adjustments) adjustments_count;
SELECT id AS inconsistent_total FROM rentals r WHERE total_amount<>(SELECT COALESCE(SUM(subtotal),0) FROM rental_items i WHERE i.rental_id=r.id);
