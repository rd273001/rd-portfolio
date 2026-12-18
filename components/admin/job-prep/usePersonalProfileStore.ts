"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { ConfirmedPersonalProfile } from "@/lib/ai/context/privateCareerContext";

import { PERSONAL_PROFILE_STORAGE_KEY } from "./types";

const EMPTY_PROFILE: ConfirmedPersonalProfile = Object.freeze({});
const STORAGE_EVENT_NAME = "rd-admin-job-profile-change";

// useSyncExternalStore compares snapshots with Object.is; cache parsed objects
// by raw JSON string so unchanged localStorage values never trigger re-renders.
let cachedRaw: string | null = null;
let cachedSnapshot: ConfirmedPersonalProfile = EMPTY_PROFILE;

function getSnapshot(): ConfirmedPersonalProfile {
  if (typeof window === "undefined") {
    return EMPTY_PROFILE;
  }
  try {
    const raw = window.localStorage.getItem(PERSONAL_PROFILE_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    if (!raw) {
      cachedRaw = null;
      cachedSnapshot = EMPTY_PROFILE;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as ConfirmedPersonalProfile;
    cachedRaw = raw;
    cachedSnapshot = parsed && typeof parsed === "object" ? parsed : EMPTY_PROFILE;
    return cachedSnapshot;
  } catch {
    return cachedSnapshot;
  }
}

// Always return EMPTY_PROFILE during SSR so initial hydration matches the server tree.
function getServerSnapshot(): ConfirmedPersonalProfile {
  return EMPTY_PROFILE;
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === PERSONAL_PROFILE_STORAGE_KEY) {
      onStoreChange();
    }
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT_NAME, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT_NAME, onStoreChange);
  };
}

/** Subscribes to the browser's confirmed personal-profile draft in localStorage. */
export function usePersonalProfileStore() {
  const personalProfile = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const updatePersonalProfile = useCallback(
    (updater: (prev: ConfirmedPersonalProfile) => ConfirmedPersonalProfile) => {
      const next = updater(getSnapshot());
      try {
        const raw = JSON.stringify(next);
        window.localStorage.setItem(PERSONAL_PROFILE_STORAGE_KEY, raw);
        cachedRaw = raw;
        cachedSnapshot = next;
      } catch {
        // Ignore storage quota errors in restricted browser contexts.
      }
      window.dispatchEvent(new Event(STORAGE_EVENT_NAME));
    },
    [],
  );

  return [personalProfile, updatePersonalProfile] as const;
}
