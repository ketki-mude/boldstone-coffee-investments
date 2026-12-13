import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv.js';

describe('CSV export', () => {
  it('quotes every cell and doubles quotes', () => {
    expect(csvCell('Hill "Top" Roasters')).toBe('"Hill ""Top"" Roasters"');
    expect(csvCell(null)).toBe('""');
  });

  it('stops spreadsheet formulas typed by customers', () => {
    expect(csvCell('=HYPERLINK("http://evil")')).toBe(`"'=HYPERLINK(""http://evil"")"`);
    expect(csvCell('+61 412 345 678')).toBe(`"'+61 412 345 678"`);
    expect(csvCell('@sum')).toBe(`"'@sum"`);
    expect(csvCell('-2+3')).toBe(`"'-2+3"`);
  });

  it('keeps our own numbers as numbers', () => {
    expect(csvCell(-2)).toBe('"-2"');
  });

  it('starts with a BOM and uses Windows line endings for Excel', () => {
    const csv = toCsv(['Name'], [['Müller']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Name"\r\n"Müller"\r\n');
  });
});
