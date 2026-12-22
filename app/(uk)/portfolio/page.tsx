import { Works, meta } from "@/components/site/pages";
export const dynamic = "force-dynamic";
export const generateMetadata = () => meta("uk", "portfolio");
export default function Page() {
  return <Works locale="uk" />;
}
