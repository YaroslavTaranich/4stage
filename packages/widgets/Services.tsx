import Image from "next/image";
import Link from "next/link";
import Markdown from "@4stage/ui/Markdown";
import styles from "./Blocks.module.css";

export default function Services({ block }: { block: {
  title: string;
  description?: string;
  items: { title: string; text: string; image?: { url: string; alt?: string }; href?: string }[];
} }) {
  const photoCards = [2, 3].includes(block.items.length) && block.items.every((item) => item.image);
  return (
    <section className={styles.block}>
      <h2 className={styles.blockTitle}>{block.title}</h2>
      {block.description && <p className={styles.lead}>{block.description}</p>}
      {block.items.length > 0 && (
        <div className={photoCards ? `${styles.grid} ${styles.photoCards}` : styles.grid}>
          {block.items.map((item, index) => (
            <article key={`${item.title}-${index}`} className={styles.card}>
              {item.image && (
                <Image
                  src={item.image.url}
                  alt={item.image.alt ?? ""}
                  width={96}
                  height={72}
                  className={styles.cardImage}
                  unoptimized
                />
              )}
              <h3 className={styles.cardTitle}>
                {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
              </h3>
              <Markdown nested>{item.text}</Markdown>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
