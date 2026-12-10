"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import PageContainer from "@4stage/ui/PageContainer";

import styles from "./SiteHeader.module.css";

function isPageLink(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

function normalizePath(path: string) {
  return path.replace(/\/+$/, "") || "/";
}

type HeaderConfig = {
  logoUrl: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  menuItems: { label: string; href: string }[];
  phoneText: string;
  phoneHref: string;
};

export default function SiteHeader({ config }: { config: HeaderConfig }) {
  const pathname = usePathname();
  const navigationId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const root = document.documentElement;
    const updateHeight = () => {
      root.style.setProperty("--site-header-height", `${header.offsetHeight}px`);
    };
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header);
    updateHeight();
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-header-height");
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className={styles.header}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          event.preventDefault();
          setMenuOpen(false);
          toggleRef.current?.focus();
        }
      }}
    >
      <PageContainer className={styles.inner}>
        <Link href="/" className={styles.brandLink} aria-label="На главную">
          <div className={styles.logoSlot}>
            <Image
              src={config.logoUrl}
              alt={config.logoAlt}
              width={config.logoWidth}
              height={config.logoHeight}
              className={styles.logoImage}
              priority
            />
          </div>
        </Link>

        {config.menuItems.length > 0 && (
          <>
            <button
              type="button"
              ref={toggleRef}
              className={styles.menuToggle}
              aria-label="Меню"
              aria-expanded={menuOpen}
              aria-controls={navigationId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className={styles.menuIcon} aria-hidden="true"><span /></span>
            </button>
            <nav id={navigationId} aria-label="Основная навигация" className={styles.nav} data-open={menuOpen}>
              <ul className={styles.navList}>
                {config.menuItems.map((item) => {
                  const pageLink = isPageLink(item.href);
                  const current = pageLink && !!pathname && normalizePath(item.href) === normalizePath(pathname);
                  const MenuLink = pageLink ? Link : "a";

                  return (
                    <li key={`${item.label}:${item.href}`}>
                      <MenuLink
                        href={item.href}
                        className={styles.navLink}
                        aria-current={current ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.label}
                      </MenuLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <a href={config.phoneHref} className={styles.phoneSlot}>
              {config.phoneText}
            </a>
          </>
        )}
      </PageContainer>
    </header>
  );
}
