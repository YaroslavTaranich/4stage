import type { NextRequest } from "next/server";
import { deliver, invalid, readInput, uuid } from "lib/lead-delivery";
import { verifyOffer } from "lib/proposals";

export async function POST(request: NextRequest) {
  const input = await readInput(request);
  if (input instanceof Response) return input;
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
    return await deliver(request, "leads", {
      ...fields,
      description: fields.description || fields.performer || "Бэклайн по райдеру",
      ...offer,
      requestId,
      durationDays,
      guests,
    });
  } catch {
    return Response.json({ error: "Повторите отправку позже." }, { status: 503 });
  }
}
