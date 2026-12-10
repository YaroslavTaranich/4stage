import Image from "next/image";
import Link from "next/link";
import PageContainer from "@4stage/ui/PageContainer";

import styles from "./SiteHeader.module.css";

function isExternalLink(href: string): boolean {
  return /^https?:\/\//i.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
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

  return (
    <header className={styles.header}>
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

        <nav className={styles.nav}>
          {config.menuItems.map((item) =>
            (isExternalLink(item.href) ? (
              <a key={`${item.label}:${item.href}`} href={item.href} className={styles.navLink}>
                {item.label}
              </a>
            ) : (
              <Link key={`${item.label}:${item.href}`} href={item.href} className={styles.navLink}>
                {item.label}
              </Link>
            ))
          )}
        </nav>

        <a href={config.phoneHref} className={styles.phoneSlot}>
          {config.phoneText}
        </a>
      </PageContainer>
    </header>
  );
}
