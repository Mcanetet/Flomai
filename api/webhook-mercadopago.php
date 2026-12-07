<?php
/**
 * Webhook básico de Mercado Pago.
 * En producción valida la firma y consulta el pago por API antes de marcar como pagado.
 */
header('Content-Type: application/json; charset=utf-8');

$payload = file_get_contents('php://input');
$logDir = __DIR__ . '/logs';
if (!is_dir($logDir)) {
  @mkdir($logDir, 0755, true);
}
@file_put_contents(
  $logDir . '/mercadopago-' . date('Ymd') . '.log',
  date('c') . ' ' . $payload . PHP_EOL,
  FILE_APPEND
);

echo json_encode(['ok' => true]);
