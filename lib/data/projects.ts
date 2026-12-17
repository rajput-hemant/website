import type { PROJECTS_QUERY_RESULT } from "@/sanity.types";

import { safeHref } from "@/lib/safe-href";
import { urlForImage } from "@/sanity/lib/image";

import { withSectionIds, type SectionDraft } from "./sections";
import { toDomainId, toRichText } from "./shared";
import type { Figure, Image, Project, ProjectSection } from "./types";

type ProjectResult = PROJECTS_QUERY_RESULT[number];
type ProjectImageResult = ProjectResult["image"];
type FigureResult = NonNullable<ProjectResult["figures"]>[number];

function mapProjectImage(
  image: ProjectImageResult | FigureResult
): Image | undefined {
  const asset = image?.asset;
  const dimensions = asset?.metadata?.dimensions;
  if (!image || !asset || !dimensions?.width || !dimensions.height) {
    return undefined;
  }

  const crop = image.crop;
  const visibleWidth = 1 - (crop?.left ?? 0) - (crop?.right ?? 0);
  const visibleHeight = 1 - (crop?.top ?? 0) - (crop?.bottom ?? 0);
  const lqip = asset.metadata?.lqip;

  return {
    url: urlForImage({
      asset: { _id: asset._id },
      crop: crop ?? undefined,
      hotspot: image.hotspot ?? undefined,
    }).url(),
    alt: image.alt ?? "",
    width: Math.round(dimensions.width * visibleWidth),
    height: Math.round(dimensions.height * visibleHeight),
    ...(lqip ? { blurDataUrl: lqip } : {}),
  };
}

/** Authored sections with a heading; `undefined` when there are none, so the description split applies. */
function mapSections(
  sections: ProjectResult["sections"]
): ProjectSection[] | undefined {
  const drafts: SectionDraft[] = [];
  for (const section of sections ?? []) {
    const heading = section.heading?.trim();
    if (!heading) continue;
    drafts.push({ heading, key: section._key, body: toRichText(section.body) });
  }
  return drafts.length > 0 ? withSectionIds(drafts) : undefined;
}

/** Figures with a resolvable image; `undefined` when there are none. */
function mapFigures(figures: ProjectResult["figures"]): Figure[] | undefined {
  const mapped: Figure[] = [];
  for (const figure of figures ?? []) {
    const image = mapProjectImage(figure);
    if (!image) continue;
    const caption = figure.caption?.trim();
    mapped.push(
      caption ? { id: figure._key, image, caption } : { id: figure._key, image }
    );
  }
  return mapped.length > 0 ? mapped : undefined;
}

export function mapProject(result: PROJECTS_QUERY_RESULT[number]): Project {
  const sections = mapSections(result.sections);
  const figures = mapFigures(result.figures);
  return {
    id: toDomainId(result._id, "project"),
    slug: result.slug ?? toDomainId(result._id, "project"),
    name: result.name ?? "",
    tagline: result.tagline ?? "",
    description: toRichText(result.description),
    image: mapProjectImage(result.image),
    stack: result.stack ?? [],
    github: safeHref(result.github),
    live: safeHref(result.live),
    featured: result.featured ?? false,
    status: result.status ?? "active",
    year: result.year ?? null,
    ...(sections ? { sections } : {}),
    ...(figures ? { figures } : {}),
  };
}

/** Featured first; otherwise keeps the incoming order (the query's `order`, or the fallback's array order). */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));
}
