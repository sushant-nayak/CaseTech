import { generateUUIDv7, isValidUUIDv7 } from '../utils/uuidv7';

describe('UUIDv7 Generator', () => {
  it('generates a valid RFC-compliant UUIDv7 string', () => {
    const uuid = generateUUIDv7();
    expect(typeof uuid).toBe('string');
    expect(uuid.length).toBe(36);
    expect(isValidUUIDv7(uuid)).toBe(true);
  });

  it('generates time-sortable UUIDv7 strings', () => {
    const time1 = 1700000000000;
    const time2 = 1700000001000;

    const uuid1 = generateUUIDv7(time1);
    const uuid2 = generateUUIDv7(time2);

    expect(uuid1 < uuid2).toBe(true);
  });
});
