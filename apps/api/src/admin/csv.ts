/**
 * CSV that opens cleanly in Excel and Google Sheets.
 * - Every cell is quoted, quotes are doubled.
 * - Cells starting with = + - @ (or a tab/return) get a leading apostrophe, so a spreadsheet
 *   never runs customer-typed text as a formula ("CSV injection").
 * - Starts with a UTF-8 byte order mark so Excel shows names like "Müller" correctly.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  let text = value instanceof Date ? value.toISOString() : String(value);
  // Only text typed by people is risky; our own numbers (e.g. a -2 stock adjustment) stay numbers.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(','));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
