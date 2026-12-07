<?php
/**
 * Configuración local/demo.
 * Reemplaza los tokens por los de tu cuenta antes de cobrar en producción.
 */

return [
  'site_url' => 'https://www.flomai.cl',

  'mercadopago' => [
    'access_token' => 'TEST-REEMPLAZA-CON-TU-ACCESS-TOKEN',
    'public_key' => 'TEST-REEMPLAZA-CON-TU-PUBLIC-KEY',
    'sandbox' => true,
  ],

  'paypal' => [
    'client_id' => 'REEMPLAZA-CON-TU-PAYPAL-CLIENT-ID',
    'client_secret' => 'REEMPLAZA-CON-TU-PAYPAL-SECRET',
    'sandbox' => true,
    'clp_to_usd' => 0.00105,
  ],

  // Blue Express — solicita API Key en https://developers.blue.cl/
  'bluexpress' => [
    'api_key' => 'REEMPLAZA-CON-TU-BLUE-EXPRESS-API-KEY',
    'api_base' => 'https://public.api.blue.cl',
    'pricing_path' => '/pricing/v2',
    'domain' => 'flomai.cl',
    'free_from' => 50000,
    'fallback_express' => 3990,
    'fallback_priority' => 5490,
    'fallback_pickup' => 1990,
    'default_length_cm' => 30,
    'default_width_cm' => 20,
    'default_height_cm' => 20,
    'origin' => [
      'state' => 'Valparaíso',
      'district' => 'Valparaíso',
      'city' => 'Valparaíso',
      'address' => 'Quinta Región, Chile',
    ],
  ],
];
