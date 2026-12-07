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
$token = trim($config['mercadopago']['access_token'] ?? '');

if ($token === '' || strpos($token, 'REEMPLAZA') !== false || strpos($token, 'XXXXXXXX') !== false) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'Configura Access Token de Mercado Pago en api/config.php']);
  exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
  exit;
}

$orderId = $input['orderId'] ?? ('ORD-' . time());
$formData = $input['formData'] ?? $input;

$paymentPayload = [
  'transaction_amount' => (float)($formData['transaction_amount'] ?? $input['amount'] ?? 0),
  'token' => $formData['token'] ?? null,
  'description' => 'Compra Flomai ' . $orderId,
  'installments' => (int)($formData['installments'] ?? 1),
  'payment_method_id' => $formData['payment_method_id'] ?? null,
  'issuer_id' => $formData['issuer_id'] ?? null,
  'payer' => $formData['payer'] ?? [
    'email' => $input['buyer']['email'] ?? 'cliente@flomai.cl',
  ],
  'external_reference' => $orderId,
  'statement_descriptor' => 'FLOMAI',
];

if (!empty($formData['payment_method_id']) && in_array($formData['payment_method_id'], ['pix', 'bolbradesco', 'pec'], true)) {
  // métodos no tarjeta: reenvía payload útil
  $paymentPayload = array_merge($paymentPayload, $formData);
  $paymentPayload['external_reference'] = $orderId;
  $paymentPayload['description'] = 'Compra Flomai ' . $orderId;
}

$ch = curl_init('https://api.mercadopago.com/v1/payments');
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $token,
    'X-Idempotency-Key: ' . $orderId . '-' . uniqid(),
  ],
  CURLOPT_POSTFIELDS => json_encode($paymentPayload),
  CURLOPT_TIMEOUT => 30,
]);

$response = curl_exec($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'Error de conexión: ' . $curlError]);
  exit;
}

$data = json_decode($response, true);
$status = $data['status'] ?? null;

if ($httpCode >= 400 || !$status) {
  http_response_code(502);
  echo json_encode([
    'ok' => false,
    'error' => $data['message'] ?? 'No se pudo procesar el pago',
    'details' => $data,
  ]);
  exit;
}

echo json_encode([
  'ok' => true,
  'status' => $status,
  'status_detail' => $data['status_detail'] ?? null,
  'paymentId' => $data['id'] ?? null,
  'orderId' => $orderId,
]);
