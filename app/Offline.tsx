"use client";

import { useEffect } from "react";

/** Keeps a copy of the trip on the phone, so it opens on the road without a signal. */
export default function Offline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/sw.js`).catch(() => {
      // Private windows and some in-app browsers refuse it. The page still works online.
    });
  }, []);
  return null;
}
