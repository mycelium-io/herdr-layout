# Mycelium

Herdr laid out like the [Mycelium](https://github.com/mycelium-io/mycelium)
app. Your rooms are on the left and the open room's channel is on the right,
with your terminals between them. Over the terminals, your agents glow as
nodes on a mycelial network: a working agent pulses and one that needs you
bounces. They're listed under the rooms too.

![Mycelium](preview.png)

This file is the brief: enough to build the layout from an empty folder. The
files next to it are one build of it.

## What you see

A 40px title bar across the top, then three columns, in the Mycelium app's
dark colors:

1. **The title bar**, on `#0b0d12` with a 1px border under it. It leaves 84px
   on the left for the window's buttons. Then the glass "m" mark (18px),
   "Mycelium" in grey, a "/", and the open room's name. Dragging it moves the
   window.
2. **The rail**, 248px (drag between 200 and 400), on `#11141a`.
   - **Rooms** with a count: up to 14 rooms, most recently active first. Each
     30px row has an 18px monogram (the room's initials on a tint of one of six
     colors, picked from the name) and the room's name. The open room's row is
     highlighted and its name is in white.
   - **Agents** with a count: one 30px row per Herdr agent. Each row has the
     program's icon, the tab name, a status dot and the status word. A blocked
     agent's word is "needs you" in amber. The focused agent's row is
     highlighted.
3. **The work column**:
   - **The network**, 200px. Grown mycelial hyphae in cyan (`#5dd4e0`) and
     violet (`#b99af0`) on a night gradient. Top left, "The network" in
     Cormorant Garamond SemiBold Italic, 32px, with "6 agents on it" under it.
     Top right, counts with dots for working, need you and done. Each agent is
     a node on a fork of the network: a 10px dot in a 24px ring in its status
     color, with a small dark label under it holding the program icon and the
     tab name. A blocked agent's label adds "needs you" in amber.
   - Herdr's own tab bar (`tabs`, 34px), then the active tab's terminals. Each pane is a card (`#13171e`, radius 8, 1px border, cyan
   when focused) with a 30px header showing the program icon, the pane's name,
   its title in grey, and its status on the right.
4. **The channel**, 380px (drag between 280 and 640), on `#13171e`. A 34px
   header says "Channel" with the message count. Under it are the open room's
   last 40 channel messages, oldest at the top. Each has a 26px monogram, the
   sender's `@handle` in bold, the time (HH:MM), and the text wrapped under
   them. An upload shows as its file name.

Colors are the Mycelium docs' dark palette: canvas `#0b0d12`, rail `#11141a`,
cards `#13171e`, text `#eaecef`, secondary `#a9afb7`, borders `#ffffff14`,
accent cyan `#5dd4e0`. Status colors are working `#5dd4e0`, needs you
`#e0b25a`, done `#4fc296` and idle `#7c848d`. The panels use IBM Plex Sans and
the terminals Geist Mono 13.

## How it behaves

- Clicking a room opens it: the title bar and the channel switch to it at
  once. Until you pick one, the most recently active room is open.
- On the network, a working agent's ring pulses (1.8s), a blocked one bounces
  6px (0.9s), a done one is steady green and an idle one is faint grey.
- Clicking an agent, in the rail or on the network, focuses it: its space and
  tab become active, so its terminals fill the work column. The app's next-agent keys walk the agents in
  the rail's order. The Dock icon shows how many agents need you.
- The rooms list reads again every minute, and the channel every 15 seconds,
  while the window is shown. The channel opens on its newest message.
- The command palette's **Mycelium: show demo data** swaps in invented rooms,
  messages and agents, and turns them off again. The preview was taken with it
  on.

## Built from

- **The layout** (`layouts/mycelium.json`): a root `column` with
  `"titlebar": "none"`, `traffic_lights: [16, 14]`, `theme: "graphite"`
  overridden by `colors`, `ui_font: "IBM Plex Sans"` and `font: "Geist Mono"`.
  Children:
  - a `block` with the mod and `props: { role: "bar" }` (40px, `window_drag`);
  - a `row` holding:
    - a `block` with `role: "rooms"` (248px);
    - a `column` (not resizable) holding a `block` with `role: "network"`
      (200px), a `block` with the shipped `tabs` mod (34px) and a `block` with `content: { tab: "active", pane: { … } }`,
      whose `pane.header` is the mod with `role: "pane"`;
    - a `block` with `role: "channel"` (380px).
- **One mod** (`mods/mycelium/`), picked by `props().role`:
  - `main.js`, every part;
  - `demo.js`, the invented data;
  - `hyphae.svg`, the network (2400 by 240), and `anchors.js`, the forks a
    node may sit on;
  - `mark.png`, the mark;
  - `fonts/`, IBM Plex Sans (Regular, Medium, SemiBold) and Cormorant Garamond
    SemiBold Italic, with their OFL licenses.
- **Herdr data:** `agents()`, `panes()` and `theme()`. The status colors come
  from the layout's `working`, `blocked`, `done` and `idle`.
- **Herdr commands:** `run("agent.focus", { terminal })`, `setAgentOrder` and
  `setBadge`.
- **Shared state:** `shared`/`setShared` for the rooms (`mycelium.rooms`), the
  picked room (`mycelium.room`) and the demo switch (`mycelium.demo`).
  `mod.json` adds the palette entry, which the rooms copy hears with
  `nextCommand()`.
- **Mycelium data:** `exec` with a 15s timeout runs two commands:
  - the rooms copy runs `mycelium ls --json`;
  - the channel copy runs `mycelium room messages <room> --json --limit 80` and
    keeps only the channel's messages (no `episode`, or one ending `:live`).

  Both only read. They find the hub and the person the way the CLI always
  does, and nothing is sent anywhere. Reading messages doesn't move anyone's
  read position.
- **Motion:** `.loop("opacity", …)` for the pulse and `.loop("top", …)` for the
  bounce. There's no redraw timer.
- **Art:** `tools/grow-network.mjs` grows the hyphae from a fixed seed: six
  spores from the left edge and eight across the band, each a random walk that
  forks up to three levels, capped at 150 forks. It writes `hyphae.svg` and
  `anchors.js`. Run it from the repo root with `node tools/grow-network.mjs`.
  The band places nodes on those forks left to right, skipping any within
  140 by 55px of one already placed, as far as its width allows (measured with
  `on_size_change`).
- **Scrolling:** a `ScrollHandle` on the channel. After a new read, render
  asks for `scroll_to_item` on the last message.

## Watch out

- No `mycelium` on PATH: the rail says "Install the mycelium CLI to see your
  rooms here." No hub answering: "No hub answered." Either way the agents and
  the terminals work as usual.
- The rooms and messages are whatever the CLI can read on this machine, as
  `mycelium whoami` would say.
- A plain scroll area's handle has `scroll_to_item` but no `scroll_to_bottom`.
  That one is only on a virtual list's handle.
- A bare number in `line_height` isn't read as px: `line_height(19)` spread
  lines far apart. Leave it unset for body text.
- A message's text wraps only when its column has `min_w(0)` and the text has
  `w_full()` and `whitespace_normal()`.
- About six nodes fit over a 1000px work column. Every agent is always in the
  rail.
- If the art or the mark doesn't show after copying the folder in while Herdr is running,
  Herdr may have tried to load it mid-copy. Restart Herdr, or save the image
  again.
- Asset paths are `mods/mycelium/…`. Renaming the mod's folder means renaming
  those paths and the `mod` names in the layout.
- The layout brings its own colors. Drop `theme` and `colors` from it to
  follow yours.

## Done when

- The rail lists your rooms and the channel shows the open room's messages
  within a few seconds of switching to the layout.
- Clicking another room changes the title bar and the channel at once.
- Every Herdr agent is a row in the rail with its status, and a node on the
  network while there's room. Clicking either shows its terminals.
- A blocked agent's node bounces with "needs you", and a working one pulses.
- Without the `mycelium` CLI, the rail and the channel say why, and the
  terminals work as usual.
- **Mycelium: show demo data** shows the invented rooms, and running it again
  goes back to yours.
- `herdr-app check mods/mycelium` passes, and switching to another layout and
  back works.
