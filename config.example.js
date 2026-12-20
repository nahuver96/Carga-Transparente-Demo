// Copiá este archivo como config.js (no lo subas con secretos). Si no existe config.js se usa este.
export default {
  USE_MOCK: true,          // false cuando existan las implementaciones HTTP en js/services/
  API_BASE: '',            // ej. 'https://api.cargatransparente.uy/v1'
  AUTH_URL: '',            // ej. URL del proveedor de login
  MOCK_LATENCY_MS: 200,    // latencia simulada del mock
  MAX_PHOTO_MB: 3,
};
