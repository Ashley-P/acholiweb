export class RegistryError extends Error {
  constructor(public statusCode: number, message: string) { super(message); }
}
export function fail(statusCode: number, message: string): never { throw new RegistryError(statusCode, message); }
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(400, 'A JSON object is required.');
  return value as Record<string, unknown>;
}
export function keys(value: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(value).some(key => !allowed.includes(key))) fail(400, 'An unsupported field was supplied.');
}
export function text(value: unknown, label: string, max = 160, required = false): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(400, `${label} must be ${required ? 'non-empty ' : ''}text of at most ${max} characters.`);
  return value.trim();
}
export function boolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') fail(400, `${label} must be true or false.`);
  return value;
}
export function date(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) fail(400, `${label} must be a valid YYYY-MM-DD date.`);
  return value;
}
