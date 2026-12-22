import base from "./playwright.config";
const url = "http://localhost:4957";
export default {
  ...base,
  testDir: "/home/user/lanes/fix-timetable/e2e",
  workers: 1,
  use: { ...base.use, baseURL: url },
  projects: (base.projects ?? []).map((p) => ({ ...p, use: { ...p.use, baseURL: url } })),
  webServer: undefined,
};
