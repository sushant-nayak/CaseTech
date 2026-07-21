/**
 * Generates an RFC 9562 compliant UUIDv7 identifier in TypeScript.
 * Uses 48-bit millisecond timestamp + 12-bit version (7) + 62-bit cryptographically random bytes.
 */
export function generateUUIDv7(timeMs: number = Date.now()): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  // Timestamp (48 bits = 6 bytes)
  bytes[0] = (timeMs / 0x100000000) & 0xff;
  bytes[1] = (timeMs / 0x1000000) & 0xff;
  bytes[2] = (timeMs / 0x10000) & 0xff;
  bytes[3] = (timeMs / 0x100) & 0xff;
  bytes[4] = timeMs & 0xff;
  bytes[5] = (timeMs % 1) * 0x100;

  // Version 7 (0111) in top 4 bits of byte 6
  bytes[6] = (bytes[6] & 0x0f) | 0x70;

  // Variant 1 (10xx) in top 2 bits of byte 8
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

export function isValidUUIDv7(uuid: string): boolean {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return regex.test(uuid);
}
