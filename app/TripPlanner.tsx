"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { TripGuideData } from "./christmas-types";

const ChristmasDashboard = dynamic(() => import("./ChristmasDashboard"));

export default function TripPlanner() {
  const [data, setData] = useState<TripGuideData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    import("./nola-content")
      .then((mod) => {
        if (!cancelled) {
          setData(mod.content);
          setError("");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load the trip guide. Try refreshing.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (data) return <ChristmasDashboard data={data} />;

  if (error) {
    return (
      <main className="trip-loading">
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="trip-loading" aria-busy="true">
      <p>Packing your trip guide…</p>
    </main>
  );
}
