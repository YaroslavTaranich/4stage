import Markdown from "@4stage/ui/Markdown";

import styles from "./Section.module.css";

type SectionProps = {
  h2?: string;
  markdown?: string;
};

export default function Section({ h2, markdown }: SectionProps) {
  if (!h2 && !markdown) return null;

  return (
    <section className={styles.section}>
      {h2 ? <h2 className={styles.title}>{h2}</h2> : null}
      {markdown && <Markdown>{markdown}</Markdown>}
    </section>
  );
}
