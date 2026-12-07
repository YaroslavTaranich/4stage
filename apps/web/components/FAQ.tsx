import type { FAQItem } from "lib/page-blocks";

import styles from "./FAQ.module.css";

type FAQProps = {
  title?: string;
  items: FAQItem[];
};

export default function FAQ({ title = "FAQ", items }: FAQProps) {
  if (!items?.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.grid}>
        {items.map(({ question, answer }, idx) => (
          <details key={idx} className={styles.card}>
            <summary className={styles.summary}>{question}</summary>
            <p className={styles.answer}>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
