import Image from "next/image";
import Link from "next/link";

import CTAForm from "components/CTAForm";
import FAQ from "components/FAQ";
import Gallery from "components/Gallery";
import Links from "components/Links";
import Markdown from "components/Markdown";
import ProposalForm from "components/ProposalForm";
import Section from "components/Section";
import type { HeroBlock, PageBlock } from "lib/page-blocks";
import { formatStartingPrice, signOffer, type ProposalSource } from "lib/proposals";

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

function renderBlock(
  block: PageBlock, page: string, primary: boolean, source: ProposalSource,
) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} primary={primary} />;

    case "section":
      return <Section h2={block.h2} markdown={block.markdown} />;

    case "gallery":
      return block.images.length ? <Gallery title={block.title} images={block.images} /> : null;

    case "cta":
      return (
        <CTAForm
          page={page}
          title={block.title ?? (page === "home" ? "Заявка" : "Получить консультацию")}
          description={block.description}
          buttonLabel={block.buttonLabel}
          expanded={block.expanded}
        />
      );

    case "proposalForm":
      return (
        <section className={styles.block}>
          {block.priceFromRub != null && (
            <p className={styles.lead}>{formatStartingPrice(block.priceFromRub)}</p>
          )}
          <h2 className={styles.blockTitle}>Состав комплекта</h2>
          {block.publicComposition ? (
            <Markdown>{block.publicComposition}</Markdown>
          ) : (
            <ul>
              {block.bundle.items.map((item) => (
                <li key={item.roleCode}>
                  {item.roleName}{item.quantityMode === "fixed" ? ` × ${item.baseQuantity}` : ""}
                </li>
              ))}
            </ul>
          )}
          <ProposalForm token={signOffer({ ...source, ...block })} backline={block.reviewRider} />
        </section>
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
                  <Markdown nested>{item.text}</Markdown>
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
      return <Links title={block.title} related={block.links} />;

    default:
      return null;
  }
}

export default function PageBlocks({
  blocks, page, fallbackHero, source,
}: {
  blocks: PageBlock[];
  page: string;
  fallbackHero: HeroBlock;
  source: ProposalSource;
}) {
  const heroIndex = blocks.findIndex((block) => block.type === "hero");
  return (
    <div className={styles.stack}>
      {heroIndex === -1 && <Hero block={fallbackHero} primary />}
      {blocks.map((block, index) => (
        <div key={`${block.type}-${index}`} className={styles.slot}>
          {renderBlock(block, page, index === heroIndex, source)}
        </div>
      ))}
    </div>
  );
}
