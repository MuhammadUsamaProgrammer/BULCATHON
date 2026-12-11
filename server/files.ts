/** Server-side checks for uploaded payment screenshots. */
export const SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ScreenshotType = (typeof SCREENSHOT_TYPES)[number];

/** Detects the real image type from the file's first bytes, ignoring its name. */
export function sniffImageType(bytes: Uint8Array): ScreenshotType | null {
  const at = (index: number) => bytes[index] ?? -1;
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  if (
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => at(index) === value)
  ) {
    return 'image/png';
  }
  const ascii = (start: number, text: string) =>
    [...text].every((char, index) => at(start + index) === char.charCodeAt(0));
  if (ascii(0, 'RIFF') && ascii(8, 'WEBP')) return 'image/webp';
  return null;
}

const EXTENSION: Record<ScreenshotType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Drive file name: the registration ID only, never the participant's own file name. */
export function screenshotFileName(registrationId: string, type: ScreenshotType): string {
  return `${registrationId}-payment.${EXTENSION[type]}`;
}
