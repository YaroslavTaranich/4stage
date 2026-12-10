"use client";

import styles from "./FormControls.module.css";

type ConsentCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  id?: string;
  privacyPolicyHref?: string;
};

export default function ConsentCheckbox({
  checked,
  onChange,
  error,
  id = "consent",
  privacyPolicyHref = "/privacy-policy",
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
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <span>
          Я даю согласие на обработку персональных данных в соответствии с{" "}
          <a href={privacyPolicyHref} target="_blank" rel="noopener noreferrer">
            политикой конфиденциальности
          </a>
        </span>
      </label>
      {error ? (
        <p id={`${id}-error`} role="alert" className={styles.fieldError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
