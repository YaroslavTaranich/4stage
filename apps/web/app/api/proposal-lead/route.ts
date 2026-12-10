import { makeSmetaToken, verifyOffer } from "lib/proposals";

const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

function invalid(error = "Проверьте поля заявки и согласие на обработку данных.") {
  return Response.json({ error }, { status: 400 });
}

function unavailable() {
  return Response.json({
    error: "Не удалось подтвердить приём заявки. Повторите отправку.",
  }, { status: 503 });
}

export async function POST(request: Request) {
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

  const { token, requestId, consent, durationDays, guests } = input;
  if (typeof token !== "string" || typeof requestId !== "string" ||
      !uuid.test(requestId) || consent !== true ||
      typeof durationDays !== "number" || !Number.isInteger(durationDays) ||
      durationDays < 1 || durationDays > 365 ||
      (guests !== undefined && (typeof guests !== "number" || !Number.isInteger(guests) ||
        guests < 1 || guests > 1000000))) return invalid();

  const fields: Record<string, string> = {};
  const limits = {
    customerName: 500,
    phone: 500,
    email: 254,
    eventDate: 10,
    venue: 500,
    description: 10000,
    comment: 10000,
    performer: 500,
    rider: 10000,
  };
  for (const [field, max] of Object.entries(limits)) {
    const value = input[field];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.trim().length > max) return invalid();
    if (value.trim()) fields[field] = value.trim();
  }
  const invalidDate = fields.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(fields.eventDate);
  if (!fields.customerName || !fields.phone || invalidDate) return invalid();

  try {
    const offer = verifyOffer(token);
    if (!offer) return invalid("Откройте актуальную страницу предложения.");
    const hasRiderDetails = offer.proposal.reviewRider && (fields.performer || fields.rider);
    if (!fields.description && !hasRiderDetails) {
      return invalid("Добавьте описание мероприятия, название группы или райдер.");
    }
    const base = process.env.MAKE_SMETA_URL;
    if (!base) return unavailable();

    const response = await fetch(new URL("/api/integration/leads", base), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${makeSmetaToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...fields,
        description: fields.description || fields.performer || "Бэклайн по райдеру",
        ...offer,
        requestId,
        durationDays,
        guests,
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 400) return invalid();
    if (!response.ok) return unavailable();
    const result = await response.json();
    if (!result.estimateId || !result.estimatePath) return unavailable();
    return Response.json({ ok: true });
  } catch {
    return unavailable();
  }
}
