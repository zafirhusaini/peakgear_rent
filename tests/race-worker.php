<?php
if(PHP_SAPI!=='cli'||!str_starts_with(getenv('PG_TEST_DATABASE')?:'','peakgear_test_'))exit(3);
mysqli_report(MYSQLI_REPORT_ERROR|MYSQLI_REPORT_STRICT);
$db=new mysqli(getenv('PG_TEST_HOST')?:'localhost',getenv('PG_TEST_USER')?:'root',getenv('PG_TEST_PASSWORD')?:'',getenv('PG_TEST_DATABASE'));
try {
    if (($argv[1]??'')==='adjust') $db->query("CALL sp_adjust_stock(2,2,'stock_out',1,'Concurrent stock audit')");
    elseif (($argv[1]??'')==='reserve') $db->query("CALL sp_create_rental(1,CURDATE(),CURDATE(),'[{\"equipment_id\":2,\"quantity\":5}]')");
    else $db->query("CALL sp_create_rental(1,CURDATE()+INTERVAL 10 DAY,CURDATE()+INTERVAL 10 DAY,'[{\"equipment_id\":1,\"quantity\":5}]')");}
catch(mysqli_sql_exception $e){exit($e->getSqlState()==='45000'?2:3);}
