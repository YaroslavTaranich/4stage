"use client";

import type { ReactNode } from "react";

import styles from "./FormControls.module.css";

type FieldProps = {
  label: string;
  required?: boolean;
  error?: string;
  errorId?: string;
  children: ReactNode;
};

export default function Field({
  label,
  required = false,
  error,
  errorId,
  children,
}: FieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>
          {label}
          {required ? <span className={styles.requiredMark} aria-hidden="true">*</span> : null}
        </span>
        {children}
      </label>
      {error ? (
        <p id={errorId} role="alert" className={styles.fieldError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
