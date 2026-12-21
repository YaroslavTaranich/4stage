"use client";

import { useId, useRef, useState, type FormEvent } from "react";

import { postLead, useLeadSession } from "@4stage/widgets/leadSession";
import LeadCooldown, { useLeadCooldown } from "@4stage/widgets/LeadCooldown";
import Button from "@4stage/ui/Button";
import ConsentCheckbox from "@4stage/ui/ConsentCheckbox";

import styles from "./ProposalForm.module.css";

export default function ProposalForm({ token, backline }: { token: string; backline: boolean }) {
  useLeadSession();
  const cooldown = useLeadCooldown();
  const consentId = useId();
  const headingId = useId();
  const delivery = useRef<string | null>(null);
  const sending = useRef(false);
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || cooldown.seconds) return;
    if (!delivery.current) {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const hasRiderDetails = ["performer", "description", "rider"].some(
        (key) => String(values[key] ?? "").trim()
      );
      if (backline && !hasRiderDetails) {
        setError("Укажите группу, опишите выступление или добавьте райдер.");
        return;
      }

      delivery.current = JSON.stringify({
        ...values,
        token,
        requestId: crypto.randomUUID(),
        consent,
        durationDays: Number(values.durationDays),
        guests: values.guests ? Number(values.guests) : undefined,
      });
    }
    sending.current = true;
    setPending(true);
    setError("");

    try {
      const response = await postLead("/api/proposal-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: delivery.current,
      });
      if (response.status === 429 && cooldown.pause(response)) {
        if (!retrying) delivery.current = null;
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        const rejected = [400, 409, 413].includes(response.status) ||
          (response.status === 429 && !retrying);
        if (rejected) delivery.current = null;
        setRetrying(!rejected);
        setError(result.error || "Не удалось отправить заявку. Повторите отправку.");
      } else {
        setComplete(true);
      }
    } catch {
      setRetrying(true);
      setError("Не удалось подтвердить приём заявки. Повторите отправку.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <section className={styles.formSection} aria-labelledby={headingId}>
      <h2 id={headingId}>Оставить заявку</h2>
      {complete ? <p role="status">Заявка принята. Мы свяжемся с вами для уточнения деталей.</p> : (
        <form onSubmit={submit}>
          <fieldset disabled={pending || retrying} className={styles.fields}>
            <label>Имя<input name="customerName" autoComplete="name" required maxLength={500} /></label>
            <label>Телефон<input name="phone" type="tel" autoComplete="tel" required maxLength={500} /></label>
            <label>Эл. почта<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
            <label>Дата мероприятия<input name="eventDate" type="date" /></label>
            <label>Площадка<input name="venue" maxLength={500} /></label>
            {!backline && <label>Число гостей<input name="guests" type="number" min="1" max="1000000" /></label>}
            <label>Длительность, дней<input name="durationDays" type="number" min="1" max="365" defaultValue="1" required /></label>
            {backline && <label>Название группы<input name="performer" maxLength={500} /></label>}
            <label className={styles.full}>
              {backline ? "Описание выступления" : "Описание мероприятия"}
              <textarea name="description" rows={3} maxLength={10000} required={!backline} />
            </label>
            <label className={styles.full}>Комментарий<textarea name="comment" rows={3} maxLength={10000} /></label>
            {backline && (
              <label className={styles.full}>
                Райдер текстом или ссылкой<textarea name="rider" rows={3} maxLength={10000} />
              </label>
            )}
            <div className={styles.full}>
              <ConsentCheckbox id={consentId} checked={consent} onChange={setConsent} />
            </div>
          </fieldset>
          {cooldown.seconds > 0 && (
            <div className={styles.submit}>
              <LeadCooldown seconds={cooldown.seconds} />
            </div>
          )}
          <Button type="submit" className={styles.submit} disabled={pending || cooldown.seconds > 0}>
            {pending ? "Отправляем…" : "Отправить заявку"}
          </Button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}
