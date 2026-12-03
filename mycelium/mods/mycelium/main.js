// The Mycelium layout's one mod. It draws four parts, picked by props().role:
//   (none)   the network band: your agents as nodes on a mycelial network
//   "brand"  the sidebar's top: the mark and the wordmark
//   "side"   the sidebar: your agents, then what Mycelium says is waiting on
//            you and who is in each room
//   "pane"   each terminal's header
//
// The Mycelium half only reads. It runs `mycelium waiting --json` and
// `mycelium --json network`, which find the hub the way the CLI always does,
// and sends nothing. With no `mycelium` on PATH, or no hub answering, the
// layout still works and the Mycelium sections say so.

import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, nextCommand, panes, props, run, setAgentOrder, setBadge, shared, setShared, spaces, theme, window } from "herdr";
import { ANCHORS } from "./anchors.js";
import { DEMO_AGENTS, DEMO_MYCELIUM } from "./demo.js";

const MOD = "mods/mycelium";
const SERIF = "Cormorant Garamond";
const POLL_MS = 30_000;
const EXEC_MS = 15_000;

/** Whether the person turned on the demo (the palette's "Mycelium: show demo data"). */
const demo = () => shared("mycelium.demo") === true;
const herd = () => (demo() ? DEMO_AGENTS : agents());
const STATUS_WORD = { working: "working", blocked: "needs you", done: "done", idle: "idle" };

const statusColor = (status) => {
  const t = theme();
  return t[status] ?? t.idle ?? t.muted;
};

const programIcon = (p, size, color) => {
  if (!p?.icon) return div().size(size);
  return p.tint ? svg(p.icon).size(size).text_color(color) : image(p.icon).size(size);
};

/** One read of Mycelium. Resolves to what the sidebar shows, never rejects. */
async function readMycelium() {
  const json = async (args) => {
    const r = await exec("mycelium", args, { timeout: EXEC_MS });
    if (r.code !== 0) throw new Error(r.stderr.trim().split("\n").pop() || `exit ${r.code}`);
    return JSON.parse(r.stdout);
  };
  try {
    const [waiting, network] = await Promise.all([json(["waiting", "--json"]), json(["--json", "network"])]);
    return {
      state: "ok",
      handle: waiting.handle ?? null,
      waiting: (waiting.items ?? []).map((i) => ({
        from: i.sender ?? "",
        text: (i.title || i.text || "").split("\n")[0],
        count: i.count ?? 1,
      })),
      rooms: (network.rooms ?? [])
        .map((r) => ({ name: r.room, members: (r.members ?? []).map((m) => m.handle) }))
        .filter((r) => r.members.length > 0)
        .sort((a, b) => b.members.length - a.members.length),
      at: Date.now(),
    };
  } catch (e) {
    const missing = /not found|No such file|ENOENT|can't start|cannot start|spawn/i.test(String(e?.message ?? e));
    return { state: missing ? "missing" : "offline", error: String(e?.message ?? e), at: Date.now() };
  }
}

