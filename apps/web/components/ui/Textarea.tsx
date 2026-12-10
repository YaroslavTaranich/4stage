"use client";

import type { TextareaHTMLAttributes } from "react";

import styles from "./FormControls.module.css";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement>;

export default function Textarea(props: Props) {
  const className = [styles.control, styles.textarea, props.className]
    .filter(Boolean)
    .join(" ");

  return <textarea {...props} className={className} />;
}
