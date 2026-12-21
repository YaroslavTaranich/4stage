import type { NextRequest } from "next/server";
import { parseLeadPhone } from "@4stage/ui/phone";
import { openForm } from "lib/form-context";
import { deliver, invalid, readInput, uuid } from "lib/lead-delivery";

export async function POST(req: NextRequest) {
  const input = await readInput(req);
  if (input instanceof Response) return input;
  const { token, requestId, name, consent, equipment, message, date, venue } = input;
  if (typeof token !== "string" || !token) {
    return Response.json({ error: "Форма временно недоступна. Обновите страницу позже." }, { status: 503 });
  }
  if (typeof requestId !== "string" || !uuid.test(requestId) || consent !== true ||
      typeof name !== "string" || !name.trim() || name.trim().length > 500 ||
      typeof input.phone !== "string" || "bundleId" in input) return invalid();

  const { phone, error } = parseLeadPhone(input.phone);
  if (!phone) return invalid(error);
  if ((message !== undefined && (typeof message !== "string" || message.length > 10000)) ||
      (venue !== undefined && (typeof venue !== "string" || venue.length > 500)) ||
      (equipment !== undefined && (!Array.isArray(equipment) || equipment.length > 200 ||
        equipment.some((v) => typeof v !== "string" || !v.trim() || v.trim().length > 500)))) return invalid();
  if (date !== undefined && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
    return invalid("Введите корректную дату.");
  }

  try {
    const context = openForm(token);
    if (!context || input.formVariant !== context.formVariant) return invalid("Откройте форму заново.");
    const { blockId, ...source } = context;
    if (source.formVariant === "extended" && !message?.trim()) return invalid("Опишите мероприятие.");
    return await deliver(req, "page-leads", {
      ...source,
      requestId: requestId.toLowerCase(),
      customerName: name.trim(),
      phone,
      consent,
      description: message?.trim() || undefined,
      eventDate: date,
      venue: venue?.trim() || undefined,
      equipment: equipment?.map((item: string) => item.trim()),
    }, blockId);
  } catch {
    return Response.json({ error: "Повторите отправку позже." }, { status: 503 });
  }
}
