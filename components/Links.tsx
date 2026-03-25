import Link from "next/link";

import styles from "./Links.module.css";

type RelatedItem = string | { slug: string; title?: string };

type LinksProps = {
  related: RelatedItem[];
};

export default function Links({ related }: LinksProps) {
  const items = related.slice(0, 6);
  if (!items.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Похожие страницы</h2>
      <div className={styles.container}>
        {items.map((item, idx) => {
          const slug = typeof item === "string" ? item : item.slug;
          const title =
            typeof item === "string" ? item : item.title ?? item.slug;

          if (!slug || typeof slug !== "string") return null;

          return (
            <Link
              key={`${idx}-${slug}`}
              href={`/${encodeURIComponent(slug)}`}
              className={styles.link}
            >
              {title}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

