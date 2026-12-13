import { describe, expect, it } from 'vitest';
import { DUMMY_HASH, generatePassword, hashPassword, suggestUsername, verifyPassword } from './passwords.js';

describe('staff passwords', () => {
  it('hashes with a salt and verifies only the right password', async () => {
    const a = await hashPassword('correct horse battery');
    const b = await hashPassword('correct horse battery');
    expect(a).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(a).not.toBe(b);
    expect(await verifyPassword('correct horse battery', a)).toBe(true);
    expect(await verifyPassword('correct horse batterY', a)).toBe(false);
    expect(await verifyPassword('anything', 'not-a-hash')).toBe(false);
    expect(await verifyPassword('anything', DUMMY_HASH)).toBe(false);
  });

  it('generates 16 easy-to-type characters in groups of four', () => {
    const p = generatePassword();
    expect(p).toMatch(/^[a-km-zA-HJ-NP-Z2-9]{4}(-[a-km-zA-HJ-NP-Z2-9]{4}){3}$/);
    expect(new Set(Array.from({ length: 50 }, generatePassword)).size).toBe(50);
  });

  it('suggests a username from the first name and adds a number when taken', () => {
    expect(suggestUsername('Peter Martin Leong', () => false)).toBe('peter');
    const taken = new Set(['peter', 'peter2']);
    expect(suggestUsername('Peter', (u) => taken.has(u))).toBe('peter3');
    expect(suggestUsername('Zoë', () => false)).toBe('zoe');
  });
});
