"use client";

import type { InputHTMLAttributes } from "react";

import styles from "./FormControls.module.css";

type Props = InputHTMLAttributes<HTMLInputElement>;

export default function Input(props: Props) {
  const className = [styles.control, styles.input, props.className]
    .filter(Boolean)
    .join(" ");

  return <input {...props} className={className} />;
}
