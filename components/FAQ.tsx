import type { SEOFAQItem } from "lib/api";

import styles from "./FAQ.module.css";

type FAQProps = {
  items: SEOFAQItem[];
};

export default function FAQ({ items }: FAQProps) {
  if (!items?.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>FAQ</h2>
      <div className={styles.grid}>
        {items.map((item, idx) => {
          const question =
            typeof item.question === "string"
              ? item.question
              : typeof item.q === "string"
                ? item.q
                : "";
          const answer =
            typeof item.answer === "string"
              ? item.answer
              : typeof item.a === "string"
                ? item.a
                : "";

          if (!question && !answer) return null;

          return (
            <details key={idx} className={styles.card}>
              <summary className={styles.summary}>
                {question || `Вопрос ${idx + 1}`}
              </summary>
              <p className={styles.answer}>{answer}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}

