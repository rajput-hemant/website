import { editionContract } from "./support/edition-contract";

// Jacquard's index is a drawdown matrix: a real table whose row headers link
// each project, in the tab order from the first paint.
editionContract("jacquard", { listSelector: "table[data-matrix]" });
