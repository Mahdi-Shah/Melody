"use client";

import { useEffect } from "react";
import { useAppStore } from "@/stores/appStore";

export function StoreHydration() {
  const setHydrated = useAppStore((s) => s.setHydrated);

  useEffect(() => {
    // Fallback if persist rehydration already finished before listener attached
    if (useAppStore.persist.hasHydrated()) {
      setHydrated(true);
    }
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, [setHydrated]);

  return null;
}
