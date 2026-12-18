---
title: "Chat: lines, rich text and clicks"
nav: "Chat"
description: "Read and cancel what players type, send lines to one player or everyone, make lines with colours, images, hover text and clickable buttons, colour a player's name, and mark commands that take a secret."
status: "pending"
updated: "2026-12-07"
---

> **Rich lines, clicks and name colours** (0.2.0-dev.32.11, mod API 0.2.39) ran in Kiln's server lab. How a player's game draws
> them, and clicking them, has not been seen in a real game: it was checked against the game's three client builds offline and
> with host tests. Players without a Kiln client always get the plain line.

`Kiln.Chat` is server side. A typed line reaches your mod before anyone sees it, and a mod can send lines to one player or to
everyone. The server's chat must be on (`"enableTextChat": true` in `enshrouded_server.json`). Commands are on
[Commands and permissions](/kiln/wiki/code-mods#commands-and-permissions).

## Receive and send

```csharp
Chat.Received += m =>
{
    // tick thread, before the line is shown: m.Player, m.Text, m.IsCommand
    if (m.Text.Contains("badword")) m.Cancel = true;      // nobody sees it, not even the sender
};

int n = Chat.Broadcast("Restart in 5 minutes");           // players addressed
bool ok = Chat.Tell(player, "Only you see this");         // false: not connected
Chat.Say(player, "I typed this", to: other);              // spoken by a player, only `other` sees it
ChatPlayer? p = Chat.FindPlayer("Ali");                   // exact name, else a unique prefix
```

A server line shows as `[Server] text`, with no name in front (`Chat.ServerPrefix`). Text is cut to 1,024 bytes per line and
`"\n"` splits it. Use `Chat.TellIfOnline(PlayerRef, text)` after an `await`, so a line never lands with whoever now has that
entity slot.

## Rich lines

A `ChatText` has styled pieces: colours, bold and italic, the game's small images, and hover and click actions. A player whose
Kiln client draws rich lines sees them. **Everyone else gets the plain line.** Use the `Rich` methods: `TellRich`,
`BroadcastRich`, `TellRichIfOnline`, and in a command `ReplyRich` and `FailRich`.

```csharp
var line = ChatText.Parse("<gold><b>[Loot]</b></gold> You found <click:run:'/loot claim'><hover:'Claim it'>a chest</hover></click>!");
Chat.TellRich(player, line);
Chat.BroadcastRich(ChatText.Legacy("&6Gold &lbold&r plain"));
Chat.Styles.Prefix(ChatText.Parse("<aqua>[MyMod]</aqua> "));      // in front of every rich line this mod sends
ChatClientFeatures f = Chat.ClientFeatures(player);                // Rich | LineColor | Click | Log | NameColor
```

- **Build one** with `ChatText.Of`, `.Item(ItemId)`, `.Player(PlayerRef)`, `.Key(bindingId)` (the reader's own key label)
  and `.Image(name)`, then `Append`, `Color`, `Bold`, `Italic`, `Underline`, `Strikethrough`, `OnClick` and `OnHover`.
  `ChatText.Parse` reads markup (`<red>`, `<#ff8800>`, `<b>`, `<click:run|suggest|copy|url:'value'>`, `<hover:'text'>`,
  `<item:ID>`, `<key:binding>`, `<img:name>`) and `ChatText.Legacy` reads `&` codes. Kiln never parses what a player typed.
- **Colours:** 16 named colours (the reader's client draws the nearest one it has) or `TextColor.FromRgb`. Kiln's client also
  reaches ten more of the game's own coloured styles.
- **Limits per line:** depth 8, 256 pieces, 4,096 bytes of text, 16 click actions, 512 bytes of hover text. A builder that goes
  past one throws `ArgumentException`.
- **The plain line** ends with each run click's command in brackets (`" (/loot claim)"`) unless `chat.json` has
  `"plainClickHints": false`. `"rich": false` makes every line plain.

## Clickable lines

```csharp
var claim = ClickAction.Callback(click =>
{
    Rewards.Claim(click.Player.Entity);            // tick thread, in this mod's context
    Chat.TellRich(click.Player.Entity, ChatText.Of("Claimed!").Color(TextColor.Green));
}, uses: 1, ttl: TimeSpan.FromMinutes(5));
Chat.TellRich(player, ChatText.Of("Your reward is ready: ")
    .Append(ChatText.Of("[Claim]").Color(TextColor.Gold).OnClick(claim).OnHover(ChatText.Of("Claim the reward"))));
```

`ClickAction` has `Run("/cmd ...")` (at most 256 bytes, run as if that player typed it, so permissions apply), `Suggest(text)`
(into the chat field), `Copy(text)`, `OpenUrl("https://...")` (https only, and the player is asked first; they can turn links
off) and `Callback`. Nothing runs without the player's click. A callback runs on the tick thread in your mod's context, for the
player who clicked; each reader of a line has their own `uses` (1 to 1,000) within `ttl` (1 second to 18 hours, 10 minutes by
default). After that, and after your mod unloads, the click answers "This button has expired." The server keeps the newest 512
rich lines' actions per connection and takes 4 clicks a second.

A player whose client draws and clicks rich lines also gets `/help` in pages of 8 commands.

## Name colours

`Chat.Styles.NameColor(PlayerRef.Of(player), TextColor.Gold)` colours a player's name in their typed lines for every Kiln
client that draws name colours; `TextColor.Inherit` puts the game's colour back, and `NameColorOf` reads it. Ranks, groups and
teams are for your mod to decide. A colour stays for the person while the server runs and your mod is loaded; with several
mods, the latest call wins. The client draws the nearest colour the game's chat has, not any RGB. Other loaders and vanilla
clients see the chat as before.

## Commands that take a secret

`Commands.Register(...).Sensitive()` or `[Command("...", Sensitive = true)]` keeps the line out of players' chat history and
chat log: see [Commands and permissions](/kiln/wiki/code-mods#commands-and-permissions). A [server window](/kiln/wiki/server-windows)
can ask for a password or key too: its secret field is masked on screen and sealed before it leaves the game.

## Server settings

`kiln/config/chat.json`, read again when it changes. `unknownCommands` is `"passThrough"` (default: a line that names no Kiln
command goes on to the game untouched) or `"reply"`. `rich`, `plainClickHints` and `prefixes` (`{ "<mod id>": "<markup>" }`,
the prefix of a mod's rich lines) are above.
