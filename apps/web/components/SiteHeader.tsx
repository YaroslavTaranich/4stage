import Image from "next/image";
import Link from "next/link";
import { getSiteHeaderConfig } from "lib/site-header";

import styles from "./SiteHeader.module.css";

function isExternalLink(href: string): boolean {
  return /^https?:\/\//i.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
}

export default async function SiteHeader() {
  const config = await getSiteHeaderConfig();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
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
      </div>
    </header>
  );
}
