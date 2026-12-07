<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
  exit;
}

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'Falta api/config.php. Copia api/config.example.php']);
  exit;
}

$config = require $configFile;
$token = trim($config['mercadopago']['access_token'] ?? '');
$siteUrl = rtrim($config['site_url'] ?? 'https://www.flomai.cl', '/');

if ($token === '' || strpos($token, 'REEMPLAZA') !== false || strpos($token, 'XXXXXXXX') !== false) {
  http_response_code(400);
  echo json_encode([
    'ok' => false,
    'error' => 'Configura tu Access Token de Mercado Pago en api/config.php',
    'docs' => 'https://www.mercadopago.cl/developers/panel/app',
  ]);
  exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
  exit;
}

$orderId = $input['orderId'] ?? ('ORD-' . time());
$buyer = $input['buyer'] ?? [];
$items = $input['items'] ?? [];

if (!is_array($items) || count($items) === 0) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'El carrito está vacío']);
  exit;
}

$mpItems = [];
foreach ($items as $item) {
  $title = trim((string)($item['title'] ?? 'Producto Flomai'));
  $qty = max(1, (int)($item['qty'] ?? 1));
  $price = max(1, (int)round((float)($item['price'] ?? 0)));
  $mpItems[] = [
    'id' => (string)($item['id'] ?? uniqid('item_')),
    'title' => mb_substr($title, 0, 120),
    'quantity' => $qty,
    'currency_id' => 'CLP',
    'unit_price' => $price,
  ];
}

$preference = [
  'items' => $mpItems,
  'payer' => [
    'name' => $buyer['nombre'] ?? 'Cliente Flomai',
    'email' => $buyer['email'] ?? 'cliente@flomai.cl',
    'phone' => [
      'number' => preg_replace('/\D+/', '', (string)($buyer['telefono'] ?? '')),
    ],
  ],
  'external_reference' => $orderId,
  'statement_descriptor' => 'FLOMAI',
  'back_urls' => [
    'success' => $siteUrl . '/marketplace/pago-exito.html?provider=mercadopago&order=' . urlencode($orderId),
    'pending' => $siteUrl . '/marketplace/pago-pendiente.html?provider=mercadopago&order=' . urlencode($orderId),
    'failure' => $siteUrl . '/marketplace/pago-error.html?provider=mercadopago&order=' . urlencode($orderId),
  ],
  'auto_return' => 'approved',
  'notification_url' => $siteUrl . '/api/webhook-mercadopago.php',
];

$ch = curl_init('https://api.mercadopago.com/checkout/preferences');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $token,
  ],
  CURLOPT_POSTFIELDS => json_encode($preference),
  CURLOPT_TIMEOUT => 30,
]);

$response = curl_exec($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'Error de conexión con Mercado Pago: ' . $curlError]);
  exit;
}

$data = json_decode($response, true);
if ($httpCode >= 400 || empty($data['id'])) {
  http_response_code(502);
  echo json_encode([
    'ok' => false,
    'error' => $data['message'] ?? 'No se pudo crear la preferencia de Mercado Pago',
    'details' => $data,
  ]);
  exit;
}

$sandbox = !empty($config['mercadopago']['sandbox']);
$initPoint = $sandbox
  ? ($data['sandbox_init_point'] ?? $data['init_point'] ?? null)
  : ($data['init_point'] ?? $data['sandbox_init_point'] ?? null);

echo json_encode([
  'ok' => true,
  'provider' => 'mercadopago',
  'preferenceId' => $data['id'],
  'checkoutUrl' => $initPoint,
  'orderId' => $orderId,
]);
