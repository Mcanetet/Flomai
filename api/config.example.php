<?php
/**
 * Copia este archivo como config.php y completa tus credenciales.
 * Nunca subas config.php con claves reales a un repo público.
 */

return [
  // URL pública del sitio (sin slash final)
  'site_url' => 'https://www.flomai.cl',

  // Mercado Pago (recomendado para Chile)
  // Dashboard: https://www.mercadopago.cl/developers
  'mercadopago' => [
    'access_token' => 'APP_USR-XXXXXXXX', // Access Token de producción o TEST
    'public_key' => 'APP_USR-XXXXXXXX',
    'sandbox' => true, // true = pruebas
  ],

  // PayPal (opcional, útil para clientes internacionales)
  // Dashboard: https://developer.paypal.com
  'paypal' => [
    'client_id' => 'YOUR_PAYPAL_CLIENT_ID',
    'client_secret' => 'YOUR_PAYPAL_CLIENT_SECRET',
    'sandbox' => true, // true = sandbox
    // Conversión aproximada CLP -> USD para PayPal (ajusta según tu política)
    'clp_to_usd' => 0.00105,
  ],
];
