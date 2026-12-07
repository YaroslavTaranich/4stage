import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import styles from "./Section.module.css";

type SectionProps = {
  h2?: string;
  paragraphs?: string[];
  markdown?: string;
};

const markdownComponents: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
};

export default function Section({ h2, paragraphs, markdown }: SectionProps) {
  if (!h2 && !markdown && !paragraphs?.length) return null;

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
      {markdown && (
        <div className={styles.markdown}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
            skipHtml
          >
            {markdown}
          </ReactMarkdown>
        </div>
      )}
    </section>
  );
}
