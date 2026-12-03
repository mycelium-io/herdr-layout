// The Mycelium layout's one mod, laid out like the Mycelium app. It draws
// four parts, picked by props().role:
//   "bar"      the title bar: the mark, then where you are
//   "rooms"    the left rail: your rooms, then this window's agents
//   "channel"  the right panel: the open room's channel
//   "network"  the banner over the terminals: agents as nodes on mycelial art
//   "pane"     each terminal's header
//
// The Mycelium half only reads. It runs `mycelium ls --json` and
// `mycelium room messages <room> --json`, which find the hub the way the CLI
// always does, and sends nothing. With no `mycelium` on PATH, or no hub
// answering, the terminals work as usual and the Mycelium parts say why.

import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { agents, checking, exec, nextCommand, panes, props, run, setAgentOrder, setBadge, shared, setShared, theme, window } from "herdr";
import { DEMO_AGENTS, DEMO_ROOMS, DEMO_MESSAGES } from "./demo.js";
import { ANCHORS } from "./anchors.js";

const MOD = "mods/mycelium";
const SERIF = "Cormorant Garamond";
const ROOMS_MS = 60_000;
const CHANNEL_MS = 15_000;
const EXEC_MS = 15_000;
const STATUS_WORD = { working: "working", blocked: "needs you", done: "done", idle: "idle" };
// The app's monogram colors.
const TINTS = ["#5dd4e0", "#8fb4ff", "#c7a4ff", "#4fc296", "#e0b25a", "#e08fb0"];

/** Whether the person turned on the demo (the palette's "Mycelium: show demo data"). */
const demo = () => shared("mycelium.demo") === true;
const herd = () => (demo() ? DEMO_AGENTS : agents());
const roomsRead = () => (demo() ? { state: "ok", rooms: DEMO_ROOMS } : shared("mycelium.rooms"));
/** The room the channel shows: the one picked, else the most recently active. */
const openRoom = () => {
  const rooms = roomsRead()?.rooms ?? [];
  const picked = shared("mycelium.room");
  return rooms.find((r) => r.name === picked)?.name ?? rooms[0]?.name ?? null;
};

