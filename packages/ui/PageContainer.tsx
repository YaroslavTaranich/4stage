import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

export default function PageContainer({ children, className }: Props) {
  const classes = ["siteContainer", className].filter(Boolean).join(" ");
  return <div className={classes}>{children}</div>;
}
