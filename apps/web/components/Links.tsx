import Link from "next/link";
import type { RelatedPagesItem } from "lib/api";

import styles from "./Links.module.css";

type LinksProps = {
  related: RelatedPagesItem[];
};

export default function Links({ related }: LinksProps) {
  const items = related.slice(0, 6);
  if (!items.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Похожие страницы</h2>
      <div className={styles.container}>
        {items.map(({ href, title }) => (
          <Link
            key={href}
            href={href}
            className={styles.link}
          >
            {title}
          </Link>
        ))}
      </div>
    </section>
  );
}
