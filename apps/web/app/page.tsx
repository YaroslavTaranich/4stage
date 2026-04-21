import Link from "next/link";

import CTAForm from "components/CTAForm";
import Gallery from "components/Gallery";
import { getHomePageData } from "lib/home-page";

import styles from "./page.module.css";

export default async function HomePage() {
  const homePage = await getHomePageData();

  return (
    <main className={styles.root}>
      {homePage.blocks.map((block, idx) => {
        if (block.type === "hero") {
          return (
            <section key={`hero-${idx}`} className={styles.hero}>
              {block.eyebrow ? <span className={styles.eyebrow}>{block.eyebrow}</span> : null}
              <h1 className={styles.title}>{block.title}</h1>
              {block.description ? <p className={styles.subtitle}>{block.description}</p> : null}
              {block.actions.length ? (
                <div className={styles.heroActions}>
                  {block.actions.map((action) => (
                    <Link
                      key={`${action.href}-${action.label}`}
                      href={action.href}
                      className={action.style === "primary" ? styles.primaryBtn : styles.secondaryBtn}
                    >
                      {action.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </section>
          );
        }

        if (block.type === "gallery") {
          return (
            <Gallery
              key={`gallery-${idx}`}
              title={block.title}
              category={block.category}
              context={block.context}
              variant={block.variant}
              images={block.images}
            />
          );
        }

        if (block.type === "cta") {
          return (
            <section key={`cta-${idx}`} className={styles.block}>
              {block.title ? <h2 className={styles.blockTitle}>{block.title}</h2> : null}
              {block.description ? <p className={styles.lead}>{block.description}</p> : null}
              <div style={{ marginTop: 14 }}>
                <CTAForm
                  page="home"
                  intent={block.intent ?? "estimate"}
                  title={block.title ?? "Заявка"}
                  expanded={block.formVariant === "extended"}
                />
              </div>
            </section>
          );
        }

        if (block.type === "services") {
          return (
            <section key={`services-${idx}`} className={styles.block}>
              <h2 className={styles.blockTitle}>{block.title}</h2>
              {block.description ? <p className={styles.lead}>{block.description}</p> : null}
              {block.items.length ? (
                <div className={styles.grid}>
                  {block.items.map((item) => (
                    <article key={`${item.title}-${item.text.slice(0, 20)}`} className={styles.card}>
                      <h3 className={styles.cardTitle}>{item.title}</h3>
                      <p>{item.text}</p>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          );
        }

        if (block.type === "stats") {
          return (
            <section key={`stats-${idx}`} className={styles.stats}>
              {block.items.map((item) => (
                <article key={`${item.value}-${item.text.slice(0, 20)}`} className={styles.statCard}>
                  <div className={styles.statValue}>{item.value}</div>
                  <p className={styles.statText}>{item.text}</p>
                </article>
              ))}
            </section>
          );
        }

        return null;
      })}
    </main>
  );
}
