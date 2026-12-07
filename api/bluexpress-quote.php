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
$bx = $config['bluexpress'] ?? [];
$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
  exit;
}

$comuna = trim((string)($input['comuna'] ?? ''));
$region = trim((string)($input['region'] ?? ''));
$cartTotal = (int)round((float)($input['cartTotal'] ?? 0));
$weightKg = max(0.3, (float)($input['weightKg'] ?? 1));
$freeFrom = (int)($bx['free_from'] ?? 50000);

$fallback = fallback_options($comuna, $region, $cartTotal, $freeFrom, $bx);

$apiKey = trim((string)($bx['api_key'] ?? ''));
$hasKey = $apiKey !== '' && strpos($apiKey, 'REEMPLAZA') === false;

if (!$hasKey) {
  echo json_encode([
    'ok' => true,
    'source' => 'fallback',
    'message' => 'Cotización estimada Flomai. Conecta tu API Key Blue Express para tarifas en vivo.',
    'options' => $fallback,
  ]);
  exit;
}

$live = quote_bluexpress_live($bx, $input, $weightKg, $cartTotal);
if ($live['ok']) {
  // merge free shipping threshold if configured
  if ($cartTotal >= $freeFrom) {
    array_unshift($live['options'], [
      'id' => 'bx-free',
      'carrier' => 'Blue Express',
      'service' => 'Envío gratis',
      'code' => 'FREE',
      'price' => 0,
      'eta' => 'Según cobertura',
      'description' => 'Por compra sobre $' . number_format($freeFrom, 0, ',', '.'),
    ]);
  }
  echo json_encode($live);
  exit;
}

echo json_encode([
  'ok' => true,
  'source' => 'fallback',
  'message' => 'Blue Express no respondió. Mostramos tarifas estimadas.',
  'options' => $fallback,
  'api_error' => $live['error'] ?? null,
]);

function fallback_options($comuna, $region, $cartTotal, $freeFrom, $bx) {
  $text = mb_strtolower($comuna . ' ' . $region, 'UTF-8');
  $isQuinta = preg_match('/valpara|viña|vina|quillota|san antonio|quilpué|quilpue|villa alemana|concón|concon|limache|quinta/u', $text);
  $isRm = preg_match('/santiago|providencia|maipú|maipu|las condes|ñuñoa|nunoa|rm|metropolitana/u', $text);

  $express = (int)($bx['fallback_express'] ?? ($isQuinta ? 2990 : ($isRm ? 3990 : 4990)));
  $priority = (int)($bx['fallback_priority'] ?? ($isQuinta ? 4490 : ($isRm ? 5490 : 6990)));
  $pickup = (int)($bx['fallback_pickup'] ?? 1990);

  $options = [
    [
      'id' => 'bx-express',
      'carrier' => 'Blue Express',
      'service' => 'Despacho a domicilio',
      'code' => 'EX',
      'price' => $express,
      'eta' => $isQuinta ? '1-2 días hábiles' : ($isRm ? '1-3 días hábiles' : '2-5 días hábiles'),
      'description' => 'Entrega en tu dirección con Blue Express',
    ],
    [
      'id' => 'bx-priority',
      'carrier' => 'Blue Express',
      'service' => 'Prioritario',
      'code' => 'PY',
      'price' => $priority,
      'eta' => $isQuinta ? '24-48 hrs' : '1-2 días hábiles',
      'description' => 'Entrega más rápida',
    ],
    [
      'id' => 'bx-pickup',
      'carrier' => 'Blue Express',
      'service' => 'Retiro en punto Blue',
      'code' => 'PUDO',
      'price' => $pickup,
      'eta' => 'Cuando esté disponible en sucursal',
      'description' => 'Retiras en un punto Blue Express cercano',
    ],
  ];

  if ($cartTotal >= $freeFrom) {
    array_unshift($options, [
      'id' => 'bx-free',
      'carrier' => 'Blue Express',
      'service' => 'Envío gratis',
      'code' => 'FREE',
      'price' => 0,
      'eta' => 'Según cobertura',
      'description' => 'Por compra sobre $' . number_format($freeFrom, 0, ',', '.'),
    ]);
  }

  return $options;
}

