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

$config = require __DIR__ . '/config.php';
$clientId = trim($config['paypal']['client_id'] ?? '');
$secret = trim($config['paypal']['client_secret'] ?? '');
$sandbox = !empty($config['paypal']['sandbox']);
$base = $sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

$input = json_decode(file_get_contents('php://input'), true);
$paypalOrderId = $input['paypalOrderId'] ?? '';

if ($paypalOrderId === '') {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'Falta paypalOrderId']);
  exit;
}

$ch = curl_init($base . '/v1/oauth2/token');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_USERPWD => $clientId . ':' . $secret,
  CURLOPT_POSTFIELDS => 'grant_type=client_credentials',
  CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);
$tokenRes = curl_exec($ch);
curl_close($ch);
$accessToken = json_decode($tokenRes ?: '{}', true)['access_token'] ?? null;

if (!$accessToken) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'No se pudo autenticar con PayPal']);
  exit;
}

$ch = curl_init($base . '/v2/checkout/orders/' . rawurlencode($paypalOrderId) . '/capture');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $accessToken,
  ],
  CURLOPT_POSTFIELDS => '{}',
]);
$captureRes = curl_exec($ch);
$captureCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$data = json_decode($captureRes ?: '{}', true);

if ($captureCode >= 400) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'No se pudo capturar el pago PayPal', 'details' => $data]);
  exit;
}

echo json_encode([
  'ok' => true,
  'status' => $data['status'] ?? 'COMPLETED',
  'paypalOrderId' => $paypalOrderId,
  'details' => $data,
]);
