const PREFIX = "aias-persist";

export function saveState(sessionId: string, key: string, value: unknown) {
  try {
    localStorage.setItem(`${PREFIX}:${sessionId}:${key}`, JSON.stringify(value));
  } catch { /* storage full or unavailable */ }
}

export function loadState<T>(sessionId: string, key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${PREFIX}:${sessionId}:${key}`);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function clearState(sessionId: string, key: string) {
  try {
    localStorage.removeItem(`${PREFIX}:${sessionId}:${key}`);
  } catch { /* */ }
}
