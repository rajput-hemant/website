import { notFound } from "next/navigation";
import { notInService } from "@/flavors/timetable/lib/not-in-service";

export const metadata = notInService;

/** Any path the proxy sends here that this edition doesn't have: its own 404. */
export default function MissingPage() {
  notFound();
}
