<?php
namespace App\Commands;
use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

class Admin extends BaseCommand
{
    protected $group='PeakGear';
    protected $name='peakgear:admin';
    protected $description='Create a management account with a randomly generated password.';
    public function run(array $params){
        $email=strtolower(trim(CLI::prompt('Management email')));
        if (!filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>191 || !str_ends_with($email,'@adminpeakgear.com')) {CLI::error('Enter a management email.');return EXIT_ERROR;}
        $table=db_connect()->table('users');
        if ($table->where('email',$email)->countAllResults()){CLI::error('Account already exists.');return EXIT_ERROR;}
        // Generate a one-time initial secret locally. It is never included in source or logs.
        $password=bin2hex(random_bytes(16));
        if(strlen($password)<12 || strlen($password)>72){CLI::error('Invalid password length.');return EXIT_ERROR;}
        $table->insert(['name'=>'PeakGear Management','email'=>$email,'password'=>password_hash($password,PASSWORD_DEFAULT),'role'=>'admin']);
        CLI::write('Management account created. Store this generated password securely: '.$password);
    }
}
