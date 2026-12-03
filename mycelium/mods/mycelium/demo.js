// What the layout shows with the demo on (the palette's "Mycelium: show demo
// data"): invented agents, rooms and asks, so the layout can be shown, and its
// preview taken, without anyone's real work in it.

const program = (key, name) => ({
  key,
  name,
  icon: `icons/${key}.svg`,
  tint: false,
  tile: null,
  color: null,
  shell: false,
  agent: true,
});
const CLAUDE = program("claude", "Claude Code");
const CODEX = program("codex", "Codex");
const CURSOR = program("cursor", "Cursor");

const agent = (address, tab_name, status, prog, focused = false) => ({
  address,
  pane: `p-${address}`,
  space: "s-demo",
  space_name: "orchard",
  tab: `t-${address}`,
  tab_index: 0,
  tab_name,
  status,
  app: null,
  program: prog,
  title: tab_name,
  pane_name: null,
  seq: 0,
  pinned: false,
  focused,
});

export const DEMO_AGENTS = [
  agent("demo-1", "planner", "working", CLAUDE, true),
  agent("demo-2", "builder", "working", CODEX),
  agent("demo-3", "reviewer", "blocked", CLAUDE),
  agent("demo-4", "docs", "done", CURSOR),
  agent("demo-5", "tests", "working", CLAUDE),
  agent("demo-6", "release", "idle", CODEX),
];

export const DEMO_MYCELIUM = {
  state: "ok",
  handle: "sam",
  waiting: [
    { from: "reviewer", text: "Can the retry move behind a flag before we merge?", count: 1 },
    { from: "planner", text: "Split the import into three parts. OK to file them?", count: 1 },
    { from: "builder", text: "The staging hub needs a restart for the new index", count: 2 },
  ],
  rooms: [
    { name: "orchard", members: ["planner", "builder", "reviewer", "docs", "tests"] },
    { name: "harvest", members: ["release", "builder"] },
    { name: "seedbank", members: ["docs"] },
  ],
  at: 0,
};
