import { NextResponse } from "next/server";
import { parseLeadPhone } from "@4stage/ui/phone";

type LeadPayload = {
  name: string;
  phone: string;
  page: string;
  consent: boolean;
  intent?: string;
  message?: string;
  equipment?: string[] | string;
  date?: string;
  venue?: string;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function badRequest(message: string) {
  return NextResponse.json({ ok: false, error: message }, { status: 400 });
}

function normalizeLeadPayload(raw: unknown): LeadPayload | null {
  if (!raw || typeof raw !== "object") return null;

  const obj = raw as Partial<LeadPayload>;
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const { phone } = parseLeadPhone(typeof obj.phone === "string" ? obj.phone : "");
  const page = typeof obj.page === "string" ? obj.page.trim() : "";
  const consent = obj.consent === true;
  const intent = typeof obj.intent === "string" ? obj.intent.trim() : undefined;
  const message = typeof obj.message === "string" ? obj.message.trim() : undefined;
  const equipment = Array.isArray(obj.equipment)
    ? obj.equipment
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
    : typeof obj.equipment === "string"
      ? obj.equipment
        .split(/[\n,]/g)
        .map((item) => item.trim())
        .filter(Boolean)
      : [];
  const date = typeof obj.date === "string" ? obj.date.trim() : undefined;
  const venue = typeof obj.venue === "string" ? obj.venue.trim() : undefined;

  if (!name || !phone || !page || !consent) return null;

  return { name, phone, page, consent, intent, message, equipment, date, venue };
}

export async function POST(req: Request) {
  let payloadRaw: unknown;
  try {
    payloadRaw = (await req.json()) as unknown;
  } catch {
    return badRequest("Некорректный JSON.");
  }

  const payload = normalizeLeadPayload(payloadRaw);
  if (!payload) {
    return badRequest(
      "Ожидается JSON: { name, phone, page, consent: true, intent?, message?, equipment?, date?, venue? }."
    );
  }

  let endpoint: string;
  let bearer: string;
  try {
    endpoint = new URL(
      "/api/estimate",
      getRequiredEnv("EXTERNAL_API_BASE_URL")
    ).toString();
    bearer = getRequiredEnv("EXTERNAL_API_BEARER_TOKEN");
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Server configuration error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }

  // Match external API contract: keep fields split, do not pack into message.
  const externalBody: {
    message?: string;
    name: string;
    phone: string;
    page: string;
    consent: true;
    intent: string;
    equipment?: string[];
    date?: string;
    venue?: string;
  } = {
    message: payload.message?.trim() || undefined,
    name: payload.name,
    phone: payload.phone,
    page: payload.page,
    consent: true,
    intent: payload.intent ?? "estimate",
  };

  if (Array.isArray(payload.equipment) && payload.equipment.length) {
    externalBody.equipment = payload.equipment;
  }
  if (payload.date) externalBody.date = payload.date;
  if (payload.venue) externalBody.venue = payload.venue;

  let externalRes: Response;
  try {
    externalRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${bearer}`,
      },
      body: JSON.stringify(externalBody),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Не удалось связаться с внешним API." },
      { status: 500 }
    );
  }

  const text = await externalRes.text().catch(() => "");

  if (!externalRes.ok) {
    const status = externalRes.status >= 400 && externalRes.status < 500 ? 400 : 500;
    return NextResponse.json(
      {
        ok: false,
        error: text || "Внешний сервис отклонил заявку.",
      },
      { status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      upstreamStatus: externalRes.status,
    },
    { status: 200 }
  );
}
