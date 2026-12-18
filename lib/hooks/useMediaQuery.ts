"use client";

import { useCallback, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/** SSR-safe hydration check without triggering a post-mount state render. */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated,
  );
}

/** SSR-safe `window.matchMedia` subscription backed by `useSyncExternalStore`. */
export function useMediaQuery(
  query: string,
  serverFallback: boolean = false,
): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    [query],
  );

  const getSnapshot = useCallback(
    () => window.matchMedia(query).matches,
    [query],
  );

  const getServerSnapshot = useCallback(() => serverFallback, [serverFallback]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
