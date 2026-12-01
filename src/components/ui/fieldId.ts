/** Stable DOM id for a field path such as `team.members.0.phone`. */
export function fieldId(path: string): string {
  return `field-${path.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}
