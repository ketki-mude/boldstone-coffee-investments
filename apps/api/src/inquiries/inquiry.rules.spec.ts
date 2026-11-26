import { describe, expect, it } from 'vitest';
import { lots } from '@boldstone/shared';
import { checkInquiry, normaliseLotCodes } from './inquiry.rules.js';

describe('inquiry rules', () => {
  it('accepts a sample request for an available lot (codes are case-insensitive)', () => {
    expect(checkInquiry('sample', normaliseLotCodes(['bsl-26-kye-01']), lots)).toEqual([]);
  });

  it('needs at least one lot for samples and quotes', () => {
    expect(checkInquiry('quote', [], lots)[0]).toMatchObject({ kind: 'invalid' });
    expect(checkInquiry('general', [], lots)).toEqual([]);
  });

  it('rejects unknown lots', () => {
    expect(checkInquiry('sample', ['BSL-00-XXX-99'], lots)[0]).toMatchObject({ kind: 'invalid' });
  });

  it('refuses samples of sold-out or contracted lots but allows general questions', () => {
    expect(checkInquiry('sample', ['BSL-26-RWZ-01'], lots)[0]).toMatchObject({ kind: 'unavailable' });
    expect(checkInquiry('quote', ['BSL-26-TOR-04'], lots)[0]).toMatchObject({ kind: 'unavailable' });
    expect(checkInquiry('general', ['BSL-26-RWZ-01'], lots)).toEqual([]);
  });

  it('de-duplicates codes', () => {
    expect(normaliseLotCodes([' bsl-26-kye-01', 'BSL-26-KYE-01', ''])).toEqual(['BSL-26-KYE-01']);
  });
});
