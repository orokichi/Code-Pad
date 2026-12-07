import type { Metadata } from "next";
import { decodeShare } from "@/lib/share";
import { PublishedView } from "@/components/published-view";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pad = decodeShare(slug);
  return {
    title: pad ? `${pad.name} — CodePad` : "Pad not found — CodePad",
    description: "A pad published from CodePad, the open-source HTML/CSS/JS playground.",
  };
}

export default async function PublishedPage({ params }: Props) {
  const { slug } = await params;
  const pad = decodeShare(slug);
  return <PublishedView pad={pad} slug={slug} />;
}
