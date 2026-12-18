import { useEffect, useState } from "react";

import styles from "./LeadCooldown.module.css";

const key = "4stage:lead-retry-at";

function storedDeadline() {
  try {
    const value = Number(window.localStorage.getItem(key));
    return value > Date.now() && value <= Date.now() + 300000 ? value : 0;
  } catch {
    return 0;
  }
}

export function useLeadCooldown(shared = true) {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!shared) return undefined;
    function sync() {
      const deadline = storedDeadline();
      setNow(Date.now());
      setUntil((previous) => Math.max(previous, deadline));
    }
    sync();
    window.addEventListener(key, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(key, sync);
      window.removeEventListener("storage", sync);
    };
  }, [shared]);

  useEffect(() => {
    if (!until) return undefined;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (time >= until) setUntil(0);
    }
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [until]);

  function pause(response: Response) {
    const seconds = Number(response.headers.get("Retry-After"));
    if (!Number.isInteger(seconds) || seconds <= 0 || seconds > 300) return false;
    const time = Date.now();
    // A shorter proxy delay must never replace the session deadline.
    const deadline = Math.max(until, shared ? storedDeadline() : 0, time + seconds * 1000);
    setNow(time);
    setUntil(deadline);
    if (shared) {
      try {
        window.localStorage.setItem(key, String(deadline));
        window.dispatchEvent(new Event(key));
      } catch {
        // The timer still works in this form when storage is disabled.
      }
    }
    return true;
  }

  return { seconds: Math.max(0, Math.ceil((until - now) / 1000)), pause };
}

export default function LeadCooldown({ seconds }: { seconds: number }) {
  if (!seconds) return null;
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return (
    <div className={styles.notice} role="status">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      <span>Повторная отправка через</span>
      <strong role="timer" aria-live="off">{minutes}:{rest}</strong>
    </div>
  );
}
