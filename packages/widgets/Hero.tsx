import ActionLink from "@4stage/ui/ActionLink";

import styles from "./Blocks.module.css";

type HeroBlock = {
  title: string;
  eyebrow?: string;
  description?: string;
  actions: { href: string; title: string; primary: boolean }[];
};

export default function Hero({ block, primary }: { block: HeroBlock; primary: boolean }) {
  const Heading = primary ? "h1" : "h2";
  return (
    <section className={styles.hero}>
      {block.eyebrow && <span className={styles.eyebrow}>{block.eyebrow}</span>}
      <Heading className={styles.title}>{block.title}</Heading>
      {block.description && <p className={styles.subtitle}>{block.description}</p>}
      {block.actions.length > 0 && (
        <div className={styles.heroActions}>
          {block.actions.map((action) => (
            <ActionLink
              key={`${action.href}-${action.title}`}
              href={action.href}
              variant={action.primary ? "primary" : "secondary"}
            >
              {action.title}
            </ActionLink>
          ))}
        </div>
      )}
    </section>
  );
}
