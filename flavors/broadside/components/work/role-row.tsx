import Link from "next/link";
import { roleYears } from "@/flavors/broadside/lib/career";

import type { Experience } from "@/lib/data/types";

/** One role in the home index: the years, the company set large, the title. It opens the role on the experience page. */
export function RoleRow({ role }: { role: Experience }) {
  return (
    <li>
      <Link
        href={`/work#${role.id}`}
        data-cursor="Read"
        className="row group grid items-baseline gap-x-6 gap-y-1 border-t border-line-strong py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
      >
        <span className="meta">{roleYears(role)}</span>
        <h3 className="row-title text-h3 [overflow-wrap:anywhere]">
          {role.company}
        </h3>
        <span className="text-soft sm:text-right">{role.title}</span>
      </Link>
    </li>
  );
}
