import { Privacy, meta } from "@/components/site/pages";
export const dynamic = "force-dynamic";
export const generateMetadata = () => meta("uk", "privacy");
export default function Page() {
  return <Privacy locale="uk" />;
}
