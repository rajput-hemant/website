import {
  projectImageParams,
  renderProjectImage,
} from "@/flavors/press/components/og/project-card";

import { ogSize } from "@/components/og/theme";

// Image `alt` exports are static strings, so they don't name the owner.
export const alt =
  "A project's proof sheet: its name in two plates, its stamp and its inks";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return projectImageParams();
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return renderProjectImage((await params).slug);
}
