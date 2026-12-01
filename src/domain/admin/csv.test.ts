import { describe, expect, it } from 'vitest';
import { escapeCsvField, toCsv, UTF8_BOM } from './csv';

describe('escapeCsvField', () => {
  it('leaves plain values untouched', () => {
    expect(escapeCsvField('Ali Khan')).toBe('Ali Khan');
    expect(escapeCsvField(1000)).toBe('1000');
    expect(escapeCsvField(null)).toBe('');
  });

  it('quotes commas, quotes and line breaks', () => {
    expect(escapeCsvField('Lahore, Pakistan')).toBe('"Lahore, Pakistan"');
    expect(escapeCsvField('The "best" team')).toBe('"The ""best"" team"');
    expect(escapeCsvField('line one\nline two')).toBe('"line one\nline two"');
  });

  it.each(['=HYPERLINK("http://evil")', '+92300', '-1+1', '@SUM(A1)', '\tcmd', '\rcmd'])(
    'neutralizes formula-like text %j',
    (value) => {
      expect(escapeCsvField(value).replace(/^"/, '').startsWith("'")).toBe(true);
    },
  );

  it('does not alter numbers', () => {
    expect(escapeCsvField(-5)).toBe('-5');
  });
});

describe('toCsv', () => {
  it('writes a BOM, header row and CRLF-terminated rows, preserving Unicode', () => {
    const csv = toCsv(
      [{ name: 'Zainab Iqbal', city: 'لاہور' }],
      [
        { header: 'Name', value: (row) => row.name },
        { header: 'City', value: (row) => row.city },
      ],
    );
    expect(csv).toBe(`${UTF8_BOM}Name,City\r\nZainab Iqbal,لاہور\r\n`);
  });
});
