import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PageContainer from "@4stage/ui/PageContainer";
import Breadcrumbs from "@4stage/widgets/Breadcrumbs";
import CTAForm from "@4stage/widgets/CTAForm";
import FAQ from "@4stage/widgets/FAQ";
import Gallery from "@4stage/widgets/Gallery";
import Hero from "@4stage/widgets/Hero";
import Links from "@4stage/widgets/Links";
import Section from "@4stage/widgets/Section";
import Services from "@4stage/widgets/Services";
import SiteHeader from "@4stage/widgets/SiteHeader";
import Stats from "@4stage/widgets/Stats";

import styles from "@4stage/widgets/Blocks.module.css";
import PrivacyPolicyPage from "../../web/app/privacy-policy/page";
import { composition, faq, header, hero, images, links, pageStoryLinks, services, stats, submitDemoLead } from "./fixtures";

function PageExample({ kind }: { kind: "home" | "bundle" | "policy" }) {
  return (
    <>
      <SiteHeader config={header} />
      <PageContainer className="siteContent">
        {kind === "policy" ? <PrivacyPolicyPage /> : (
          <main>
            {kind === "bundle" && <Breadcrumbs items={[{ title: "Звук", href: "#equipment" }]} currentTitle="Звук на свадьбу" />}
            <div className={styles.stack}>
              <Hero block={kind === "home" ? hero : { ...hero, title: "Звук на свадьбу", eyebrow: "Комплект" }} primary />
              <div id="equipment"><Section h2="Состав комплекта" markdown={composition} /></div>
              {kind === "home" && <Services block={services} />}
              <Gallery title="Галерея" images={images} />
              <Stats block={stats} />
              <FAQ items={faq} />
              <Links related={links} />
              <div id="request"><CTAForm expanded={kind === "bundle"} page="demo" submitLead={submitDemoLead} privacyPolicyHref={pageStoryLinks.policy} /></div>
            </div>
          </main>
        )}
      </PageContainer>
    </>
  );
}

export default {
  title: "Страницы/Лейаут",
  component: PageExample,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof PageExample>;

export const Home: StoryObj<typeof PageExample> = { args: { kind: "home" } };
export const Bundle: StoryObj<typeof PageExample> = { args: { kind: "bundle" } };
export const Policy: StoryObj<typeof PageExample> = { args: { kind: "policy" } };
