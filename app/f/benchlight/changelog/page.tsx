import { permanentRedirect } from "next/navigation";

/** This edition keeps the log on /now, under what is in the studio. */
export default function ChangelogPage() {
  permanentRedirect("/now#log");
}
