import { editionContract } from "./support/edition-contract";

// The Drawing Set's projects index is the shared ProjectList (the drawing
// list) beside the plan chest, so the contract holds it to that list.
editionContract("drawing-set", { listSelector: "[data-project-list]" });
