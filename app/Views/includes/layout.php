<?php
$requestPath = trim(service('uri')->getPath(), '/');
$basePath = trim(parse_url(base_url(), PHP_URL_PATH) ?: '', '/');
if ($basePath !== '' && str_starts_with($requestPath, $basePath.'/')) $requestPath = substr($requestPath, strlen($basePath)+1);
$admin = session('role') === 'admin' && ($requestPath === 'management' || str_starts_with($requestPath, 'management/'));
$auth=in_array($template,['login','register']);
$brand='<span class="brand-mark">⌃</span> PeakGear <span style="color:#6a9078">Rent</span>';
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/assets/logo/peakgear.svg"><title><?=esc($title)?> | PeakGear Rent</title>
<?php foreach(['vendor/bootstrap.min.css','vendor/bootstrap-icons.min.css','css/style.css',...($admin?['css/management.css']:[]),'css/localhost.css'] as $css): ?><link rel="stylesheet" href="<?=base_url('assets/'.$css)?>"><?php endforeach ?>
<script defer src="<?=base_url('assets/vendor/bootstrap.bundle.min.js')?>"></script><script defer src="<?=base_url('assets/js/site.js')?>"></script></head>
<body data-page="<?=esc(basename($template))?>">
<?php if($admin): ?><div class="layout"><aside class="side" id="side"><a class="logo" href="/management"><i class="bi bi-triangle-half"></i><span class="logo-text">PeakGear Rent</span></a><nav aria-label="Management">
<?php foreach([['','Dashboard','OVERVIEW','grid-1x2'],['/equipment','Equipment','INVENTORY MANAGEMENT','box-seam'],['/rentals','Rentals','RENTAL OPERATIONS','calendar-check'],['/reports','Reports','REPORTING','file-earmark-bar-graph']] as [$path,$name,$group,$icon]): ?>
<small><?=$group?></small><a class="navitem <?=($path?str_contains(service('uri')->getPath(),$path):$template==='management/dashboard')?'active':''?>" aria-label="<?=$name?>" href="/management<?=$path?>"><i class="bi bi-<?=$icon?>"></i><span class="label"><?=$name?></span></a><?php endforeach ?></nav></aside><div class="workspace"><header class="topbar"><div class="d-flex align-items-center gap-3"><button id="toggle" class="toggle" aria-label="Toggle management navigation" aria-controls="side" aria-expanded="true"><i class="bi bi-list"></i></button><span class="crumb">Management › <?=esc($title)?></span></div><?=view('includes/accountmenu')?></header>
<?php elseif($auth): ?><header class="login-header"><div class="container"><a class="brand" href="/"><?=$brand?></a></div></header>
<?php else: ?><header class="navbar navbar-expand-lg sticky-top border-bottom"><div class="container"><a class="brand" href="/"><?=$brand?></a><button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#public-nav" aria-controls="public-nav" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button><nav class="collapse navbar-collapse" id="public-nav" aria-label="Website"><div class="navbar-nav mx-auto gap-lg-3"><a class="nav-link" href="/">Home</a><a class="nav-link" href="/equipment">Equipment</a><?php if(session('role')==='hiker'): ?><a class="nav-link" href="/bookings">My Bookings</a><?php endif ?></div><div class="d-flex align-items-center gap-2 py-2"><?php if(session('role')==='hiker'): ?><a class="cart-link" href="/cart"><i class="bi bi-bag"></i> Cart (<?=array_sum(session('cart')??[])?>)</a><?php endif; if(session('uid')): ?><?=view('includes/accountmenu')?><?php else: ?><a class="btn btn-outline-green" href="/login">Log in</a><a class="btn btn-green" href="/register">Register</a><?php endif ?></div></nav></div></header><?php endif ?>
<?php if($msg=session()->getFlashdata('notice')): ?><div class="alert alert-info mx-auto my-2 container" role="status"><?=esc($msg)?></div><?php endif ?>
<?=view($template,$data+['title'=>$title])?>
<?php if ($admin): ?></div></div><?php elseif(!$auth): ?><footer class="py-4 border-top"><div class="container"><a class="brand" href="/"><?=$brand?></a></div></footer><?php endif ?>
</body></html>
