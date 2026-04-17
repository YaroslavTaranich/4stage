import Link from "next/link";

import CTAForm from "components/CTAForm";

import styles from "./page.module.css";

export default function HomePage() {
  return (
    <main className={styles.root}>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Технический продакшн</span>
        <h1 className={styles.title}>4STAGE - оборудование и команда для мероприятий</h1>
        <p className={styles.subtitle}>
          Помогаем провести событие без технических сбоев: звук, свет и сцена под ключ.
          Работаем прозрачно, быстро отвечаем и подбираем решение под бюджет площадки.
        </p>
        <div className={styles.heroActions}>
          <Link href="/arenda-zvuka" className={styles.primaryBtn}>
            Аренда звука
          </Link>
          <Link href="/arenda-sveta" className={styles.secondaryBtn}>
            Аренда света
          </Link>
          <Link href="/arenda-sceny" className={styles.secondaryBtn}>
            Аренда сцены
          </Link>
        </div>
      </section>

      <section className={styles.stats}>
        <article className={styles.statCard}>
          <div className={styles.statValue}>10+ лет</div>
          <p className={styles.statText}>Работы на площадках Москвы и области</p>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statValue}>300+</div>
          <p className={styles.statText}>Мероприятий в год: свадьбы, корпоративы, концерты</p>
        </article>
        <article className={styles.statCard}>
          <div className={styles.statValue}>24/7</div>
          <p className={styles.statText}>Поддержка менеджера до и во время события</p>
        </article>
      </section>

      <section className={styles.block}>
        <h2 className={styles.blockTitle}>Чем мы занимаемся</h2>
        <p className={styles.lead}>
          4STAGE обеспечивает полный технический блок мероприятия: от первичной консультации до
          демонтажа после финала программы.
        </p>
        <div className={styles.grid}>
          <article className={styles.card}>
            <h3 className={styles.cardTitle}>Звук</h3>
            <p>
              Акустические системы, микрофоны, пульты и настройка под формат события и акустику
              площадки.
            </p>
          </article>
          <article className={styles.card}>
            <h3 className={styles.cardTitle}>Свет</h3>
            <p>
              Световые сцены для церемонии, банкета и шоу-программы: от архитектурной подсветки до
              динамических эффектов.
            </p>
          </article>
          <article className={styles.card}>
            <h3 className={styles.cardTitle}>Продакшн</h3>
            <p>
              Доставка, монтаж, техподдержка на площадке и аккуратный демонтаж без нагрузки на вашу
              команду.
            </p>
          </article>
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.blockTitle}>Рассчитать смету</h2>
        <p className={styles.lead}>
          Опишите мероприятие максимально подробно, и мы подготовим предложение по оборудованию и
          стоимости.
        </p>
        <div style={{ marginTop: 14 }}>
          <CTAForm
            page="home"
            intent="estimate"
            title="Заявка на расчет"
            expanded
          />
        </div>
      </section>
    </main>
  );
}
