import { RootDocument, rootMetadata } from "@/components/root-document";

export const metadata = rootMetadata("Planner");

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument module="professional">{children}</RootDocument>;
}
