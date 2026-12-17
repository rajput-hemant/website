import { editionContract } from "./support/edition-contract";

// The Darkroom's light table is the shared ProjectList itself: every frame
// on the contact sheet is a link in the tab order.
editionContract("darkroom", { listSelector: "[data-project-list]" });
