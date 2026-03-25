"use client";

import type { ButtonHTMLAttributes } from "react";

import styles from "./FormControls.module.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement>;

export default function Button(props: Props) {
  const className = [styles.button, props.className].filter(Boolean).join(" ");

  return <button {...props} className={className} />;
}
