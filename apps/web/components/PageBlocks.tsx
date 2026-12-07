import Image from "next/image";
import Link from "next/link";

import CTAForm from "components/CTAForm";
import FAQ from "components/FAQ";
import Gallery from "components/Gallery";
import Links from "components/Links";
import Section from "components/Section";
import type { HeroBlock, PageBlock } from "lib/page-blocks";

import styles from "./PageBlocks.module.css";

function Hero({ block, primary }: { block: HeroBlock; primary: boolean }) {
  const Heading = primary ? "h1" : "h2";
  return (
    <section className={styles.hero}>
      {block.eyebrow && <span className={styles.eyebrow}>{block.eyebrow}</span>}
      <Heading className={styles.title}>{block.title}</Heading>
      {block.description && <p className={styles.subtitle}>{block.description}</p>}
      {block.actions.length > 0 && (
        <div className={styles.heroActions}>
          {block.actions.map((action) => (
            <Link
              key={`${action.href}-${action.title}`}
              href={action.href}
              className={action.primary ? styles.primaryBtn : styles.secondaryBtn}
            >
              {action.title}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function renderBlock(block: PageBlock, page: string, primary: boolean) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} primary={primary} />;

    case "section":
      return <Section h2={block.h2} paragraphs={block.paragraphs} markdown={block.markdown} />;

    case "gallery":
      if (!(block.images.length || block.category || block.context || block.variant)) return null;
      return (
        <Gallery
          title={block.title}
          category={block.category}
          context={block.context}
          variant={block.variant}
          images={block.images}
        />
      );

    case "cta":
      return (
        <CTAForm
          page={page}
          intent={block.intent}
          title={block.title ?? (page === "home" ? "Заявка" : "Получить консультацию")}
          description={block.description}
          buttonLabel={block.buttonLabel}
          expanded={block.expanded}
        />
      );

    case "services":
      return (
        <section className={styles.block}>
          <h2 className={styles.blockTitle}>{block.title}</h2>
          {block.description && <p className={styles.lead}>{block.description}</p>}
          {block.items.length > 0 && (
            <div className={styles.grid}>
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
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      );

    case "stats":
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

    case "faq":
      return <FAQ title={block.title} items={block.items} />;

    case "links":
    case "proposals":
      return <Links title={block.title} related={block.links} />;

    default:
      return null;
  }
}

export default function PageBlocks({
  blocks, page, fallbackHero,
}: {
  blocks: PageBlock[];
  page: string;
  fallbackHero: HeroBlock;
}) {
  const heroIndex = blocks.findIndex((block) => block.type === "hero");
  return (
    <div className={styles.stack}>
      {heroIndex === -1 && <Hero block={fallbackHero} primary />}
      {blocks.map((block, index) => (
        <div key={`${block.type}-${index}`} className={styles.slot}>
          {renderBlock(block, page, index === heroIndex)}
        </div>
      ))}
    </div>
  );
}
