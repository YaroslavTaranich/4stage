import { NextResponse } from "next/server";

type LeadPayload = {
  name: string;
  phone: string;
  page: string;
  intent?: string;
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
  const date = typeof obj.date === "string" ? obj.date.trim() : undefined;
  const venue = typeof obj.venue === "string" ? obj.venue.trim() : undefined;

  if (!name || !phone || !page) return null;

  return { name, phone, page, intent, date, venue };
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
    return badRequest("Ожидается JSON: { name, phone, page, intent?, date?, venue? }.");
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

  const message = [
    `Лид с сайта: ${payload.name}, ${payload.phone}, page=${payload.page}, intent=${payload.intent ?? "estimate"}`,
  ].join("\n");

  // Match external /api/estimate contract exactly.
  const externalBody: {
    message: string;
    equipment: string[];
    date?: string;
    venue?: string;
    contact: string;
  } = {
    message,
    equipment: [],
    contact: payload.phone,
  };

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
