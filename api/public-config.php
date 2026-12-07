<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'Falta config.php']);
  exit;
}

$config = require $configFile;

echo json_encode([
  'ok' => true,
  'site_url' => rtrim($config['site_url'] ?? '', '/'),
  'mercadopago' => [
    'public_key' => $config['mercadopago']['public_key'] ?? '',
    'sandbox' => !empty($config['mercadopago']['sandbox']),
    'ready' => isset($config['mercadopago']['public_key'])
      && strpos($config['mercadopago']['public_key'], 'REEMPLAZA') === false
      && strpos($config['mercadopago']['public_key'], 'XXXXXXXX') === false
      && trim($config['mercadopago']['public_key']) !== '',
  ],
  'paypal' => [
    'client_id' => $config['paypal']['client_id'] ?? '',
    'sandbox' => !empty($config['paypal']['sandbox']),
    'ready' => isset($config['paypal']['client_id'])
      && strpos($config['paypal']['client_id'], 'REEMPLAZA') === false
      && trim($config['paypal']['client_id']) !== '',
  ],
]);
