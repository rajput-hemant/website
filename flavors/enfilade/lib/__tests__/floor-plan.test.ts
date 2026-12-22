import { pages } from "@/flavors/enfilade/content";
import {
  PLAN_COLS,
  PLAN_ROWS,
  planRooms,
  roomOf,
} from "@/flavors/enfilade/lib/floor-plan";
import { describe, expect, it } from "vitest";

describe("enfilade floor plan", () => {
  it("has a room for every page, inside the sheet, none overlapping", () => {
    expect(planRooms.map((room) => room.href).sort()).toEqual(
      pages.map((page) => page.href).sort()
    );
    const taken = new Set<string>();
    for (const room of planRooms) {
      expect(room.col + room.cols - 1).toBeLessThanOrEqual(PLAN_COLS);
      expect(room.row + room.rows - 1).toBeLessThanOrEqual(PLAN_ROWS);
      for (let c = room.col; c < room.col + room.cols; c++)
        for (let r = room.row; r < room.row + room.rows; r++) {
          const cell = `${c},${r}`;
          expect(taken.has(cell), cell).toBe(false);
          taken.add(cell);
        }
    }
  });

  it("marks the room you stand in, a work inside Works", () => {
    expect(roomOf("/")?.name).toBe("Foyer");
    expect(roomOf("/projects/lipi")?.name).toBe("Works");
    expect(roomOf("/ask/page/2")?.name).toBe("Visitor book");
    expect(roomOf("/owner")).toBeNull();
  });
});
