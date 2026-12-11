<?php
// Run against a fresh, disposable schema containing only the imported export.
if (PHP_SAPI !== 'cli') exit(1);
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
function connection(): mysqli {
    $name=getenv('PG_TEST_DATABASE') ?: '';
    if (!str_starts_with($name,'peakgear_test_')) throw new RuntimeException('Specify a disposable peakgear_test_* schema.');
    return new mysqli(getenv('PG_TEST_HOST') ?: 'localhost',getenv('PG_TEST_USER') ?: 'root',getenv('PG_TEST_PASSWORD') ?: '',$name);
}
$db=connection();
function scalar($sql){global $db;return $db->query($sql)->fetch_row()[0];}
function check($condition,$message){if (!$condition) throw new RuntimeException($message);echo "PASS $message\n";}
function routine($sql,$params=[]){
    global $db;$s=$db->prepare($sql);try {
        $s->execute($params);$row=null;
        do {if ($r=$s->get_result()){$row??=$r->fetch_assoc();$r->free();}} while($s->more_results() && $s->next_result());
        return $row;
    } finally {$s->close();}
}
function rejected($fn,$label){try{$fn();}catch(mysqli_sql_exception $e){check($e->getSqlState()==='45000',$label);return;}throw new RuntimeException("Expected rejection: $label");}
check((int)scalar('SELECT count(*) FROM users')===0,'fresh disposable schema');
foreach (['TABLES'=>"TABLE_TYPE='BASE TABLE' AND TABLE_SCHEMA=DATABASE()", 'TRIGGERS'=>'TRIGGER_SCHEMA=DATABASE()', 'REFERENTIAL_CONSTRAINTS'=>'CONSTRAINT_SCHEMA=DATABASE()', 'VIEWS'=>'TABLE_SCHEMA=DATABASE()', 'ROUTINES'=>'ROUTINE_SCHEMA=DATABASE()'] as $t=>$where){
    $expected=['TABLES'=>5,'TRIGGERS'=>11,'REFERENTIAL_CONSTRAINTS'=>7,'VIEWS'=>5,'ROUTINES'=>6];
    check((int)scalar("SELECT count(*) FROM information_schema.$t WHERE $where")===$expected[$t],"$t object count");
}
$db->query("INSERT INTO users(name,email,password,role) VALUES ('Test Hiker','qa@example.test','disabled','hiker'),('Test Admin','qa@adminpeakgear.com','disabled','admin')");
$db->query("INSERT INTO equipment_items(item_code,name,category,daily_rate,total_stock) VALUES ('QA','QA Tent','Camping Tents',20,5)");
function book($qty,$from=0,$to=0){return routine("CALL sp_create_rental(1,DATE_ADD(CURDATE(), INTERVAL ? DAY),DATE_ADD(CURDATE(), INTERVAL ? DAY),?)",[$from,$to,json_encode([['equipment_id'=>1,'quantity'=>$qty]])]);}
function avail($a,$b){return (int)scalar("SELECT fn_equipment_available(1,CURDATE()+INTERVAL $a DAY,CURDATE()+INTERVAL $b DAY)");}
$a=book(4,1,2);$b=book(4,3,4);
check(avail(1,4)===1,'peak demand across disjoint reservations');
rejected(fn()=>book(2,2,3),'inclusive boundary rejection');
$before=scalar('SELECT count(*) FROM rentals');
rejected(fn()=>routine('CALL sp_create_rental(1,CURDATE(),CURDATE(),?)',[json_encode([['equipment_id'=>1,'quantity'=>1],['equipment_id'=>999,'quantity'=>1]])]),'invalid second item');
check($before===scalar('SELECT count(*) FROM rentals'),'failed multi-item booking rolled back');
$db->query("UPDATE equipment_items SET daily_rate=25 WHERE id=1");
check((float)scalar('SELECT daily_rate FROM rental_items LIMIT 1')===20.0,'historical rate preserved');
rejected(fn()=>routine("CALL sp_adjust_stock(1,2,'company_hold',2,'QA')"),'stock reduction protects reservations');
routine('CALL sp_cancel_rental(?,1)',[$a['id']]);check(avail(1,2)===5,'cancellation releases units');
$c=book(2);check((float)$c['total_amount']===50.0,'same-day billing');
routine('CALL sp_collect_rental(?,2)',[$c['id']]);check(avail(0,0)===3,'picked-up stock counted once');
rejected(fn()=>routine('CALL sp_collect_rental(?,2)',[$c['id']]),'duplicate collection');
rejected(fn()=>routine('CALL sp_cancel_rental(?,1)',[$c['id']]),'cancellation after collection blocked');
rejected(fn()=>routine('CALL sp_return_rental(?,2,?)',[$c['id'],'{"1":{"damaged_qty":3}}']),'excess damage');
$db->query('SET timestamp=UNIX_TIMESTAMP(NOW()+INTERVAL 1 DAY)');
check(avail(1,1)===3,'overdue physical stock blocks future booking');
$db->query('SET timestamp=DEFAULT');
routine('CALL sp_return_rental(?,2,?)',[$c['id'],'{"1":{"damaged_qty":1,"notes":"Torn fabric"}}']);
check(avail(0,0)===4,'usable return restored and damage withheld');
rejected(fn()=>routine('CALL sp_return_rental(?,2,?)',[$c['id'],'{}']),'duplicate return blocked');
routine("CALL sp_adjust_stock(1,2,'repaired',1,'Repaired seam')");
check(avail(0,0)===5,'repair releases stock');
// Two independent connections compete for all five units on the same future day.
$worker=__DIR__.'/race-worker.php';
$jobs=[];
foreach ([1,2] as $i) {
    $pipes=[];
    $jobs[]=proc_open([PHP_BINARY,$worker],[0=>['file','php://stdin','r'],1=>['file','php://stdout','w'],2=>['file','php://stderr','w']],$pipes);
}
$outcomes=array_map('proc_close',$jobs);sort($outcomes);
check($outcomes===[0,2],'competing bookings allow exactly one winner');
$db->query("INSERT INTO equipment_items(item_code,name,category,daily_rate,total_stock) VALUES ('QA-RACE','Race Tent','Camping Tents',20,5)");
$jobs=[];
foreach (['reserve','adjust'] as $operation) {
    $jobs[]=proc_open([PHP_BINARY,$worker,$operation],[0=>['file','php://stdin','r'],1=>['file','php://stdout','w'],2=>['file','php://stderr','w']],$pipes);
}
// Earlier reservations use item 1. This race uses a dedicated equipment record.
$outcomes=array_map('proc_close',$jobs);sort($outcomes);
check($outcomes===[0,2],'booking and stock reduction serialize');
