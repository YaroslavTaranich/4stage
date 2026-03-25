import type { SEOSectionBlock } from "lib/api";

import styles from "./Section.module.css";

type SectionProps = {
  h2?: string;
  paragraphs?: string[];
};

export default function Section({ h2, paragraphs }: SectionProps) {
  if (!h2 && (!paragraphs || paragraphs.length === 0)) return null;

  return (
    <section className={styles.section}>
      {h2 ? <h2 className={styles.title}>{h2}</h2> : null}
      {paragraphs && paragraphs.length ? (
        <div className={styles.paragraphs}>
          {paragraphs.map((p, idx) => (
            <p key={`${idx}-${p.slice(0, 12)}`}>{p}</p>
          ))}
        </div>
      ) : null}
    </section>
  );
}

// Backward-compat export for any future direct block usage.
export type { SEOSectionBlock };
