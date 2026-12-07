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
];
