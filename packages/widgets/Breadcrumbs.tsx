import Link from "next/link";

import styles from "./Breadcrumbs.module.css";

type Props = {
  items: { title: string; href?: string }[];
  currentTitle: string;
};

export default function Breadcrumbs({ items, currentTitle }: Props) {
  return (
    <nav className={styles.breadcrumbs} aria-label="Хлебные крошки">
      <ol>
        <li><Link href="/">Главная</Link></li>
        {items.map((crumb, index) => (
          <li key={`${index}-${crumb.title}`}>
            <span aria-hidden="true">/</span>
            {crumb.href ? <Link href={crumb.href}>{crumb.title}</Link> : crumb.title}
          </li>
        ))}
        <li>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{currentTitle}</span>
        </li>
      </ol>
    </nav>
  );
}
