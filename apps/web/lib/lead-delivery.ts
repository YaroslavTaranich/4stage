import type { NextRequest } from "next/server";

import { finish, reserve } from "./lead-limit";
import { digest, sessionKey } from "./lead-session";
import { makeSmetaToken } from "./proposals";

export const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function invalid(error = "Проверьте поля заявки и согласие на обработку данных.") {
  return Response.json({ error }, { status: 400 });
}

function unavailable() {
  return Response.json({
    error: "Не удалось подтвердить приём заявки. Повторите отправку.",
  }, { status: 503 });
}

export async function readInput(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return invalid();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let input: Record<string, unknown>;
  try {
    // A request stream must be read sequentially.
    /* eslint-disable no-await-in-loop */
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) {
        await reader.cancel();
        return Response.json({ error: "Заявка слишком большая." }, { status: 413 });
      }
      chunks.push(value);
    }
    /* eslint-enable no-await-in-loop */
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) return invalid();
    input = body as Record<string, unknown>;
  } catch {
    return invalid();
  }

  return input;
}

function conflict() {
  return Response.json({ error: "Заявка с этим номером уже существует. Обновите страницу." }, { status: 409 });
}

function success() {
  return Response.json({ ok: true });
}

async function send(route: string, body: string, requestId: string) {
  try {
    const response = await fetch(new URL(`/api/integration/${route}`, process.env.MAKE_SMETA_URL), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${makeSmetaToken()}`,
        "Content-Type": "application/json",
      },
      body,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 400) return invalid();
    if (response.status === 409) return conflict();
    if (![200, 201].includes(response.status)) return unavailable();
    const result = await response.json();
    const accepted = route === "page-leads" ? result.leadId === requestId : result.estimateId && result.estimatePath;
    return accepted ? success() : unavailable();
  } catch {
    return unavailable();
  }
}

export async function deliver(
  req: NextRequest,
  route: "leads" | "page-leads",
  payload: Record<string, unknown> & { requestId: string },
  blockId = "",
) {
  try {
    const key = sessionKey(req);
    if (!key) return Response.json({ error: "Обновите страницу и повторите отправку." }, { status: 428 });
    const body = JSON.stringify(payload);
    if (Buffer.byteLength(body) > 512 * 1024) return invalid("Заявка слишком большая.");
    const fingerprint = digest(JSON.stringify([route, blockId, body]));
    const decision = await reserve(key, payload.requestId, fingerprint);
    // Structured events for aggregate counts. No browser, request or contact identifiers.
    const outcome = typeof decision === "string" ? decision :
      "wait" in decision ? "limited" : "reserved";
    process.stdout.write(`${JSON.stringify({ event: "lead_guard", route, outcome })}\n`);
    if (decision === "accepted") return success();
    if (decision === "conflict") return conflict();
    if ("wait" in decision) {
      return Response.json({ error: `Повторите отправку через ${decision.wait} с.` }, {
        status: 429,
        headers: { "Retry-After": String(decision.wait) },
      });
    }
    const response = await send(route, body, payload.requestId);
    await finish(key, payload.requestId, decision.owner, response.status);
    process.stdout.write(`${JSON.stringify({ event: "lead_delivery", route, status: response.status })}\n`);
    return response;
  } catch {
    return unavailable();
  }
}
