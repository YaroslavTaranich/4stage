import Image from "next/image";
import Button from "@4stage/ui/Button";

import styles from "./Blocks.module.css";

type HeroBlock = {
  title: string;
  image?: { url: string; alt?: string };
  eyebrow?: string;
  description?: string;
  actions: { href: string; title: string; primary: boolean }[];
};

export default function Hero({ block, primary }: { block: HeroBlock; primary: boolean }) {
  const Heading = primary ? "h1" : "h2";
  return (
    <section className={block.image ? `${styles.hero} ${styles.photoHero}` : styles.hero}>
      <div>
        {block.eyebrow && <span className={styles.eyebrow}>{block.eyebrow}</span>}
        <Heading className={styles.title}>{block.title}</Heading>
        {block.description && <p className={styles.subtitle}>{block.description}</p>}
        {block.actions.length > 0 && (
          <div className={styles.heroActions}>
            {block.actions.map((action) => (
              <Button
                key={`${action.href}-${action.title}`}
                href={action.href}
                variant={action.primary ? "primary" : "secondary"}
              >
                {action.title}
              </Button>
            ))}
          </div>
        )}
      </div>
      {block.image && (
        <div className={styles.heroPhoto}>
          <Image src={block.image.url} alt={block.image.alt ?? ""} fill priority={primary} unoptimized />
        </div>
      )}
    </section>
  );
}
