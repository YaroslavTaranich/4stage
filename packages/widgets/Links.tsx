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
      <ul className={styles.list}>
        {related.map(({ href, title: label }) => (
          <li key={href}>
            <Link href={href} className={styles.link}>{label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
