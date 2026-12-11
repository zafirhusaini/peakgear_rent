<?php
namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class Role implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        if (!session('uid')) {
            return redirect()->to(base_url('login'))->with('notice', 'Please sign in to continue.');
        }
        if (session('role') !== $arguments[0]) {
            return service('response')->setStatusCode(403)->setBody('Access denied.');
        }
    }
    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null) {}
}
