import Image from "next/image";
import { toPlainText } from "@portabletext/toolkit";

import type { Profile } from "@/lib/data/types";
import { displayUrl } from "@/lib/url";

import { ResumeLink } from "./resume-link";

const AVATAR_SIZE = 64;

/** The page h1 is "Resume", so the name is an h2. Name, headline and contact line; the avatar takes the top-right corner only when there is one. */
export function ResumeHeader({ profile }: { profile: Profile }) {
  const [firstParagraph] = profile.bio;
  const summary = firstParagraph ? toPlainText([firstParagraph]) : null;
  const contacts = [
    { key: "location", node: profile.location },
    {
      key: "email",
      node: (
        <ResumeLink href={`mailto:${profile.email}`}>
          {profile.email}
        </ResumeLink>
      ),
    },
    ...profile.links.map((link) => ({
      key: link.url,
      node: (
        <ResumeLink
          href={link.url}
          aria-label={`${link.label}: ${displayUrl(link.url)}`}
        >
          {displayUrl(link.url)}
        </ResumeLink>
      ),
    })),
  ];

  return (
    <header>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h2 className="font-display text-[2.75rem] leading-[0.9] tracking-[-0.02em] sm:text-[3.5rem] print:text-[2.75rem]">
            {profile.name}
          </h2>
          <p className="mt-3 text-lg font-medium text-[#4b4944]">
            {profile.headline}
          </p>
        </div>
        {profile.avatar && (
          <Image
            src={profile.avatar.url}
            alt={profile.avatar.alt}
            width={AVATAR_SIZE}
            height={AVATAR_SIZE}
            placeholder={profile.avatar.blurDataUrl ? "blur" : "empty"}
            {...(profile.avatar.blurDataUrl !== undefined && {
              blurDataURL: profile.avatar.blurDataUrl,
            })}
            className="size-16 shrink-0 rounded-full object-cover grayscale"
          />
        )}
      </div>
      {/*
       * Every item carries its separator in a 1.25rem lead-in, and the list
       * is pulled left by that much inside a clipping box: a separator that
       * starts a line falls outside it, so none ever ends or starts a line.
       * The box reaches 6px past the text on every side (padding offset by
       * negative margins), so focus rings stay whole.
       */}
      <div className="-mx-1.5 mt-3.5 -mb-1.5 overflow-clip p-1.5">
        <ul className="-ml-5 flex flex-wrap gap-y-1 text-sm text-[#4b4944]">
          {contacts.map(({ key, node }) => (
            <li key={key} className="relative pl-5">
              <span
                aria-hidden
                className="absolute left-0 w-5 text-center text-[#6f6c65]"
              >
                ·
              </span>
              {node}
            </li>
          ))}
        </ul>
      </div>
      {summary && <p className="mt-6 max-w-[66ch]">{summary}</p>}
    </header>
  );
}
