/**
 * Sets the document title and description. React 19 hoists these elements
 * into <head>.
 */
export function PageMeta({ title, description }: { title?: string; description?: string }) {
  const fullTitle = title ? `${title} · BULCATHON 2026` : 'BULCATHON 2026 — Think. Build. Lead.';
  return (
    <>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
    </>
  );
}