export default class Mycelium extends View {
  init(_props, cx) {
    const role = props()?.role;
    // Only the sidebar reads Mycelium; the other copies read what it shares.
    if (role !== "side" || checking()) return;
    const poll = (cx, now = false) => {
      if (demo() && !now) return;
      if (window() && !window().visible) return;
      cx.spawn(async (cx) => {
        setShared("mycelium.data", await readMycelium());
        cx.notify();
      });
    };
    poll(cx);
    cx.timer.every(POLL_MS, (cx) => poll(cx));
    // The palette's "Mycelium: show demo data" turns the demo on and off.
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        if (command === "demo") {
          const on = !demo();
          setShared("mycelium.demo", on);
          if (!on) poll(cx, true);
        }
        cx.notify();
      }
    });
  }

  render() {
    const role = props()?.role;
    if (role === "brand") return this.brand();
    if (role === "side") return this.side();
    if (role === "pane") return this.pane();
    return this.network();
  }

  // ── The network band ────────────────────────────────────────────────────

  network() {
    const t = theme();
    const list = herd();
    if (!demo()) setAgentOrder(list.map((a) => a.address));
    const count = (s) => list.filter((a) => a.status === s).length;
    const waiting = this.mycelium()?.waiting?.length ?? 0;
    // Agents sit on the network's forks, left to right, as many as the band
    // is wide; the rest are in the sidebar.
    // A node and its label take about 140 by 50px, so skip forks that would
    // land on one already taken. Forks sit high and low, so nodes fill two rows.
    const width = this.size?.width ?? 1200;
    const spots = [];
    for (const [x, y] of ANCHORS) {
      if (x > width - 140) break;
      if (spots.every(([sx, sy]) => Math.abs(sx - x) >= 140 || Math.abs(sy - y) >= 55)) spots.push([x, y]);
    }
    const placed = list.slice(0, spots.length);

    return div()
      .id("myc-network")
      .relative()
      .size_full()
      .overflow_hidden()
      .bg(t.canvas)
      .on_size_change((size, cx) => {
        this.size = size;
        cx.notify();
      })
      .child(image(`${MOD}/hyphae.svg`).absolute().left(0).top(-12).w(2400).h(240))
      .child(
        v_flex()
          .absolute()
          .left(28)
          .top(26)
          .gap(4)
          .child(div().font_family(SERIF).italic().font_weight(600).text_size(34).text_color(t.foreground).child("The network"))
          .child(
            div()
              .text_size(13)
              .text_color(t.muted)
              .child(list.length === 1 ? "1 agent on it" : `${list.length} agents on it`),
          ),
      )
      .child(
        h_flex()
          .absolute()
          .right(24)
          .top(24)
          .gap(16)
          .text_size(12)
          .children(
            [
              ["working", "working"],
              ["blocked", "need you"],
              ["done", "done"],
            ].map(([s, word]) =>
              h_flex()
                .gap(6)
                .items_center()
                .child(div().size(7).rounded(4).bg(statusColor(s)))
                .child(div().text_color(t.muted).child(`${count(s)} ${word}`)),
            ),
          )
          .when(waiting > 0, (el) =>
            el.child(
              h_flex()
                .gap(6)
                .items_center()
                .px(8)
                .py(2)
                .rounded(10)
                .bg(t.selected)
                .child(div().text_color(t.accent).child(`${waiting} waiting on you`)),
            ),
          ),
      )
      .children(placed.map((a, i) => this.node(a, spots[i])));
  }

  node(a, [x, y]) {
    const t = theme();
    const color = statusColor(a.status);
    const blocked = a.status === "blocked";
    const working = a.status === "working";
    const dot = div()
      .id(`myc-dot-${a.address}`)
      .absolute()
      .left(7)
      .top(7)
      .size(10)
      .rounded(5)
      .bg(color);
    const halo = div()
      .id(`myc-halo-${a.address}`)
      .absolute()
      .left(0)
      .top(0)
      .size(24)
      .rounded(12)
      .border(1)
      .border_color(color)
      .when(working, (el) => el.loop("opacity", { from: 0.15, to: 0.9, period: 1800 }))
      .when(!working, (el) => el.opacity(blocked ? 0.9 : 0.35));
    const mark = div().relative().size(24).child(halo).child(dot);
    if (blocked) mark.id(`myc-jump-${a.address}`).loop("top", { from: 0, to: -6, period: 900 });

    return v_flex()
      .id(`myc-node-${a.address}`)
      .absolute()
      .left(x - 12)
      .top(y - 12 - 12)
      .w(140)
      .gap(5)
      .items_start()
      .cursor_pointer()
      .on_click(() => {
        if (!demo()) run("agent.focus", { terminal: a.address });
      })
      .child(mark)
      .child(
        h_flex()
          .gap(5)
          .items_center()
          .px(6)
          .py(2)
          .rounded(6)
          .bg("#0b0d12cc")
          .child(programIcon(a.program, 12, t.muted))
          .child(div().text_size(11).font_weight(500).text_color(t.foreground).truncate().child(a.tab_name))
          .when(blocked, (el) => el.child(div().text_size(11).text_color(color).child("needs you"))),
      );
  }

  // ── The sidebar ─────────────────────────────────────────────────────────

  brand() {
    const t = theme();
    // Room on the left for the window's buttons, then the mark and the name.
    return h_flex()
      .size_full()
      .pl(20)
      .pt(28)
      .gap(10)
      .items_center()
      .child(image(`${MOD}/mark.png`).size(30))
      .child(div().font_family(SERIF).italic().font_weight(600).text_size(28).text_color(t.foreground).child("mycelium"));
  }

  mycelium() {
    return demo() ? DEMO_MYCELIUM : shared("mycelium.data");
  }

  side() {
    const t = theme();
    const list = herd();
    const blocked = list.filter((a) => a.status === "blocked").length;
    if (!demo()) setBadge(blocked ? String(blocked) : null);
    const m = this.mycelium();

    return v_flex()
      .id("myc-side")
      .size_full()
      .px(12)
      .pb(12)
      .gap(18)
      .overflow_y_scrollbar()
      .child(
        this.section(
          "Agents",
          list.length,
          list.length
            ? list.map((a) => this.agentRow(a))
            : [this.quiet("No agents yet. Start one from the + in the tab bar.")],
        ),
      )
      .children(this.myceliumSections(m));
  }

  section(title, count, rows) {
    const t = theme();
    return v_flex()
      .gap(2)
      .child(
        h_flex()
          .h(26)
          .px(8)
          .gap(6)
          .items_center()
          .text_size(12)
          .font_weight(500)
          .text_color(t.muted)
          .child(div().child(title))
          .when(count !== null && count !== undefined, (el) => el.child(div().text_color(t.dim).child(String(count)))),
      )
      .children(rows);
  }

  quiet(text) {
    return div().px(8).py(4).text_size(12).text_color(theme().dim).child(text);
  }

  agentRow(a) {
    const t = theme();
    const color = statusColor(a.status);
    return h_flex()
      .id(`myc-agent-${a.address}`)
      .h(30)
      .px(8)
      .gap(9)
      .items_center()
      .rounded(6)
      .cursor_pointer()
      .when(a.focused, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (!demo()) run("agent.focus", { terminal: a.address });
      })
      .child(div().size(7).rounded(4).bg(color))
      .child(programIcon(a.program, 14, t.muted))
      .child(div().flex_1().text_size(13).text_color(t.foreground).truncate().child(a.tab_name))
      .child(div().text_size(11).text_color(a.status === "blocked" ? color : t.dim).child(STATUS_WORD[a.status] ?? a.status));
  }

  myceliumSections(m) {
    const t = theme();
    if (!m) return [this.section("Mycelium", null, [this.quiet("Reading your rooms…")])];
    if (m.state === "missing")
      return [this.section("Mycelium", null, [this.quiet("Install the mycelium CLI to see your rooms here.")])];
    if (m.state === "offline") return [this.section("Mycelium", null, [this.quiet("No hub answered.")])];

    const waiting = m.waiting.slice(0, 6).map((w, i) =>
      v_flex()
        .id(`myc-wait-${i}`)
        .px(8)
        .py(6)
        .gap(2)
        .rounded(6)
        .hover((s) => s.bg(t.hover))
        .child(div().text_size(11).text_color(t.accent).child(`@${w.from}`))
        .child(div().text_size(12).text_color(t.foreground).truncate().child(w.text)),
    );
    const rooms = m.rooms.slice(0, 8).map((r) =>
      h_flex()
        .id(`myc-room-${r.name}`)
        .h(28)
        .px(8)
        .gap(8)
        .items_center()
        .rounded(6)
        .hover((s) => s.bg(t.hover))
        .child(div().flex_1().text_size(13).text_color(t.foreground).truncate().child(r.name))
        .child(
          h_flex()
            .gap(3)
            .children(r.members.slice(0, 6).map((_, i) => div().size(5).rounded(3).bg(i % 3 === 2 ? "#b99af0" : t.accent).opacity(0.8))),
        )
        .child(div().w(18).text_size(11).text_color(t.dim).child(String(r.members.length))),
    );
    return [
      this.section("Waiting on you", m.waiting.length, waiting.length ? waiting : [this.quiet("Nothing is waiting on you.")]),
      this.section("Rooms", m.rooms.length, rooms.length ? rooms : [this.quiet("Nobody is in a room right now.")]),
    ];
  }

  // ── A terminal's header ─────────────────────────────────────────────────

  pane() {
    const t = theme();
    const p = props() ?? {};
    const pane = panes().find((x) => x.pane === p.pane);
    const status = pane?.status;
    const color = status ? statusColor(status) : t.dim;
    return h_flex()
      .size_full()
      .px(12)
      .gap(8)
      .items_center()
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border)
      .text_size(12)
      .child(programIcon(pane?.program, 14, t.muted))
      .child(div().text_color(t.foreground).font_weight(500).truncate().child(pane?.name ?? pane?.program?.name ?? "Terminal"))
      .child(div().text_color(t.dim).truncate().child(pane?.title ?? ""))
      .child(div().flex_1())
      .when(Boolean(status && status !== "unknown"), (el) =>
        el.child(
          h_flex()
            .gap(6)
            .items_center()
            .child(div().size(6).rounded(3).bg(color))
            .child(div().text_color(status === "blocked" ? color : t.muted).child(STATUS_WORD[status] ?? status)),
        ),
      );
  }
}
