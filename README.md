# Mycelium for Herdr

Layouts for [Herdr](https://herdr.dev), the desktop app for terminals and
coding agents, from the people who make
[Mycelium](https://github.com/mycelium-io/mycelium).

| Layout | |
| --- | --- |
| [Mycelium](mycelium/) | laid out like the Mycelium app, with your rooms, the open room's channel and your agents glowing on a mycelial network over the terminals |

Each layout folder is laid out like `~/.config/herdr-app`, with a `RECIPE.md`
that's enough to build it again from an empty folder.

## Install one

Ask the agent in your Herdr window to add it:

> Add the layout at github.com/mycelium-io/herdr-layout/tree/main/mycelium

Or copy it by hand: `layouts/mycelium.json` into `~/.config/herdr-app/layouts/`
and `mods/mycelium/` into `~/.config/herdr-app/mods/`. Then pick it with
Ctrl+Shift+L, or in Settings.

The Mycelium layout runs the `mycelium` CLI to read your rooms and their
channels. It only reads, and without the CLI it works as a plain layout.
