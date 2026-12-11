<?php
namespace App\Controllers;
use CodeIgniter\Exceptions\PageNotFoundException;
use Dompdf\Dompdf;

abstract class Site extends BaseController
{
    protected function page($title, $template, $data = [])
    {
        $html = view('gear/layout', ['title'=>$title,'template'=>$template,'data'=>$data]);
        $prefix = rtrim(parse_url(base_url(), PHP_URL_PATH) ?: '', '/');
        return preg_replace('~(href|src|action)="/(?!/)~', '$1="'.$prefix.'/', $html);
    }
    protected function record($table, $id)
    {
        return db_connect()->table($table)->where('id',$id)->get()->getRowArray() ?? throw PageNotFoundException::forPageNotFound();
    }
    protected function done($url, $message)
    {
        return redirect()->to(base_url(ltrim($url, '/')))->with('notice',$message);
    }
    protected function invalid($url)
    {
        return $this->done($url,implode(' ', $this->validator->getErrors()));
    }
    protected function procedure($name, array $args, $url, $message)
    {
        $db = db_connect();
        $db->initialize();
        $connection = $db->connID;
        $stmt = $connection->prepare('CALL '.$name.'('.implode(',', array_fill(0,count($args),'?')).')');
        try {
            $stmt->execute($args);
            $row = null;
            do {
                $result = $stmt->get_result();
                if ($result) {
                    $row ??= $result->fetch_assoc();
                    $result->free();
                }
            } while ($stmt->more_results() && $stmt->next_result());
            if ($name === 'sp_create_rental') {
                session()->remove('cart');
                $url = '/bookings/'.$row['id'];
            }
        } catch (\mysqli_sql_exception $error) {
            $message = $error->getSqlState() === '45000' ? $error->getMessage() : 'The change could not be saved. Review the details and try again.';
            if ($error->getSqlState() !== '45000') log_message('error','Database operation {name} failed: {code}', ['name'=>$name,'code'=>$error->getCode()]);
        } finally {
            $stmt->close();
        }
        return $this->done($url,$message);
    }
    protected function pdf($title,$columns,$rows,$summary)
    {
        $pdf = new Dompdf();
        $pdf->loadHtml(view('gear/pdf', compact('title','columns','rows','summary')));
        $pdf->setPaper('A4',count($columns)>6?'landscape':'portrait');
        $pdf->render();
        $pdf->getCanvas()->page_text(36, 22,'PeakGear Rent   |   {PAGE_NUM} / {PAGE_COUNT}', null,9);
        return $this->response->download(preg_replace('/[^A-Za-z0-9-]/','-', $title).'.pdf',$pdf->output());
    }
}
