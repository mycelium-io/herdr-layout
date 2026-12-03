# Mycelium

Herdr laid out like the [Mycelium](https://github.com/mycelium-io/mycelium)
app. Your rooms are on the left and the open room's channel is on the right,
with your terminals between them. Your Herdr agents are listed under the rooms.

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
3. **The work column**: Herdr's own tab bar (`tabs`, 34px), then the active
   tab's terminals. Each pane is a card (`#13171e`, radius 8, 1px border, cyan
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
- Clicking an agent focuses it: its space and tab become active, so its
  terminals fill the work column. The app's next-agent keys walk the agents in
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
    - a `column` (not resizable) holding a `block` with the shipped `tabs` mod
      (34px) and a `block` with `content: { tab: "active", pane: { … } }`,
      whose `pane.header` is the mod with `role: "pane"`;
    - a `block` with `role: "channel"` (380px).
- **One mod** (`mods/mycelium/`), picked by `props().role`:
  - `main.js`, every part;
  - `demo.js`, the invented data;
  - `mark.png`, the mark;
  - `fonts/`, IBM Plex Sans (Regular, Medium, SemiBold) with its OFL license.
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
- If the mark doesn't show after copying the folder in while Herdr is running,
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
- Every Herdr agent is a row in the rail with its status, and clicking one
  shows its terminals.
- Without the `mycelium` CLI, the rail and the channel say why, and the
  terminals work as usual.
- **Mycelium: show demo data** shows the invented rooms, and running it again
  goes back to yours.
- `herdr-app check mods/mycelium` passes, and switching to another layout and
  back works.
