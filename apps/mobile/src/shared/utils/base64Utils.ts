/**
 * Narzędzia do bezplikowego przetwarzania buforów Base64 w pamięci RAM.
 */

export function cleanBase64Prefix(base64: string): string {
  const commaIndex = base64.indexOf(',');
  return commaIndex !== -1 && base64.startsWith('data:')
    ? base64.substring(commaIndex + 1)
    : base64;
}

export function calculateByteSize(cleanBase64: string): number {
  const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
  return Math.floor((cleanBase64.length * 3) / 4) - padding;
}

const BASE64_LOOKUP = new Uint8Array(256);
const BINARY_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
for (let i = 0; i < BINARY_CHARS.length; i++) {
  BASE64_LOOKUP[BINARY_CHARS.charCodeAt(i)] = i;
}

export function base64ToUint8Array(cleanBase64: string): Uint8Array {
  const len = cleanBase64.length;
  let placeHolders = 0;
  if (cleanBase64.charAt(len - 1) === '=') placeHolders++;
  if (cleanBase64.charAt(len - 2) === '=') placeHolders++;

  const byteLength = (len * 3) / 4 - placeHolders;
  const bytes = new Uint8Array(byteLength);

  let cur = 0;
  for (let i = 0; i < len; i += 4) {
    const a = BASE64_LOOKUP[cleanBase64.charCodeAt(i)];
    const b = BASE64_LOOKUP[cleanBase64.charCodeAt(i + 1)];
    const c = BASE64_LOOKUP[cleanBase64.charCodeAt(i + 2)];
    const d = BASE64_LOOKUP[cleanBase64.charCodeAt(i + 3)];

    bytes[cur++] = (a << 2) | (b >> 4);
    if (cur < byteLength) bytes[cur++] = ((b & 15) << 4) | (c >> 2);
    if (cur < byteLength) bytes[cur++] = ((c & 3) << 6) | (d & 63);
  }
  return bytes;
}
