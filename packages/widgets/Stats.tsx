import styles from "./Blocks.module.css";

export default function Stats({ block }: { block: { items: { value: string; text: string }[] } }) {
  return (
    <div className={styles.stats}>
      {block.items.map((item, index) => (
        <article key={`${item.value}-${index}`} className={styles.statCard}>
          <div className={styles.statValue}>{item.value}</div>
          <p className={styles.statText}>{item.text}</p>
        </article>
      ))}
    </div>
  );
}
