import { hasBackend } from "./config";

/**
 * Backend client factory. Returns null when offline (INV-10).
 * In a full build this would return a Supabase client; for the offline-only
 * pass it returns null and ServerTransport throws "unsupported_offline_build".
 */
export function getBackendClient(): null {
  if (!hasBackend()) return null;
  // Backend client wiring deferred: this pass is offline-only.
  return null;
}
