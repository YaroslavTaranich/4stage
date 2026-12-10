import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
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

function PageExample({ kind, emptyMenu = false }: { kind: "home" | "bundle" | "policy"; emptyMenu?: boolean }) {
  const menuItems = kind === "policy" ? [
    { label: "Главная", href: pageStoryLinks.home },
    { label: "Политика конфиденциальности", href: "#policy" },
  ] : [
    ...header.menuItems,
    ...(kind === "home" ? [{ label: "Услуги", href: "#services" }] : []),
    { label: "Вопросы и ответы", href: "#faq" },
  ];

  return (
    <>
      <SiteHeader config={{ ...header, menuItems: emptyMenu ? [] : menuItems }} />
      <PageContainer className="siteContent">
        {kind === "policy" ? <div id="policy"><PrivacyPolicyPage /></div> : (
          <main>
            {kind === "bundle" && <Breadcrumbs items={[{ title: "Звук", href: "#equipment" }]} currentTitle="Звук на свадьбу" />}
            <div className={styles.stack}>
              <Hero block={kind === "home" ? hero : { ...hero, title: "Звук на свадьбу", eyebrow: "Комплект" }} primary />
              <div id="equipment"><Section h2="Состав комплекта" markdown={composition} /></div>
              {kind === "home" && <div id="services"><Services block={services} /></div>}
              <Gallery title="Галерея" images={images} />
              <Stats block={stats} />
              <div id="faq"><FAQ items={faq} /></div>
              <Links related={kind === "home" ? links : links.slice(0, 1)} />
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

export const EmptyNavigation: StoryObj<typeof PageExample> = {
  name: "Шапка без меню",
  args: { kind: "home", emptyMenu: true },
};

export const WideNavigation: StoryObj<typeof PageExample> = {
  name: "Навигация · 1280 px",
  args: { kind: "home" },
  globals: { viewport: { value: "1280-800", isRotated: false } },
  parameters: { nextjs: { navigation: { pathname: "/" } } },
};

export const MobileNavigation: StoryObj<typeof PageExample> = {
  name: "Навигация · 320 px",
  args: { kind: "home" },
  globals: { viewport: { value: "320-700", isRotated: false } },
  parameters: { nextjs: { navigation: { pathname: "/" } } },
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    const menu = canvas.getByRole("button", { name: "Меню" });

    await userEvent.click(menu);
    const nav = canvas.getByRole("navigation", { name: "Основная навигация" });
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(within(nav).getByRole("link", { name: "Главная" })).toHaveAttribute("aria-current", "page");
    await expect(within(nav).getByRole("link", { name: "Вопросы и ответы" })).toHaveAttribute("href", "#faq");
    await expect(canvasElement.querySelector("#faq")).toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard("{Escape}");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveFocus();
  },
};
