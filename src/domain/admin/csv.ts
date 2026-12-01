/**
 * CSV encoding for organizer exports (RFC 4180, Excel compatible).
 *
 * - Fields containing commas, quotes or line breaks are quoted; quotes doubled.
 * - Values starting with `=`, `+`, `-`, `@`, tab or carriage return are prefixed
 *   with an apostrophe so spreadsheets do not evaluate them as formulas.
 * - Rows end with CRLF; a UTF-8 byte-order mark lets Excel detect Unicode.
 */

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export interface CsvColumn<Row> {
  header: string;
  value: (row: Row) => string | number | null | undefined;
}

/** UTF-8 byte-order mark so Excel opens the file as Unicode. */
export const UTF8_BOM = String.fromCharCode(0xfeff);

export function toCsv<Row>(
  rows: Row[],
  columns: CsvColumn<Row>[],
  options: { bom?: boolean } = {},
): string {
  const lines = [
    columns.map((column) => escapeCsvField(column.header)).join(','),
    ...rows.map((row) => columns.map((column) => escapeCsvField(column.value(row))).join(',')),
  ];
  return `${options.bom === false ? '' : UTF8_BOM}${lines.join('\r\n')}\r\n`;
}
