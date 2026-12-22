import Document from "@/components/site/document";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document locale="uk">{children}</Document>;
}
