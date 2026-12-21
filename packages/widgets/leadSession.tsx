import { useEffect } from "react";

let pending: Promise<Response> | undefined;

async function refresh() {
  const res = await fetch("/api/lead-session", { method: "POST", cache: "no-store" });
  return res;
}

function ensureSession() {
  if (!pending) {
    const task = navigator.locks ? navigator.locks.request("lead-session", refresh) : refresh();
    pending = Promise.resolve(task).finally(() => { pending = undefined; });
  }
  return pending;
}

export function useLeadSession(enabled = true) {
  useEffect(() => {
    if (enabled) ensureSession().catch(() => undefined);
  }, [enabled]);
}

export async function postLead(path: string, options: RequestInit) {
  await pending?.catch(() => undefined);
  let response = await fetch(path, options);
  if (response.status === 428) {
    const session = await ensureSession();
    if (!session.ok) return session;
    response = await fetch(path, options);
  }
  return response;
}
