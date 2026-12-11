<?php
namespace App\Models;
use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table='users';
    protected $protectedFields=true;
    protected $allowedFields=['name','email','password','phone','emergency_contact','role'];
    public function byEmail(string $email): ?array
    {
        return $this->where('email',strtolower(trim($email)))->first();
    }
}
