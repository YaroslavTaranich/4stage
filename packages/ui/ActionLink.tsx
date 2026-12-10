import Link from "next/link";
import type { ComponentProps } from "react";

import styles from "./FormControls.module.css";

type Props = ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary";
};

export default function ActionLink({ className, variant = "primary", ...props }: Props) {
  const classes = [
    styles.button,
    styles.actionLink,
    variant === "secondary" ? styles.secondary : undefined,
    className,
  ].filter(Boolean).join(" ");

  return <Link {...props} className={classes} />;
}
