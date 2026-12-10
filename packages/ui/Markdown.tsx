import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import styles from "./Markdown.module.css";

const ScrollableTable: NonNullable<Components["table"]> = ({ node: _node, ...props }) => (
  <div className={styles.tableScroll} role="region" aria-label="Таблица" tabIndex={0}>
    <table {...props} />
  </div>
);

const sectionHeadings: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  table: ScrollableTable,
};

const nestedHeadings: Components = {
  ...sectionHeadings,
  h1: ({ children }) => <h4>{children}</h4>,
  h2: ({ children }) => <h4>{children}</h4>,
  h3: ({ children }) => <h4>{children}</h4>,
};

export default function Markdown({ children, nested = false }: {
  children: string;
  nested?: boolean;
}) {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={nested ? nestedHeadings : sectionHeadings}
        skipHtml
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
