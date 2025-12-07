<?php
// ping_root.php - archivo de diagnóstico simple en la raíz (evita /backend o /api)
header('Content-Type: application/json; charset=utf-8');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin) header("Access-Control-Allow-Origin: $origin");
else header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Credentials: true');

echo json_encode([
    'ok' => true,
    'message' => 'root ping',
    'script' => basename(__FILE__),
    'host' => $_SERVER['HTTP_HOST'] ?? ''
]);
exit;
