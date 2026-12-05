import { useCallback, useMemo, useSyncExternalStore } from "react";
import { normalizeSeating, seatingKey } from "../utils/goldenBellSeating";

export default function useGoldenBellSeating(roomId, enabled = true) {
  const key = seatingKey(roomId);
  const subscribe = useCallback((notify) => {
    if (!enabled) return () => {};
    const listener = (event) => {
      if (event.key === key || event.key === null) notify();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, [enabled, key]);
  const snapshot = useCallback(() => {
    if (!enabled) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  }, [enabled, key]);
  const raw = useSyncExternalStore(subscribe, snapshot);
  return useMemo(() => {
    try { return { ...normalizeSeating(JSON.parse(raw)), isConfigured: raw !== null }; }
    catch { return { ...normalizeSeating(null), isConfigured: false }; }
  }, [raw]);
}
