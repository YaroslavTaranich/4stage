"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import styles from "./CTAForm.module.css";

type CTAFormProps = {
  page: string;
  intent?: string;
  title?: string;
  variant?: string;
};

export default function CTAForm({
  page,
  intent,
  title,
}: CTAFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const normalizedPhone = phone.replace(/[^\d+]/g, "");
    if (!name.trim()) {
      setError("Введите имя.");
      return;
    }
    if (!normalizedPhone.trim()) {
      setError("Введите телефон.");
      return;
    }

    setStatus("submitting");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: normalizedPhone,
          page,
          intent: intent ?? "estimate",
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        setError(text || "Не удалось отправить заявку. Попробуйте позже.");
        setStatus("idle");
        return;
      }

      setStatus("success");
      setName("");
      setPhone("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось отправить заявку."
      );
      setStatus("idle");
    }
  }

  return (
    <section
      aria-label="CTA form"
      className={styles.wrapper}
    >
      {title ? <h3 className={styles.title}>{title}</h3> : null}
      {status === "success" ? (
        <p className={styles.successText}>
          Заявка отправлена. Мы свяжемся с вами.
        </p>
      ) : (
        <form onSubmit={onSubmit}>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label>
                <span className={styles.labelHint}>
                  Имя
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например, Иван"
                  autoComplete="name"
                  required
                  className={styles.input}
                />
              </label>
            </div>

            <div className={styles.field}>
              <label>
                <span className={styles.labelHint}>
                  Телефон
                </span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+7 999 123-45-67"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  className={styles.input}
                />
              </label>
            </div>

            {error ? (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={status === "submitting"}
              className={styles.submitButton}
            >
              {status === "submitting" ? "Отправляем..." : "Оставить заявку"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

