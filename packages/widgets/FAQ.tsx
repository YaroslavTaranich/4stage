import { useId } from "react";
import Markdown from "@4stage/ui/Markdown";

import labels from "./labels.json";
import styles from "./FAQ.module.css";

type FAQItem = { question: string; answer: string };

type FAQProps = {
  title?: string;
  items: FAQItem[];
};

export default function FAQ({ title = labels.faq, items }: FAQProps) {
  const groupName = useId();
  if (!items?.length) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      <div>
        {items.map(({ question, answer }, idx) => (
          <details key={idx} name={groupName} className={styles.item}>
            <summary className={styles.summary}>
              <span className={styles.indicator} aria-hidden="true" />
              <span>{question}</span>
            </summary>
            <div className={styles.answer}>
              <div className={styles.answerText}>
                <Markdown nested>{answer}</Markdown>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
