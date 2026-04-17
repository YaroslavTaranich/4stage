"use client";

import type { ReactNode } from "react";

import styles from "./FormControls.module.css";

type FieldProps = {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
};

export default function Field({
  label,
  required = false,
  error,
  children,
}: FieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel}>
        {label}
        {required ? <span className={styles.requiredMark}>*</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className={styles.fieldError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
