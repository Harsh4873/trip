"use client";

import dynamic from "next/dynamic";
import { Compass, LockKeyhole, Snowflake } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { playChime } from "./holiday-audio";

const TripPlanner = dynamic(() => import("./TripPlanner"));

const TRIP_PIN = "6002";
const ACCESS_KEY = "trip-roadbook-unlocked";

function readUnlocked(): boolean {
  try {
    return window.localStorage.getItem(ACCESS_KEY) === "1";
  } catch {
    return false;
  }
}

const SNOW_GLYPHS = ["❄", "❅", "❆", "✦", "•"];
const PIN_BULBS = ["gold", "red", "green", "ice", "gold", "red", "green", "ice", "gold", "red"];

export default function PinGate() {
  const [unlocked, setUnlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = readUnlocked();
    queueMicrotask(() => {
      setUnlocked(saved);
      setReady(true);
      if (!saved) {
        document.body.classList.add("access-locked");
        inputRef.current?.focus();
      }
    });
    return () => document.body.classList.remove("access-locked");
  }, []);

  const attemptUnlock = (code: string) => {
    if (code === TRIP_PIN) {
      try {
        window.localStorage.setItem(ACCESS_KEY, "1");
      } catch {
        // Still unlock for this session if storage is blocked.
      }
      playChime("unlock", true);
      document.body.classList.remove("access-locked");
      setError("");
      setUnlocked(true);
      return;
    }
    setError("Wrong PIN — try again.");
    setShakeKey((k) => k + 1);
    setPin("");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    if (error) setError("");
    if (digits.length === 4) {
      window.setTimeout(() => attemptUnlock(digits), 110);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pin.length === 4) attemptUnlock(pin);
  };

  if (unlocked) return <TripPlanner />;

  return (
    <main className="pin-page">
      <div className="pin-lights" aria-hidden="true">
        {PIN_BULBS.map((color, i) => (
          <span key={i} className={`bulb is-${color}`} style={{ ["--d" as string]: `${(i % 4) * 0.42}s` }} />
        ))}
      </div>
      <div className="snow-layer" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => (
          <i key={i} className="snowflake" style={{ ["--i" as string]: i }}>
            {SNOW_GLYPHS[i % SNOW_GLYPHS.length]}
          </i>
        ))}
      </div>
      <div className="pin-glow pin-glow-a" aria-hidden="true" />
      <div className="pin-glow pin-glow-b" aria-hidden="true" />
      <div className="pin-glow pin-glow-c" aria-hidden="true" />

      <section className={`pin-card ${ready ? "is-ready" : ""}`} aria-labelledby="pin-title">
        <div className="pin-top">
          <div className="pin-badge">
            <Compass aria-hidden="true" />
          </div>
          <span className="pin-pill">
            <Snowflake aria-hidden="true" /> Holiday roadbook
          </span>
        </div>

        <h1 id="pin-title">Merry Christmas!</h1>
        <p className="pin-sub">
          Enter your 4-digit passcode once — this device stays unlocked so you won’t need to sign in again.
        </p>

        <form className="pin-form" onSubmit={handleSubmit}>
          <label htmlFor="trip-pin" className="visually-hidden">
            4-digit trip PIN
          </label>

          <div
            key={shakeKey}
            className={`pin-slots ${error ? "has-error" : ""}`}
            onClick={() => inputRef.current?.focus()}
          >
            <input
              ref={inputRef}
              id="trip-pin"
              name="trip-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={4}
              value={pin}
              onChange={(e) => handleChange(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby="pin-hint"
              className="pin-hidden-input"
            />
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              const active = idx === pin.length || (idx === 3 && pin.length === 4);
              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`pin-slot ${filled ? "is-filled" : ""} ${active ? "is-active" : ""}`}
                >
                  {filled ? <i /> : null}
                </span>
              );
            })}
          </div>

          <p id="pin-hint" className={`pin-hint ${error ? "is-error" : ""}`} aria-live="polite">
            {error || "Auto-unlocks on the 4th digit · remembered on this device"}
          </p>

          <button type="submit" className="pin-submit" disabled={pin.length !== 4}>
            <LockKeyhole aria-hidden="true" />
            <span>Unlock trip guide</span>
          </button>
        </form>

        <div className="pin-footer">
          <span>Protected for invited travelers</span>
          <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/documentation/`}>
            How it works
          </a>
        </div>
      </section>
    </main>
  );
}
