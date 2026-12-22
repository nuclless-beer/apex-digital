import { Home, meta } from "@/components/site/pages";
export const dynamic = "force-dynamic";
export const generateMetadata = () => meta("uk", "home");
export default function Page() {
  return <Home locale="uk" />;
}
