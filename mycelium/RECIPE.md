# Mycelium

Your agents as glowing nodes on a mycelial network, in the night colors of
[Mycelium](https://github.com/mycelium-io/mycelium). A working agent pulses,
one that needs you bounces, and the sidebar lists your agents. If you use
Mycelium, the sidebar also shows what's waiting on you and who is in each room.

![Mycelium](preview.png)

This file is the brief: enough to build the layout from an empty folder. The
files next to it are one build of it.

## What you see

Two columns, filling the window with no title bar:

1. **The sidebar**, 272px (drag between 220 and 420), on `#11141a`.
   - At the top, 76px, the glass "m" mark (30px) and "mycelium" in Cormorant
     Garamond SemiBold Italic, 28px. It leaves room on the left for the
     window's buttons, and dragging it moves the window.
   - **Agents** with a count: one 30px row per agent. A status dot, the
     program's icon, the tab name, and the status on the right ("needs you" in
     amber for blocked). The focused agent's row is tinted cyan.
   - **Waiting on you** with a count: up to six of what Mycelium says is
     waiting on you. Who asked (`@handle`, in cyan) over the first line of what
     they said.
   - **Rooms** with a count: up to eight rooms that have someone in them, most
     people first. Each row shows the room's name, a small dot for each member
     (up to six, every third one violet) and the count.
2. **The work column**, the rest:
   - **The network**, 216px. Grown mycelial hyphae in cyan (`#5dd4e0`) and
     violet (`#b99af0`) on a night gradient (`#0e1118` to `#0b0d12`). Top left,
     "The network" in Cormorant Garamond italic, 34px, with "6 agents on it"
     under it. Top right, counts with dots: working, need you, done, and an
     "N waiting on you" pill when Mycelium has something for you. Each agent is
     a node on a fork of the network: a 10px dot inside a 24px ring in its
     status color, and under it a small dark label with the program icon and
     the tab name. Dragging the band moves the window.
   - Herdr's own **tab bar** (`tabs`), 34px.
   - **The terminals** of the active tab on `#0b0d12`. Each pane is a card
     (`#13171e`, radius 8, 1px border, a cyan border when focused) with a 30px
     header: the program icon, the pane's name, its title in grey, and its
     status on the right.

Colors are the Mycelium docs' dark palette: text `#eaecef`, secondary
`#a9afb7`, borders `#ffffff14`, accent cyan `#5dd4e0`, and status colors
working `#5dd4e0`, needs you `#e0b25a`, done `#4fc296`, idle `#7c848d`. The
panels use IBM Plex Sans, the terminals Geist Mono 13.

## How it behaves

| Status | Node | Sidebar |
| --- | --- | --- |
| working | cyan, its ring pulses (1.8s) | "working" |
| blocked | amber, bounces 6px (0.9s), "needs you" beside its name | "needs you" in amber |
| done | green, ring steady | "done" |
| idle | grey, ring faint | "idle" |

- Clicking a node or an agent row focuses that agent: its space and tab
  become active, so its terminals fill the work column.
- The app's next-agent keys walk the agents in the order the band shows them.
- The Dock icon shows how many agents need you.
- The Mycelium sections read again every 30 seconds while the window is
  shown. Rows there don't click through.
- The command palette's **Mycelium: show demo data** swaps in invented agents,
  asks and rooms, and turns them off again. The preview was taken with it on.

## Built from

- **The layout** (`layouts/mycelium.json`): a root `row` with
  `"titlebar": "none"`, `traffic_lights: [18, 22]`, `theme: "graphite"`
  overridden by `colors`, `ui_font: "IBM Plex Sans"` and `font: "Geist Mono"`.
  Children:
  - a `column` (`myc-side`, 272px) holding a `block` with the mod and
    `props: { role: "brand" }` (76px, `window_drag`) and a `block` with
    `role: "side"`;
  - a `column` (`myc-work`, not resizable) holding a `block` with the mod and
    no role (216px, `window_drag`), a `block` with the shipped `tabs` mod
    (34px), and a `block` with `content: { tab: "active", pane: { … } }` whose
    `pane.header` is the mod with `role: "pane"`.
- **One mod** (`mods/mycelium/`), picked by `props().role`:
  - `main.js`, every part;
  - `anchors.js`, where nodes may sit;
  - `demo.js`, the invented data;
  - `hyphae.svg`, the network (2400 by 240);
  - `mark.png`, the mark;
  - `fonts/`, IBM Plex Sans (Regular, Medium, SemiBold) and Cormorant Garamond
    SemiBold Italic, with their OFL licenses.
- **Herdr data:** `agents()`, `panes()` and `theme()` (status colors come from
  the layout's `working`, `blocked`, `done` and `idle`).
- **Herdr commands:** `run("agent.focus", { terminal })`, `setAgentOrder`,
  `setBadge`, and `shared`/`setShared` to hand the Mycelium read from the
  sidebar to the band. `mod.json` adds the palette entry, which the sidebar
  hears with `nextCommand()`.
- **Mycelium data:** the sidebar runs `mycelium waiting --json` and
  `mycelium --json network` with `exec` (15s timeout). Both only read. They
  find the hub and the person the way the CLI always does, and nothing is
  sent anywhere.
- **Motion:** `.loop("opacity", …)` for the pulse and `.loop("top", …)` for the
  bounce. There's no redraw timer. The 30-second timer only reads data.
- **Art:** `tools/grow-network.mjs` grows the hyphae from a fixed seed: six
  spores from the left edge and eight across the band, each a random walk that
  forks up to three levels, capped at 150 forks. It writes `hyphae.svg` and
  `anchors.js`, the forks an agent can sit on (at least 110px apart, right of
  the title). Run it from the repo root with `node tools/grow-network.mjs`.

## Watch out

- No `mycelium` on PATH: the sidebar says "Install the mycelium CLI to see
  your rooms here." No hub answering: "No hub answered." Either way the
  agents, the band and the terminals work as usual.
- Waiting and Rooms are whoever the CLI resolves on this machine, as
  `mycelium whoami` would say.
- The band fits as many nodes as its width allows (a node takes about 140 by
  50px, after the title's 330px). About five fit on a 1280px window. Every
  agent is always in the sidebar.
- Key nodes and rows by the agent's address, or they swap places when an
  agent starts or ends.
- If the art or the mark doesn't show after copying the folder in while Herdr
  is running, Herdr may have tried to load it mid-copy. Restart Herdr, or
  save the image file again.
- Asset paths are `mods/mycelium/…`. Renaming the mod's folder means renaming
  those paths and the `mod` names in the layout.
- The layout brings its own colors. Drop `theme` and `colors` from it to
  follow yours.

## Done when

- Every agent is a row in the sidebar, and a node on the band while there's
  room, and the counts add up.
- A blocked agent's node bounces with "needs you", and a working one pulses.
- Clicking a node or a row shows that agent's terminals.
- With Mycelium set up, Waiting on you and Rooms fill within 30 seconds.
  Without it, they say why, and nothing else changes.
- **Mycelium: show demo data** shows the invented agents, and running it again
  goes back to yours.
- `herdr-app check mods/mycelium` passes, and switching to another layout and
  back works.
