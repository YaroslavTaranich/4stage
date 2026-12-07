import PageBlocks from "components/PageBlocks";
import { getHomePageData } from "lib/home-page";

export default async function HomePage() {
  const { blocks } = await getHomePageData();
  return (
    <main>
      <PageBlocks
        blocks={blocks}
        page="home"
        fallbackHero={{ type: "hero", title: "4stage", actions: [] }}
      />
    </main>
  );
}
