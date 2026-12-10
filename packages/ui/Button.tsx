"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import styles from "./FormControls.module.css";

type ButtonAppearance = {
  variant?: "primary" | "secondary";
  size?: "regular" | "compact";
};

type NativeButtonProps = ComponentProps<"button"> & { href?: never };
type NavigationButtonProps = ComponentProps<typeof Link> & { disabled?: never };
type Props = ButtonAppearance & (NativeButtonProps | NavigationButtonProps);

export default function Button({ className, variant = "primary", size = "regular", ...props }: Props) {
  const classes = [styles.button, className].filter(Boolean).join(" ");
  const appearance = { className: classes, "data-variant": variant, "data-size": size };

  if (props.href !== undefined) {
    return <Link {...props} {...appearance} />;
  }

  const { type = "button", ...buttonProps } = props;
  return <button {...buttonProps} {...appearance} type={type} />;
}
