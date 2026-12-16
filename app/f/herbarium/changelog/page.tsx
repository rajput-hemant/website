import { permanentRedirect } from "next/navigation";

/** This edition keeps the log on /now, as the accessions log. */
export default function ChangelogPage() {
  permanentRedirect("/now#log");
}
