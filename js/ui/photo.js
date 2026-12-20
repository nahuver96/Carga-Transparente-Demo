import { config } from '../config-loader.js';
const OK = ['image/jpeg', 'image/png', 'image/webp'];
/** Devuelve un mensaje de error o null si la foto es válida. */
export function validatePhoto(file) {
  if (!OK.includes(file.type)) return 'Formato no válido. Usá JPG, PNG o WebP.';
  if (file.size > config.MAX_PHOTO_MB * 1048576) return `La foto supera los ${config.MAX_PHOTO_MB} MB.`;
  return null;
}
