/**
 * Capability flag — checked at EVERY backend boundary (CLAUDE.md INV-10).
 * When false, the app selects LocalTransport and runs fully offline.
 * Nothing throws because an env var is missing.
 */
export function hasBackend(): boolean {
  const url = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  const key = process.env.NEXT_PUBLIC_BACKEND_ANON_KEY?.trim();
  return Boolean(url && key);
}