function quote_bluexpress_live(array $bx, array $input, $weightKg, $cartTotal) {
  $apiKey = trim((string)$bx['api_key']);
  $base = rtrim((string)($bx['api_base'] ?? 'https://public.api.blue.cl'), '/');
  $path = (string)($bx['pricing_path'] ?? '/pricing/v2');
  $endpoint = $base . $path;

  $origin = $bx['origin'] ?? [];
  $comuna = trim((string)($input['comuna'] ?? ''));
  $region = trim((string)($input['region'] ?? 'Valparaíso'));
  $address = trim((string)($input['direccion'] ?? ''));

  $from = [
    'country' => 'CL',
    'state' => (string)($origin['state'] ?? 'Valparaíso'),
    'district' => (string)($origin['district'] ?? 'Valparaíso'),
    'city' => (string)($origin['city'] ?? 'Valparaíso'),
    'address' => (string)($origin['address'] ?? 'Quinta Región'),
  ];

  $to = [
    'country' => 'CL',
    'state' => $region !== '' ? $region : 'Valparaíso',
    'district' => $comuna !== '' ? $comuna : 'Valparaíso',
    'city' => $comuna !== '' ? $comuna : 'Valparaíso',
    'address' => $address !== '' ? $address : $comuna,
  ];

  $bultos = [[
    'largo' => (int)($bx['default_length_cm'] ?? 30),
    'ancho' => (int)($bx['default_width_cm'] ?? 20),
    'alto' => (int)($bx['default_height_cm'] ?? 20),
    'pesoFisico' => round($weightKg, 2),
    'cantidad' => 1,
  ]];

  $payload = [
    'from' => $from,
    'to' => $to,
    'domain' => (string)($bx['domain'] ?? 'flomai.cl'),
    'datosProducto' => [
      'producto' => 'P',
      'familiaProducto' => 'PUDO',
      'bultos' => $bultos,
    ],
    'destination' => '0',
    'price' => max(1, $cartTotal),
  ];

  $ch = curl_init($endpoint);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
      'Content-Type: application/json',
      'x-api-key: ' . $apiKey,
      'Accept: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_TIMEOUT => 12,
  ]);
  $raw = curl_exec($ch);
  $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
  $err = curl_error($ch);
  curl_close($ch);

  if ($raw === false || $code >= 400) {
    return ['ok' => false, 'error' => $err ?: ('HTTP ' . $code . ' ' . substr((string)$raw, 0, 180))];
  }

  $data = json_decode($raw, true);
  $rates = [];
  if (isset($data['rates']) && is_array($data['rates'])) $rates = $data['rates'];
  elseif (isset($data['data']['rates']) && is_array($data['data']['rates'])) $rates = $data['data']['rates'];

  if (!$rates) {
    return ['ok' => false, 'error' => 'Respuesta sin tarifas'];
  }

  $wanted = [
    'EX' => 'Despacho a domicilio',
    'PY' => 'Prioritario',
    'MD' => 'Same Day',
  ];
  $options = [];
  foreach ($rates as $rate) {
    $serviceCode = (string)($rate['service_code'] ?? '');
    $price = isset($rate['total_price']) ? (int)(float)$rate['total_price'] : null;
    if ($price === null) continue;

    if (isset($wanted[$serviceCode])) {
      $options[] = [
        'id' => 'bx-' . strtolower($serviceCode),
        'carrier' => 'Blue Express',
        'service' => $wanted[$serviceCode],
        'code' => $serviceCode,
        'price' => $price,
        'eta' => (string)($rate['promiseDay'] ?? $rate['description'] ?? 'Según cobertura'),
        'description' => (string)($rate['service_name'] ?? $wanted[$serviceCode]),
      ];
    } elseif (strpos($serviceCode, 'EX-') === 0) {
      $options[] = [
        'id' => 'bx-pudo-' . substr($serviceCode, 3),
        'carrier' => 'Blue Express',
        'service' => 'Punto Blue',
        'code' => $serviceCode,
        'price' => $price,
        'eta' => (string)($rate['promiseDay'] ?? 'Retiro en punto'),
        'description' => trim(($rate['service_name'] ?? 'Punto Blue') . ' · ' . ($rate['pickupAddress'] ?? '')),
      ];
    }
  }

  if (!$options) {
    return ['ok' => false, 'error' => 'Sin servicios disponibles para esa comuna'];
  }

  // dedupe by code keeping cheapest
  $byCode = [];
  foreach ($options as $opt) {
    $k = $opt['code'];
    if (!isset($byCode[$k]) || $opt['price'] < $byCode[$k]['price']) $byCode[$k] = $opt;
  }

  return [
    'ok' => true,
    'source' => 'bluexpress',
    'options' => array_values($byCode),
  ];
}
