<?php
// Isolated integration tests. Start with the clean hosting schema in an empty disposable database.
$name=getenv('PG_TEST_DATABASE');
if(PHP_SAPI!=='cli'||!str_starts_with($name?:'','peakgear_test_'))exit(1);
putenv('database.default.database='.$name);
define('ENVIRONMENT','production');
define('FCPATH',realpath(__DIR__.'/../public').DIRECTORY_SEPARATOR);
require __DIR__.'/../app/Config/Paths.php';
$paths=new Config\Paths();
require $paths->systemDirectory.'/Boot.php';
CodeIgniter\Boot::bootConsole($paths);
config(\Config\Database::class)->default["database"]=$name;
$db=db_connect();
function check($ok,$label){if(!$ok)throw new RuntimeException($label);echo "PASS $label\n";}
function reject($fn,$label){try{$fn();}catch(DomainException $e){check(true,$label);return;}throw new RuntimeException($label);}
check($db->query('SELECT DATABASE() n')->getRow()->n===$name,'disposable schema selected');
check($db->table('users')->countAllResults()===0,'empty test database');
$s=new App\Libraries\RentalService();
foreach(['hiker','admin'] as $role)$db->table('users')->insert(['name'=>'Fixture','email'=>$role.'@'.($role==='admin'?'adminpeakgear.com':'example.test'),'password'=>password_hash(bin2hex(random_bytes(10)),PASSWORD_DEFAULT),'role'=>$role]);
$db->table('equipment_items')->insert(['item_code'=>'QA','name'=>'Fixture tent','category'=>'Camping Tents','daily_rate'=>'7.99','total_stock'=>5]);
$date=fn($n)=>date('Y-m-d',strtotime("+$n day"));
$item=fn()=>$db->table('equipment_items')->where('id',1)->get()->getRowArray();
$book=fn($qty,$a,$b)=>$s->run('book',[1,$date($a),$date($b),[['equipment_id'=>1,'quantity'=>$qty]]]);
$long=$book(1,20,23);
$stored=$db->table('rentals')->where('id',$long)->get()->getRowArray();
check((int)$stored['rental_days']===3 && $stored['total_amount']==='23.97','explicit three-day duration and total');
$a=$book(4,1,2);$b=$book(4,3,4);
check($s->available($item(),$date(1),$date(4))===1,'peak simultaneous reservation');
reject(fn()=>$book(2,2,3),'inclusive date overlap');
reject(fn()=>$s->run('book',[1,$date(0),$date(1),[['equipment_id'=>1,'quantity'=>1],['equipment_id'=>999,'quantity'=>1]]]),'invalid second line');
check($db->table('rental_items')->countAllResults()===3 && $db->table('rentals')->countAllResults()===3,'rollback header and lines');
reject(fn()=>$s->run('adjust',[1,2,'stock_out',2,'audit']),'future reservations protected');
$db->table('equipment_items')->where('id',1)->update(['daily_rate'=>'10.25']);
check($db->table('rental_items')->get()->getRow()->daily_rate==='7.99','historical price snapshot');
$s->run('cancel',[$a,1]);check($s->available($item(),$date(1),$date(2))===5,'cancel releases stock');
$id=$book(2,0,0);check($db->table('rentals')->where('id',$id)->get()->getRow()->total_amount==='20.50','exact same-day billing');
$s->run('collect',[$id,2]);reject(fn()=>$s->run('collect',[$id,2]),'duplicate collection');
reject(fn()=>$s->run('inspect',[$id,2,[1=>['damaged_qty'=>3]]]),'damage exceeds returned units');
$db->query('UPDATE rentals SET pickup_date=CURDATE()-INTERVAL 2 DAY,return_due_date=CURDATE()-INTERVAL 1 DAY WHERE id=?',[$id]);
check($s->available($item(),$date(7),$date(8))===3,'overdue stock withheld');
$s->run('inspect',[$id,2,[1=>['damaged_qty'=>1,'notes'=>'Fixture']]]);
check($s->available($item(),$date(0),$date(0))===4,'damage retained');
reject(fn()=>$s->run('inspect',[$id,2,[]]),'duplicate return');
$s->run('adjust',[1,2,'repaired',1,'Fixture']);check($s->available($item(),$date(0),$date(0))===5,'repair restores stock');
