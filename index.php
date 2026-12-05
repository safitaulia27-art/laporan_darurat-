<?php

require_once __DIR__ . '/backend/bootstrap.php';
require_once __DIR__ . '/backend/actions.php';

if (current_user() && !in_array($_GET['action'] ?? '', ['login', 'logout'], true)) {
    $accountQuery = $koneksi->prepare("SELECT status_akun FROM users WHERE id_user = ?");
    $accountQuery->bind_param('i', current_user()['id']);
    $accountQuery->execute();
    $account = $accountQuery->get_result()->fetch_assoc();
    if (!$account || $account['status_akun'] !== 'aktif') {
        unset($_SESSION['user']);
        flash('error', 'Akun Anda tidak aktif. Hubungi admin marketplace.');
        redirect('index.php?page=login');
    }
}

handle_action($koneksi);

$pages = [
    'home' => 'home.php',
    'compare' => 'compare.php',
    'login' => 'login.php',
    'register' => 'register.php',
    'product' => 'product.php',
    'buyer' => 'buyer.php',
    'seller' => 'seller.php',
    'admin' => 'admin.php',
];
$page = $_GET['page'] ?? 'home';
if (!is_string($page) || !isset($pages[$page])) {
    http_response_code(404);
    $page = 'home';
}

if (in_array($page, ['buyer', 'seller', 'admin'], true)) {
    require_role($page === 'buyer' ? 'pembeli' : ($page === 'seller' ? 'seller' : 'admin'));
}
if (in_array($page, ['login', 'register'], true) && current_user()) {
    redirect(role_home(current_user()['role']));
}

$pageFile = __DIR__ . '/frontend/pages/' . $pages[$page];
require __DIR__ . '/frontend/layout.php';
