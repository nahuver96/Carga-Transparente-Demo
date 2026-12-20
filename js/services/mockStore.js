// Almacén en memoria + latencia simulada. Es lo único que se descarta al conectar la API.
import { config } from '../config-loader.js';
import { fixtures } from './fixtures.js';
export class ServiceError extends Error { constructor(code, message) { super(message); this.code = code; } }
let data = structuredClone(fixtures);
export const db = () => data;
export const resetDemo = () => { data = structuredClone(fixtures); };
export const delay = (v, ms = config.MOCK_LATENCY_MS) => new Promise(r => setTimeout(() => r(structuredClone(v)), ms));
export const uid = p => `${p}_${Math.random().toString(36).slice(2, 8)}`;
