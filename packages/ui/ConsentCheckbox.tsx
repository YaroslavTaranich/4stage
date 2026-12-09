"use client";

import Link from "next/link";

import styles from "./FormControls.module.css";

type ConsentCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  id?: string;
};

export default function ConsentCheckbox({
  checked,
  onChange,
  error,
  id = "consent",
}: ConsentCheckboxProps) {
  return (
    <div className={styles.checkboxField}>
      <label htmlFor={id} className={styles.checkboxLabel}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          required
          aria-invalid={error ? "true" : "false"}
        />
        <span>
          Я даю согласие на обработку персональных данных в соответствии с{" "}
          <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer">
            политикой конфиденциальности
          </Link>
        </span>
      </label>
      {error ? (
        <p role="alert" className={styles.fieldError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
