import type { Metadata } from "next";
import Script from "next/script";
import SiteHeader from "components/SiteHeader";
import PageContainer from "@4stage/ui/PageContainer";
import "@4stage/ui/site.css";

export const metadata: Metadata = {
  title: { default: "4stage", template: "%s | 4stage" },
  description: "SEO landing pages MVP",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const metrikaId = process.env.YANDEX_METRIKA_ID?.trim();

  return (
    <html lang="ru">
      <body>
        <SiteHeader />
        <PageContainer className="siteContent">{children}</PageContainer>
        {metrikaId ? (
          <>
            <Script
              id="yandex-metrika-tag"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
                  m[i].l=1*new Date();
                  for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
                  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
                  (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
                  ym(${JSON.stringify(
            metrikaId
          )}, "init", { clickmap:true, trackLinks:true, accurateTrackBounce:true });
                `,
              }}
            />
            <noscript>
              <div>
                <img
                  src={`https://mc.yandex.ru/watch/${metrikaId}`}
                  hidden
                  alt=""
                />
              </div>
            </noscript>
          </>
        ) : null}
      </body>
    </html>
  );
}
