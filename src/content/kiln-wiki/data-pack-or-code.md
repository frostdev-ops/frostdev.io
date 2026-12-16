---
title: "Data pack or code?"
description: "Decide whether your mod needs a change to game data, a response to something a player does, or both."
updated: "2026-12-16"
---

Should players be able to carry more logs in one slot? Or should the server give each visitor a bundle of logs on their first visit? The second idea needs a guest book so the server knows who's been there before.

A **data pack** describes the values you want. Kiln reads them from JSON, a text format for names and values. A **code mod** lets you write instructions in C#, a programming language. It can react when something happens.

## Match the idea to a tool

1. Write down one change a player could see. Include when it should happen.
2. Find the closest example below. The right column gives you a place to start.

| I want to… | Start with |
|---|---|
| Fit 1,000 Wood Logs in one slot | Data pack · item stack size |
| Get twice as many flint arrows per craft | Data pack · recipe output |
| Change how much wood a chest can give | Data pack · loot amounts |
| Count visits when a player joins | C# · a join event and saved data |
| Let an admin type a command to see the count | C# · a command with a permission |

3. Ask what your mod needs to remember. For a welcome gift, code can record who already received it. You can still keep the item and recipe changes in the same mod's `content/` folder.

## Try the smallest piece

1. For a data change, open the [Data Pack Generator](/kiln/datapack-generator). Look for **Presets** near the bottom.
2. Under **Presets**, choose **Double crafting output**. The editor shows Flint Arrow.
3. Press **Add change**. Check **Your pack** for that recipe. You can [choose a different entry](/kiln/wiki/data-packs#picking-entries) once you know which value you need.

For code, start with [the project template](/kiln/wiki/first-mod#what-you-need). A useful first test for the guest book is one line in the server log every time someone joins. The [events example](/kiln/wiki/code-mods#events) shows that line. Add [saved data](/kiln/wiki/code-mods#saved-data) once you see it.

## If it doesn't work

- **Can't find a field?** Check [which values you can edit](/kiln/wiki/data-packs#values) before switching to code.
- **It works for the host only?** Check [where the mod runs](/kiln/wiki/manifest#where-it-runs-side) and [what joining players need](/kiln/wiki/manifest#what-players-need-clients). These are separate choices.

Read on about [mods made entirely of data](/kiln/wiki/manifest#mods-of-data-only) or [commands and permissions](/kiln/wiki/code-mods#commands-and-permissions).
