import Markdown from "@4stage/ui/Markdown";
type FAQItem = { question: string; answer: string };

import labels from "./labels.json";
import styles from "./FAQ.module.css";

type FAQProps = {
  title?: string;
  items: FAQItem[];
};

export default function FAQ({ title = labels.faq, items }: FAQProps) {
  if (!items?.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.grid}>
        {items.map(({ question, answer }, idx) => (
          <details key={idx} className={styles.card}>
            <summary className={styles.summary}>{question}</summary>
            <div className={styles.answer}>
              <Markdown nested>{answer}</Markdown>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
