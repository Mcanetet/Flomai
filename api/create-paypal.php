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
  echo json_encode(['ok' => false, 'error' => 'Falta api/config.php']);
  exit;
}

$config = require $configFile;
$clientId = trim($config['paypal']['client_id'] ?? '');
$secret = trim($config['paypal']['client_secret'] ?? '');
$sandbox = !empty($config['paypal']['sandbox']);
$rate = (float)($config['paypal']['clp_to_usd'] ?? 0.00105);
$siteUrl = rtrim($config['site_url'] ?? 'https://www.flomai.cl', '/');
$base = $sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

if ($clientId === '' || strpos($clientId, 'REEMPLAZA') !== false || $secret === '' || strpos($secret, 'REEMPLAZA') !== false) {
  http_response_code(400);
  echo json_encode([
    'ok' => false,
    'error' => 'Configura Client ID y Secret de PayPal en api/config.php',
    'docs' => 'https://developer.paypal.com/dashboard/',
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
$items = $input['items'] ?? [];
if (!is_array($items) || count($items) === 0) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'El carrito está vacío']);
  exit;
}

$totalClp = 0;
foreach ($items as $item) {
  $totalClp += max(1, (int)round((float)($item['price'] ?? 0))) * max(1, (int)($item['qty'] ?? 1));
}
$totalUsd = max(1, round($totalClp * $rate, 2));

// 1) Access token
$ch = curl_init($base . '/v1/oauth2/token');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_USERPWD => $clientId . ':' . $secret,
  CURLOPT_POSTFIELDS => 'grant_type=client_credentials',
  CURLOPT_HTTPHEADER => ['Accept: application/json', 'Accept-Language: en_US'],
  CURLOPT_TIMEOUT => 30,
]);
$tokenRes = curl_exec($ch);
$tokenCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$tokenData = json_decode($tokenRes ?: '{}', true);
$accessToken = $tokenData['access_token'] ?? null;

if ($tokenCode >= 400 || !$accessToken) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'No se pudo autenticar con PayPal', 'details' => $tokenData]);
  exit;
}

// 2) Create order
$payload = [
  'intent' => 'CAPTURE',
  'purchase_units' => [[
    'reference_id' => $orderId,
    'description' => 'Compra Flomai ' . $orderId,
    'custom_id' => $orderId,
    'amount' => [
      'currency_code' => 'USD',
      'value' => number_format($totalUsd, 2, '.', ''),
    ],
  ]],
  'application_context' => [
    'brand_name' => 'Flomai',
    'landing_page' => 'NO_PREFERENCE',
    'user_action' => 'PAY_NOW',
    'return_url' => $siteUrl . '/marketplace/pago-exito.html?provider=paypal&order=' . urlencode($orderId),
    'cancel_url' => $siteUrl . '/marketplace/pago-error.html?provider=paypal&order=' . urlencode($orderId),
  ],
];

$ch = curl_init($base . '/v2/checkout/orders');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $accessToken,
  ],
  CURLOPT_POSTFIELDS => json_encode($payload),
  CURLOPT_TIMEOUT => 30,
]);
$orderRes = curl_exec($ch);
$orderCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$orderData = json_decode($orderRes ?: '{}', true);

if ($orderCode >= 400 || empty($orderData['id'])) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'No se pudo crear la orden PayPal', 'details' => $orderData]);
  exit;
}

$approve = null;
foreach (($orderData['links'] ?? []) as $link) {
  if (($link['rel'] ?? '') === 'approve') {
    $approve = $link['href'];
    break;
  }
}

echo json_encode([
  'ok' => true,
  'provider' => 'paypal',
  'paypalOrderId' => $orderData['id'],
  'checkoutUrl' => $approve,
  'orderId' => $orderId,
  'amountUsd' => $totalUsd,
  'amountClp' => $totalClp,
]);
