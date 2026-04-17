import Image from "next/image";
import Link from "next/link";

import styles from "./SiteHeader.module.css";

export default function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brandLink} aria-label="На главную">
          <div className={styles.logoSlot}>
            <Image
              src="/logo_new.png"
              alt="4stage"
              width={152}
              height={38}
              className={styles.logoImage}
              priority
            />
          </div>
        </Link>

        <nav className={styles.nav}>
          <Link href="/" className={styles.navLink}>
            Главная
          </Link>
          <Link href="/arenda-zvuka" className={styles.navLink}>
            Звук
          </Link>
          <Link href="/arenda-sveta" className={styles.navLink}>
            Свет
          </Link>
          <Link href="/arenda-sceny" className={styles.navLink}>
            Сцена
          </Link>
        </nav>

        <a href="tel:+70000000000" className={styles.phoneSlot}>
          +7 (___) ___-__-__
        </a>
      </div>
    </header>
  );
}
