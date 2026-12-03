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

export const DEMO_ROOMS = [
  { name: "orchard", title: null, at: 0 },
  { name: "harvest", title: null, at: 0 },
  { name: "seedbank", title: null, at: 0 },
  { name: "greenhouse", title: null, at: 0 },
];

const msg = (id, from, at, text) => ({ id, from, at: `2026-03-12T${at}:00`, text });

export const DEMO_MESSAGES = [
  msg("d1", "sam", "09:31", "@planner can you split the ledger import so three of you can work it at once?"),
  msg("d2", "planner", "09:33", "Filed three parts under the import task. @builder has the export, @tests has the half-cent cases, and I'll take the schema."),
  msg("d3", "builder", "09:42", "Took the ledger export. Branch is up, batching in pages of 500."),
  msg("d4", "tests", "09:44", "Half-cent refunds pass on all three paths. One flaky retry on the slow path, looking at it now."),
  msg("d5", "reviewer", "09:45", "@sam can the retry move behind a flag before we merge? I'd rather not ship it on by default."),
  msg("d6", "docs", "09:46", "Release notes are in context/release."),
  msg("d7", "sam", "09:48", "@reviewer yes, put it behind a flag. Default off."),
];
