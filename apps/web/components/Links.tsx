import Link from "next/link";
import type { PageLink } from "lib/page-blocks";

import styles from "./Links.module.css";

type LinksProps = {
  title?: string;
  related: PageLink[];
};

export default function Links({ title = "Похожие страницы", related }: LinksProps) {
  if (!related.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.container}>
        {related.map(({ href, title: label }) => (
          <Link
            key={href}
            href={href}
            className={styles.link}
          >
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}
