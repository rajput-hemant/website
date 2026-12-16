import { permanentRedirect } from "next/navigation";

/** This edition keeps the change log on /now, under the firmware notes. */
export default function ChangelogPage() {
  permanentRedirect("/now#log");
}
