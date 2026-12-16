import { permanentRedirect } from "next/navigation";

/** This edition keeps the log on /now, under what is in focus. */
export default function ChangelogPage() {
  permanentRedirect("/now#log");
}
