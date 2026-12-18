"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import Button from "@4stage/ui/Button";
import ConsentCheckbox from "@4stage/ui/ConsentCheckbox";
import Field from "@4stage/ui/Field";
import Input from "@4stage/ui/Input";
import Textarea from "@4stage/ui/Textarea";
import { formatLeadPhone, parseLeadPhone } from "@4stage/ui/phone";

import LeadCooldown, { useLeadCooldown } from "./LeadCooldown";
import { postLead, useLeadSession } from "./leadSession";
import labels from "./labels.json";
import styles from "./CTAForm.module.css";

type CTAFormProps = {
  token?: string;
  page: string;
  intent?: string;
  title?: string;
  description?: string;
  buttonLabel?: string;
  expanded?: boolean;
  submitLead?: typeof postLead;
  privacyPolicyHref?: string;
};

type FieldErrors = Partial<Record<"name" | "phone" | "message" | "date" | "consent", string>>;

async function readLeadError(response: Response): Promise<string> {
  if (response.headers.get("content-type")?.includes("application/json")) {
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
      return body.error.trim();
    }
    return "";
  }

  return (await response.text().catch(() => "")).trim();
}

export default function CTAForm({
  page,
  intent,
  title,
  description,
  buttonLabel = "Оставить заявку",
  expanded = false,
  token,
  submitLead = postLead,
  privacyPolicyHref,
}: CTAFormProps) {
  useLeadSession(submitLead === postLead);
  const cooldown = useLeadCooldown(submitLead === postLead);
  const delivery = useRef<{ fields: string; requestId: string } | null>(null);
  const formId = useId();
  const pendingFocus = useRef<HTMLFormElement | null>(null);
  const heading = title ?? (expanded ? labels.leadForm : labels.shortCta);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [equipment, setEquipment] = useState("");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle"
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useLayoutEffect(() => {
    pendingFocus.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    pendingFocus.current = null;
  }, [fieldErrors]);

  function errorId(field: keyof FieldErrors) {
    return `${formId}-${field}-error`;
  }

  function errorAttributes(field: keyof FieldErrors) {
    return {
      "aria-invalid": !!fieldErrors[field],
      "aria-describedby": fieldErrors[field] ? errorId(field) : undefined,
    };
  }

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((previous) => (
      previous[field] ? { ...previous, [field]: undefined } : previous
    ));
  }

  const onPhoneChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const raw = input.value;
    const formatted = formatLeadPhone(raw);
    if (formatted !== raw) {
      const caret = input.selectionStart ?? raw.length;
      const addedDigits = formatted.replace(/\D/g, "").length - raw.replace(/\D/g, "").length;
      let digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, "").length;
      if (caret > 0) digitsBeforeCaret += addedDigits;

      // Keep the caret next to the edited digit as the mask inserts separators.
      let position = raw.startsWith("+") && caret > 0 ? 1 : 0;
      while (digitsBeforeCaret > 0 && position < formatted.length) {
        if (/\d/.test(formatted[position])) digitsBeforeCaret--;
        position++;
      }
      if (formatted === phone && (event.nativeEvent as InputEvent).inputType === "deleteContentForward") {
        while (position < formatted.length && /\D/.test(formatted[position])) position++;
      }
      input.value = formatted;
      input.setSelectionRange(position, position);
    }

    setPhone(formatted);
    if (fieldErrors.phone && parseLeadPhone(formatted).phone) clearFieldError("phone");
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "submitting" || cooldown.seconds) return;
    setFormError(null);

    const parsedPhone = parseLeadPhone(phone);
    const nextFieldErrors: FieldErrors = {};

    if (!name.trim()) nextFieldErrors.name = "Введите имя";
    if (parsedPhone.error) nextFieldErrors.phone = parsedPhone.error;
    if (expanded && !message.trim()) {
      nextFieldErrors.message = "Опишите мероприятие";
    }
    if (e.currentTarget.querySelector<HTMLInputElement>('input[name="date"]')?.validity.badInput) {
      nextFieldErrors.date = "Введите корректную дату";
    }
    if (!consent) {
      nextFieldErrors.consent =
        "Необходимо дать согласие на обработку персональных данных";
    }

    setFieldErrors(nextFieldErrors);
    if (!parsedPhone.phone || Object.keys(nextFieldErrors).length > 0) {
      pendingFocus.current = e.currentTarget;
      return;
    }

    setStatus("submitting");
    try {
      const equipmentList = equipment
        .split(/[\n,]/g)
        .map((item) => item.trim())
        .filter(Boolean);

      const data = {
        name: name.trim(),
        phone: parsedPhone.phone,
        page,
        intent: intent ?? "estimate",
        token,
        formVariant: expanded ? "extended" : "short",
        message: message.trim() || undefined,
        equipment: equipmentList.length ? equipmentList : undefined,
        date: date || undefined,
        venue: venue.trim() || undefined,
        consent,
      };
      const fields = JSON.stringify(data);
      if (delivery.current?.fields !== fields) {
        delivery.current = { fields, requestId: crypto.randomUUID() };
      }
      const res = await submitLead("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, requestId: delivery.current.requestId }),
      });

      if (res.status === 429 && cooldown.pause(res)) {
        setStatus("idle");
        return;
      }
      if (!res.ok) {
        const errorMessage = await readLeadError(res);
        setFormError(errorMessage || "Не удалось отправить заявку. Попробуйте позже.");
        setStatus("idle");
        return;
      }

      delivery.current = null;
      setStatus("success");
      setName("");
      setPhone("");
      setMessage("");
      setEquipment("");
      setDate("");
      setVenue("");
      setConsent(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Не удалось отправить заявку."
      );
      setStatus("idle");
    }
  }

  return (
    <section
      aria-label={heading}
      className={styles.wrapper}
    >
      <h2 className={styles.title}>{heading}</h2>
      {description && <p className={styles.description}>{description}</p>}
      {status === "success" ? (
        <p role="status" className={styles.successText}>
          Заявка отправлена. Мы свяжемся с вами.
        </p>
      ) : (
        <form noValidate onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <Field label="Имя" required error={fieldErrors.name} errorId={errorId("name")}>
              <Input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (e.target.value.trim()) clearFieldError("name");
                }}
                placeholder="Например, Иван"
                autoComplete="name"
                required
                {...errorAttributes("name")}
              />
            </Field>

            <Field label="Телефон" required error={fieldErrors.phone} errorId={errorId("phone")}>
              <Input
                value={phone}
                onChange={onPhoneChange}
                placeholder="+7 (999) 123-45-67"
                autoComplete="tel"
                inputMode="tel"
                type="tel"
                required
                {...errorAttributes("phone")}
              />
            </Field>

            {expanded ? (
              <>
                <Field
                  label="Описание мероприятия"
                  required
                  error={fieldErrors.message}
                  errorId={errorId("message")}
                >
                  <Textarea
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (e.target.value.trim()) clearFieldError("message");
                    }}
                    placeholder="Расскажите о формате мероприятия, количестве гостей и том, что потребуется на площадке."
                    required
                    rows={5}
                    {...errorAttributes("message")}
                  />
                </Field>

                <Field label="Пожелания по оборудованию">
                  <Textarea
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    placeholder="Пришлите ссылку на техническое задание или райдер артиста либо перечислите нужное оборудование."
                    rows={3}
                  />
                </Field>

                <div className={styles.rowTwo}>
                  <Field label="Дата мероприятия" error={fieldErrors.date} errorId={errorId("date")}>
                    <Input
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        if (!e.target.validity.badInput) clearFieldError("date");
                      }}
                      name="date"
                      type="date"
                      {...errorAttributes("date")}
                    />
                  </Field>
                  <Field label="Площадка">
                    <Input
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="Адрес площадки или ссылка на неё"
                    />
                  </Field>
                </div>
              </>
            ) : null}

            {formError ? (
              <p role="alert" className={styles.error}>
                {formError}
              </p>
            ) : null}

            <ConsentCheckbox
              privacyPolicyHref={privacyPolicyHref}
              id={`${formId}-consent`}
              checked={consent}
              onChange={(checked) => {
                setConsent(checked);
                if (checked) clearFieldError("consent");
              }}
              error={fieldErrors.consent}
            />

            <LeadCooldown seconds={cooldown.seconds} />
            <Button
              type="submit"
              disabled={status === "submitting" || cooldown.seconds > 0}
            >
              {status === "submitting" ? "Отправляем..." : buttonLabel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
