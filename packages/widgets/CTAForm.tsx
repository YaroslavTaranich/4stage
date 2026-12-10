"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";

import Button from "@4stage/ui/Button";
import ConsentCheckbox from "@4stage/ui/ConsentCheckbox";
import Field from "@4stage/ui/Field";
import Input from "@4stage/ui/Input";
import Textarea from "@4stage/ui/Textarea";

import labels from "./labels.json";
import styles from "./CTAForm.module.css";

type CTAFormProps = {
  page: string;
  intent?: string;
  title?: string;
  description?: string;
  buttonLabel?: string;
  expanded?: boolean;
  submitLead?: typeof fetch;
  privacyPolicyHref?: string;
};

export default function CTAForm({
  page,
  intent,
  title,
  description,
  buttonLabel = "Оставить заявку",
  expanded = false,
  submitLead = fetch,
  privacyPolicyHref,
}: CTAFormProps) {
  const consentId = useId();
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
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    message?: string;
    consent?: string;
  }>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const normalizedPhone = phone.replace(/[^\d+]/g, "");
    const nextFieldErrors: {
      name?: string;
      phone?: string;
      message?: string;
      consent?: string;
    } = {};

    if (!name.trim()) nextFieldErrors.name = "Введите имя";
    if (!normalizedPhone.trim()) nextFieldErrors.phone = "Введите телефон";
    if (expanded && !message.trim()) {
      nextFieldErrors.message = "Опишите мероприятие";
    }
    if (!consent) {
      nextFieldErrors.consent =
        "Необходимо дать согласие на обработку персональных данных";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setStatus("submitting");
    try {
      const equipmentList = equipment
        .split(/[\n,]/g)
        .map((item) => item.trim())
        .filter(Boolean);

      const res = await submitLead("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: normalizedPhone,
          page,
          intent: intent ?? "estimate",
          message: message.trim() || undefined,
          equipment: equipmentList.length ? equipmentList : undefined,
          date: date || undefined,
          venue: venue.trim() || undefined,
          consent,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        setFormError(text || "Не удалось отправить заявку. Попробуйте позже.");
        setStatus("idle");
        return;
      }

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
        <form onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <Field label="Имя" required error={fieldErrors.name}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например, Иван"
                autoComplete="name"
                required
                aria-invalid={fieldErrors.name ? "true" : "false"}
              />
            </Field>

            <Field label="Телефон" required error={fieldErrors.phone}>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 999 123-45-67"
                autoComplete="tel"
                inputMode="tel"
                required
                aria-invalid={fieldErrors.phone ? "true" : "false"}
              />
            </Field>

            {expanded ? (
              <>
                <Field
                  label="Описание мероприятия"
                  required
                  error={fieldErrors.message}
                >
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Дата, формат, количество гостей, тайминг, задачи по звуку/свету"
                    required
                    rows={5}
                    aria-invalid={fieldErrors.message ? "true" : "false"}
                  />
                </Field>

                <Field label="Пожелания по оборудованию">
                  <Textarea
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    placeholder="Например: 2 беспроводных микрофона, сабвуфер, 6 LED-приборов"
                    rows={3}
                  />
                </Field>

                <div className={styles.rowTwo}>
                  <Field label="Дата мероприятия">
                    <Input
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      type="date"
                    />
                  </Field>
                  <Field label="Площадка">
                    <Input
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="Название площадки или ссылка"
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
              id={consentId}
              checked={consent}
              onChange={setConsent}
              error={fieldErrors.consent}
            />

            <Button
              type="submit"
              disabled={status === "submitting"}
            >
              {status === "submitting" ? "Отправляем..." : buttonLabel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
