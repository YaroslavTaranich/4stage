import Header from "@4stage/widgets/SiteHeader";
import { getSiteHeaderConfig } from "lib/site-header";

export default async function SiteHeader() {
  return <Header config={await getSiteHeaderConfig()} />;
}
