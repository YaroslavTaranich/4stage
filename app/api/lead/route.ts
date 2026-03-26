import { NextResponse } from "next/server";

type LeadPayload = {
  name: string;
  phone: string;
  page: string;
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
  const phone = typeof obj.phone === "string" ? obj.phone.trim() : "";
  const page = typeof obj.page === "string" ? obj.page.trim() : "";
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

  if (!name || !phone || !page) return null;

  return { name, phone, page, intent, message, equipment, date, venue };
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
      "Ожидается JSON: { name, phone, page, intent?, message?, equipment?, date?, venue? }."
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

  const lines = [
    payload.message || "Новая заявка с сайта",
    `Имя: ${payload.name}`,
    `Телефон: ${payload.phone}`,
    `Страница: ${payload.page}`,
    `Тип запроса: ${payload.intent ?? "estimate"}`,
  ];
  const message = lines.join("\n");

  // Match external /api/estimate contract exactly.
  const externalBody: {
    message: string;
    equipment: string[];
    date?: string;
    venue?: string;
    contact: string;
  } = {
    message,
    equipment: Array.isArray(payload.equipment) ? payload.equipment : [],
    contact: `${payload.name}, ${payload.phone}`,
  };

  if (payload.date) externalBody.date = payload.date;
  if (payload.venue) externalBody.venue = payload.venue;


  console.log(externalBody);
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