const statusColor = (status) => {
  const t = theme();
  return t[status] ?? t.idle ?? t.muted;
};
const tint = (name) => TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
const initials = (name) =>
  name
    .split(/[-_\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";
const monogram = (name, size, radius) =>
  div()
    .size(size)
    .flex_none()
    .rounded(radius)
    .bg(`${tint(name)}33`)
    .flex()
    .items_center()
    .justify_center()
    .text_size(Math.round(size * 0.42))
    .font_weight(600)
    .text_color(tint(name))
    .child(initials(name));
const programIcon = (p, size, color) => {
  if (!p?.icon) return div().size(size);
  return p.tint ? svg(p.icon).size(size).text_color(color) : image(p.icon).size(size);
};
const clock = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
/** A message as plain text: an upload becomes its name, emphasis marks go. */
const plain = (text) => {
  const s = (text ?? "")
    .replace(/!?\[\[uploads\/([^\]]+)\]\]/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
  return s.length > 700 ? `${s.slice(0, 700)}…` : s;
};

async function mycelium(args) {
  try {
    const r = await exec("mycelium", args, { timeout: EXEC_MS });
    if (r.code !== 0) return { state: "offline" };
    return { state: "ok", data: JSON.parse(r.stdout) };
  } catch (e) {
    // exec rejects when the program can't start: no mycelium on PATH.
    return { state: /timed? ?out/i.test(String(e?.message ?? e)) ? "offline" : "missing" };
  }
}

async function readRooms() {
  const r = await mycelium(["ls", "--json"]);
  if (r.state !== "ok") return { state: r.state, rooms: [] };
  const rooms = (r.data ?? [])
    .map((x) => ({ name: x.name, title: x.title ?? null, at: Date.parse(x.last_activity ?? x.created_at) || 0 }))
    .sort((a, b) => b.at - a.at);
  return { state: "ok", rooms };
}

async function readChannel(room) {
  const r = await mycelium(["room", "messages", room, "--json", "--limit", "80"]);
  if (r.state !== "ok") return { room, state: r.state, messages: [] };
  // The room's channel only: a task's thread stays in its thread, as in the app.
  const messages = (r.data?.messages ?? [])
    .filter((m) => !m.episode || m.episode.endsWith(":live"))
    .filter((m) => (m.content ?? "").trim())
    .slice(0, 40)
    .reverse()
    .map((m) => ({ id: m.id, from: m.sender_handle ?? "", at: m.created_at, text: plain(m.content) }));
  return { room, state: "ok", messages };
}

export default class Mycelium extends View {
  init(_props, cx) {
    const role = props()?.role;
    this.scroll = ScrollHandle.new();
    if (checking()) return;
    const visible = () => !window() || window().visible;

    if (role === "rooms") {
      const poll = (cx, now = false) => {
        if ((demo() && !now) || !visible()) return;
        cx.spawn(async (cx) => {
          setShared("mycelium.rooms", await readRooms());
          cx.notify();
        });
      };
      poll(cx);
      cx.timer.every(ROOMS_MS, (cx) => poll(cx));
      // The palette's "Mycelium: show demo data" turns the demo on and off.
      cx.spawn(async (cx) => {
        for (;;) {
          if ((await nextCommand()) === "demo") {
            const on = !demo();
            setShared("mycelium.demo", on);
            if (!on) poll(cx, true);
          }
          cx.notify();
        }
      });
    }

    if (role === "channel") {
      this.poll = (cx) => {
        const room = openRoom();
        if (demo() || !room || !visible() || this.loading) return;
        this.loading = room;
        cx.spawn(async (cx) => {
          const read = await readChannel(room);
          this.loading = null;
          const changed = JSON.stringify(read) !== JSON.stringify(this.channel);
          this.channel = read;
          if (changed) this.toBottom = true;
          cx.notify();
        });
      };
      cx.timer.every(CHANNEL_MS, (cx) => this.poll(cx));
      // A room picked in the rail, or the rooms' first read, is read at once
      // rather than at the next poll.
      cx.timer.every(1000, (cx) => {
        if (!demo() && openRoom() && this.channel?.room !== openRoom()) this.poll(cx);
      });
    }
  }

  render() {
    const role = props()?.role;
    if (role === "bar") return this.bar();
    if (role === "rooms") return this.rail();
    if (role === "channel") return this.channelPanel();
    if (role === "network") return this.network();
    return this.pane();
  }

  // ── The network band ────────────────────────────────────────────────────

  network() {
    const t = theme();
    const list = herd();
    const count = (s) => list.filter((a) => a.status === s).length;
    // A node and its label take about 140 by 50px, so skip forks that would
    // land on one already taken. Forks sit high and low, so nodes fill two
    // rows. Agents past the band's width are still in the rail.
    const width = this.size?.width ?? 1000;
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
      .child(image(`${MOD}/hyphae.svg`).absolute().left(0).top(-20).w(2400).h(240))
      .child(
        v_flex()
          .absolute()
          .left(26)
          .top(22)
          .gap(4)
          .child(div().font_family(SERIF).italic().font_weight(600).text_size(32).text_color(t.foreground).child("The network"))
          .child(div().text_size(13).text_color(t.muted).child(list.length === 1 ? "1 agent on it" : `${list.length} agents on it`)),
      )
      .child(
        h_flex()
          .absolute()
          .right(22)
          .top(22)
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
          ),
      )
      .children(placed.map((a, i) => this.node(a, spots[i])));
  }

  node(a, [x, y]) {
    const t = theme();
    const color = statusColor(a.status);
    const blocked = a.status === "blocked";
    const working = a.status === "working";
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
    const dot = div().absolute().left(7).top(7).size(10).rounded(5).bg(color);
    const mark = div().relative().size(24).child(halo).child(dot);
    if (blocked) mark.id(`myc-jump-${a.address}`).loop("top", { from: 0, to: -6, period: 900 });

    return v_flex()
      .id(`myc-node-${a.address}`)
      .absolute()
      .left(x - 12)
      .top(y - 20 - 12)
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

  // ── The title bar ───────────────────────────────────────────────────────

  bar() {
    const t = theme();
    const room = openRoom();
    // Room on the left for the window's buttons.
    return h_flex()
      .size_full()
      .pl(84)
      .pr(16)
      .gap(10)
      .items_center()
      .bg(t.canvas)
      .border_b(1)
      .border_color(t.border)
      .text_size(13)
      .child(image(`${MOD}/mark.png`).size(18))
      .child(div().text_color(t.muted).child("Mycelium"))
      .when(Boolean(room), (el) =>
        el.child(div().text_color(t.dim).child("/")).child(div().font_weight(500).text_color(t.foreground).child(room)),
      );
  }

  // ── The left rail ───────────────────────────────────────────────────────

  rail() {
    const t = theme();
    const list = herd();
    if (!demo()) {
      setAgentOrder(list.map((a) => a.address));
      const blocked = list.filter((a) => a.status === "blocked").length;
      setBadge(blocked ? String(blocked) : null);
    }
    return v_flex()
      .id("myc-rail")
      .size_full()
      .px(8)
      .py(8)
      .gap(16)
      .overflow_y_scrollbar()
      .child(this.roomsSection())
      .child(
        this.section(
          "Agents",
          list.length,
          list.length ? list.map((a) => this.agentRow(a)) : [this.quiet("No agents yet. Start one from the + in the tab bar.")],
        ),
      );
  }

  section(title, count, rows) {
    const t = theme();
    return v_flex()
      .gap(1)
      .child(
        h_flex()
          .h(26)
          .px(6)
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
    return div().px(6).py(4).text_size(12).text_color(theme().dim).child(text);
  }

  roomsSection() {
    const t = theme();
    const read = roomsRead();
    if (!read) return this.section("Rooms", null, [this.quiet("Reading your rooms…")]);
    if (read.state === "missing") return this.section("Rooms", null, [this.quiet("Install the mycelium CLI to see your rooms here.")]);
    if (read.state === "offline") return this.section("Rooms", null, [this.quiet("No hub answered.")]);
    const open = openRoom();
    const rows = read.rooms.slice(0, 14).map((r) => {
      const active = r.name === open;
      return h_flex()
        .id(`myc-room-${r.name}`)
        .h(30)
        .px(6)
        .gap(8)
        .items_center()
        .rounded(5)
        .cursor_pointer()
        .when(active, (el) => el.bg(t.selected))
        .hover((s) => s.bg(t.hover))
        .on_click(() => setShared("mycelium.room", r.name))
        .child(monogram(r.name, 18, 4))
        .child(
          div()
            .flex_1()
            .text_size(13)
            .truncate()
            .when(active, (el) => el.font_weight(500).text_color(t.foreground))
            .when(!active, (el) => el.text_color(t.muted))
            .child(r.name),
        );
    });
    return this.section("Rooms", read.rooms.length, rows.length ? rows : [this.quiet("No rooms yet.")]);
  }

  agentRow(a) {
    const t = theme();
    const color = statusColor(a.status);
    return h_flex()
      .id(`myc-agent-${a.address}`)
      .h(30)
      .px(6)
      .gap(8)
      .items_center()
      .rounded(5)
      .cursor_pointer()
      .when(a.focused, (el) => el.bg(t.selected))
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (!demo()) run("agent.focus", { terminal: a.address });
      })
      .child(programIcon(a.program, 16, t.muted))
      .child(div().flex_1().text_size(13).text_color(t.foreground).truncate().child(a.tab_name))
      .child(div().size(6).rounded(3).bg(color))
      .child(div().text_size(11).text_color(a.status === "blocked" ? color : t.dim).child(STATUS_WORD[a.status] ?? a.status));
  }

  // ── The channel ─────────────────────────────────────────────────────────

  channelPanel() {
    const t = theme();
    const room = openRoom();
    const read = demo() ? { room, state: "ok", messages: DEMO_MESSAGES } : this.channel?.room === room ? this.channel : null;

    let body;
    if (!room) body = this.quiet(roomsRead()?.state === "missing" ? "Install the mycelium CLI to see a room here." : "No room to show.");
    else if (!read) body = this.quiet("Reading the channel…");
    else if (read.state !== "ok") body = this.quiet(read.state === "missing" ? "Install the mycelium CLI to see a room here." : "No hub answered.");
    else if (!read.messages.length) body = this.quiet("Nothing in the channel yet.");
    else body = null;
    // New messages land at the bottom, so a new read shows the newest. The
    // request runs after this render's layout.
    if (!body && (this.toBottom || (demo() && !this.demoShown))) {
      this.scroll.scroll_to_item(read.messages.length - 1);
      this.toBottom = false;
    }
    this.demoShown = demo();

    return v_flex()
      .size_full()
      .child(
        h_flex()
          .h(34)
          .flex_none()
          .px(14)
          .gap(8)
          .items_center()
          .border_b(1)
          .border_color(t.border)
          .text_size(13)
          .child(div().font_weight(500).text_color(t.foreground).child("Channel"))
          .when(Boolean(read?.messages?.length), (el) => el.child(div().text_size(12).text_color(t.dim).child(String(read.messages.length)))),
      )
      .child(
        v_flex()
          .id("myc-messages")
          .flex_1()
          .overflow_y_scrollbar()
          .track_scroll(this.scroll)
          .px(14)
          .py(10)
          .gap(14)
          .when(Boolean(body), (el) => el.child(body))
          .when(!body, (el) => el.children(read.messages.map((m) => this.message(m)))),
      );
  }

  message(m) {
    const t = theme();
    return h_flex()
      .id(`myc-msg-${m.id}`)
      .items_start()
      .gap(10)
      .child(monogram(m.from, 26, 6))
      .child(
        v_flex()
          .flex_1()
          .min_w(0)
          .gap(2)
          .child(
            h_flex()
              .gap(8)
              .items_center()
              .child(div().text_size(13).font_weight(600).text_color(t.foreground).child(`@${m.from}`))
              .child(div().text_size(11).text_color(t.dim).child(clock(m.at))),
          )
          .child(div().w_full().text_size(13).text_color(t.muted).whitespace_normal().child(m.text)),
      );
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
