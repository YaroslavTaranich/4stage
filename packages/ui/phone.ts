const phoneCharacters = /^\+?[\d\s().-]*$/;

export function formatLeadPhone(value: string) {
  const trimmed = value.trim();
  if (!phoneCharacters.test(trimmed)) return value;

  const digits = trimmed.replace(/\D/g, "");
  const international = trimmed.startsWith("+");
  if (international && !digits.startsWith("7")) return value;
  if (!digits || (!international && digits.length > 10 && !/^[78]/.test(digits))) return value;

  const hasPrefix = international || (digits.length !== 10 && /^[78]/.test(digits));
  const national = hasPrefix ? digits.slice(1) : digits;
  const parts = [national.slice(0, 3), national.slice(3, 6), national.slice(6, 8), national.slice(8)];
  const [area, first, second, last] = parts;

  if (!area) return "+7";
  if (area.length < 3) return `+7 (${area}`;
  return `+7 (${area})${first ? ` ${first}` : ""}${second ? `-${second}` : ""}${last ? `-${last}` : ""}`;
}

export function parseLeadPhone(value: string): { phone: string; error?: never } | { phone?: never; error: string } {
  const trimmed = value.trim();
  if (!trimmed) return { error: "Введите телефон" };
  if (!phoneCharacters.test(trimmed)) return { error: "Введите корректный номер телефона" };

  const formatted = formatLeadPhone(trimmed);
  const digits = formatted.replace(/\D/g, "");
  const local = formatted.startsWith("+7");
  if (digits.length < (local ? 11 : 7)) return { error: "Введите номер полностью" };

  if (local ? /^7[1-9]\d{9}$/.test(digits) : formatted.startsWith("+") && /^[1-9]\d{6,14}$/.test(digits)) {
    return { phone: `+${digits}` };
  }
  return { error: "Введите корректный номер телефона" };
}
