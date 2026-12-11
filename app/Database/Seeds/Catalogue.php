<?php
namespace App\Database\Seeds;
use CodeIgniter\Database\Seeder;

class Catalogue extends Seeder
{
    public function run()
    {
        $rows=json_decode(file_get_contents(__DIR__.'/catalogue.json'),true,512,JSON_THROW_ON_ERROR);
        foreach($rows as $row){
            $table=$this->db->table('equipment_items');
            if (!$table->where('item_code',$row['item_code'])->countAllResults()) $table->insert($row);
        }
    }
}
