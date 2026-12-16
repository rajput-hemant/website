import { permanentRedirect } from "next/navigation";

/** This edition keeps the log on /now, as the studio diary. */
export default function ChangelogPage() {
  permanentRedirect("/now#log");
}
