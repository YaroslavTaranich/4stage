import Link from "next/link";
type PageLink = { href: string; title: string };

import labels from "./labels.json";
import styles from "./Links.module.css";

type LinksProps = {
  title?: string;
  related: PageLink[];
};

export default function Links({ title = labels.links, related }: LinksProps) {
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
