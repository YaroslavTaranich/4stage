import { sealForm } from "lib/form-context";
import CTAForm from "@4stage/widgets/CTAForm";
import FAQ from "@4stage/widgets/FAQ";
import Gallery from "@4stage/widgets/Gallery";
import Links from "@4stage/widgets/Links";
import Markdown from "@4stage/ui/Markdown";
import Hero from "@4stage/widgets/Hero";
import Services from "@4stage/widgets/Services";
import Stats from "@4stage/widgets/Stats";
import ProposalForm from "components/ProposalForm";
import Section from "@4stage/widgets/Section";
import type { HeroBlock, PageBlock } from "lib/page-blocks";
import { formatStartingPrice, signOffer, type ProposalSource } from "lib/proposals";

import styles from "@4stage/widgets/Blocks.module.css";

function renderBlock(
  block: PageBlock, page: string, primary: boolean, source: ProposalSource, hasForm: boolean,
) {
  switch (block.type) {
    case "hero": {
      const actions = block.actions.map((action) => (
        hasForm && action.href === source.path ? { ...action, href: "#request" } : action
      ));
      return <Hero block={{ ...block, actions }} primary={primary} />;
    }

    case "section":
      return <Section h2={block.h2} markdown={block.markdown} />;

    case "gallery":
      return block.images.length ? <Gallery title={block.title} images={block.images} /> : null;

    case "cta":
      return (
        <CTAForm
          page={page}
          title={block.title}
          description={block.description}
          buttonLabel={block.buttonLabel}
          expanded={block.expanded}
          token={sealForm(source, block)}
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
      return <Services block={block} />;

    case "stats":
      return <Stats block={block} />;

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
  const formIndex = blocks.findIndex((block) => block.type === "cta");
  return (
    <div className={styles.stack}>
      {heroIndex === -1 && <Hero block={fallbackHero} primary />}
      {blocks.map((block, index) => (
        <div key={`${block.type}-${index}`} className={styles.slot} id={index === formIndex ? "request" : undefined}>
          {renderBlock(block, page, index === heroIndex, source, formIndex !== -1)}
        </div>
      ))}
    </div>
  );
}
