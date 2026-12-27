---
title: "Server windows: buttons and fields from a server mod"
nav: "Server windows"
description: "Give players a window with text, fields, switches, buttons, links and tables from a server-only mod. Players need Kiln, not your mod."
status: "works"
updated: "2026-12-27"
---

> **Since 0.2.0-dev.31.33 (mod API 0.2.30).** Players see server windows with Kiln 0.2.0-dev.31.33 or later.
> Kilnwarden's in-game setup is one.

**You don't need a client mod for this.** Players need Kiln, not your mod. A server mod can give players a
window with text, fields, switches, drop-downs, buttons, links and tables, and each player's Kiln draws it. A player
without Kiln can still join your server. They just don't see the window.

Players open it from **Kiln menu > Server**. The server builds each page for the player who looks at it, and checks
every button press before your code sees it. For your own look, a hotkey or something on the HUD, you need a client
mod: see [Game UI](/kiln/wiki/game-ui). For a quick action, a [chat command](/kiln/wiki/code-mods#commands-and-permissions)
may be enough.

Server windows work on a dedicated server and in a world a player hosts. The host sees their own server's windows
in their Kiln menu too.

## Set up the project

**CampNotes/CampNotes.csproj**

```xml
<Project Sdk="Kiln.Sdk/0.2.0-dev.33.16">
  <PropertyGroup>
    <KilnModId>camp-notes</KilnModId>
    <Version>1.0.0</Version>
    <KilnServices>Stations;Permissions</KilnServices>
  </PropertyGroup>
</Project>
```

`Stations` gives you the server window types and keeps the mod server-only. Listing `Blocks` instead also works,
but it makes the mod run on both sides, so every player would need Kiln to join. `Permissions` is only needed for the
admin button in the example. Start from a [first mod](/kiln/wiki/first-mod) if you don't have a project yet, and put
the version of your own SDK pack in the first line (the example was tested with 33.16).

## A complete example

**Camp Notes** shows a list of notes. Anyone can add one, and admins also get a button that clears them all.

**CampNotes/CampNotesMod.cs**

```csharp
using Kiln;

namespace CampNotes;

public sealed class CampNotesMod : Mod
{
    private const string WindowId = "notes";
    private const string ClearNode = "campnotes.clear";
    private const int MaxNotes = 50;
    private readonly List<(string From, string Text)> _notes = [];

    public override void OnLoad()
    {
        Permissions.Register(ClearNode, PermissionLevel.Admin, "Clear every camp note");
        if (!ServerUi.Available)
        {
            Log.Warn("Camp Notes: this server has no server windows.");
            return;
        }
        ServerUi.Register(new ServerWindow
        {
            Id = WindowId,
            Title = "Camp notes",
            Visible = _ => true,
            Page = BuildPage,
            Submit = OnSubmit,
        });
        Log.Info("Camp Notes: window offered in Kiln menu > Server.");
    }

    private ServerPage BuildPage(ServerUiViewer viewer)
    {
        List<ServerRow> rows = [new ServerTextRow { Id = "intro", Text = "Leave a note for everyone on this server." }];
        if (_notes.Count == 0)
            rows.Add(new ServerTextRow { Id = "empty", Text = "No notes yet.", Style = ServerTextStyle.Muted });
        else
            rows.Add(new ServerTableRow
            {
                Id = "list",
                Columns = ["From", "Note"],
                Rows = _notes.Select(n => (IReadOnlyList<string>)[n.From, n.Text]).ToList(),
            });
        rows.Add(new ServerFieldRow { Id = "text", Label = "Your note", MaxBytes = 200 });
        rows.Add(new ServerButtonRow { Id = "add", Label = "Add note", Sends = ["text"] });
        if (Permissions.Has(viewer.Player, ClearNode))
            rows.Add(new ServerButtonRow { Id = "clear", Label = "Clear all notes", Danger = true, Confirm = "Remove every note?" });
        return new ServerPage(rows);
    }

    private ValueTask<ServerUiReply> OnSubmit(ServerUiSubmit submit)
    {
        var reply = submit.Button switch
        {
            "add" => Add(submit),
            "clear" => Clear(submit),
            _ => ServerUiReply.Refuse("That button does nothing."),
        };
        return ValueTask.FromResult(reply);
    }

    private ServerUiReply Add(ServerUiSubmit submit)
    {
        var text = submit.Text("text")?.Trim() ?? "";
        if (text.Length == 0)
            return ServerUiReply.Refuse("Type a note first.");
        if (_notes.Count == MaxNotes)
            _notes.RemoveAt(0);
        _notes.Add((submit.Viewer.Name, text));
        ServerUi.Refresh(WindowId);
        return ServerUiReply.Done("Note added.");
    }

    private ServerUiReply Clear(ServerUiSubmit submit)
    {
        if (!Permissions.Has(submit.Viewer.Player, ClearNode))
            return ServerUiReply.Refuse("Only admins can clear the notes.");
        _notes.Clear();
        ServerUi.Refresh(WindowId);
        return ServerUiReply.Done("All notes cleared.");
    }
}
```

What each part does:

- **`ServerUi.Available`** is false when this server can't reach players' games. Skip the window then.
- **`ServerUi.Register`** offers the window until the mod unloads. It returns a handle: dispose it to take the window
  away sooner. Call it on the tick thread, as `OnLoad` is. The window id starts with a lower case letter, then lower case
  letters, digits and `-`, at most 64 characters, unique in your mod. The title is 1 to 64 characters.
- **`Visible`** decides who sees the window at all. Kiln asks it before every list, page and button press, so taking
  a right away works at once. A player it refuses doesn't see the entry.
- **`Page`** builds the page for one player. Kiln calls it when the player opens the window, after each button press,
  when you call `ServerUi.Refresh`, and every `RefreshEvery` (1 to 60 seconds) if you set it. Camp Notes calls
  `Refresh` after a change so everyone with the window open sees the new note.
- **`Submit`** runs on the tick thread when a button is pressed. `submit.Text(id)` gives a field's or a drop-down's value,
  `submit.Toggle(id)` a switch's. The message in your reply shows at the top of the page. Since 0.2.0-dev.33.40 a
  button pressed while a hosted world is paused reaches `Submit` once when the world goes on, also when the player has
  closed the window, and a window that waits longer than two seconds says the server has not answered yet.
- **`submit.Viewer`** is the player who pressed the button, taken from their connection. Nothing a player sends can
  change it, so it's safe to use for names and rights.

A button only sends the rows it lists in `Sends`. Kiln refuses a press on a button that wasn't on that player's page,
so a player can't press Clear without seeing it. Check the right again in `Submit` anyway: it can change between
the page and the press. Rights come from [Permissions](/kiln/wiki/permissions).

## Rows

| Row | What the player sees | Limits |
|---|---|---|
| `ServerTextRow` | wrapped text; `Style` Normal, Heading, Muted, Success, Warning or Error | 1 to 2048 characters |
| `ServerChecklistRow` | lines with a mark (done, working, waiting, failed), each with an optional detail | 1 to 16 lines |
| `ServerFieldRow` | a field: `Text`, `Number` (whole numbers) or `Secret` (masked) | `MaxBytes` 2 to 1024, default 128 |
| `ServerChoiceRow` | a drop-down | 1 to 64 options |
| `ServerToggleRow` | a switch | |
| `ServerButtonRow` | a button; `Danger` draws it red, `Confirm` asks first | sends at most 32 rows |
| `ServerLinkRow` | a link with Open in browser and Copy | https (http only for `localhost`, `127.0.0.1` or `::1`), at most 2048 characters |
| `ServerTableRow` | a read-only table | 1 to 8 columns, up to 256 rows, at most 256 characters a cell |

A page has at most 200 rows and 32 KiB. Row ids start with a lower case letter, then lower case letters, digits, `_` and `-`,
at most 64 characters, unique in the page.
If a page breaks a rule, or `Page` throws, the player sees a short error and the server log says why.

## Passwords, links and hints

- **Secret fields** are masked on screen and sealed before they leave the player's game. Read one only in `Submit`
  with `submit.Secret(id)`, inside a `using`, and use it right away. Kiln never logs it or sends it back. A page with
  a secret field always shows Kiln's own line "Never type your Steam, Discord or game password here."
- **Links** open only after Kiln asks the player, showing the site's address. Set `Sensitive` for a one-time link:
  the player sees only its host until they choose Show, and the link is never logged.
- **A server can never open a window by itself.** `ServerUi.Hint(player, windowId, text)` shows a small message
  "text (Kiln menu > Server)" on that player's screen, at most once a minute per window and player.
- Kiln limits each player to 2 presses a second and one running press per window.

## Try it

1. Build the mod from the folder above `CampNotes/`: `dotnet build CampNotes/CampNotes.csproj -c Release -t:KilnPack -p:KilnPackageOutputPath=../artifacts`
   writes `artifacts/camp-notes-1.0.0.kiln`. Put it in `kiln/mods/` of a [test server](/kiln/wiki/servers) and start the server.
2. `kiln/logs/kiln.log` should say `Camp Notes: window offered in Kiln menu > Server.`
3. Join with Kiln, open the Kiln menu, choose **Server**, then **Camp notes**.

If the window isn't listed, check the player's switches at the top of the Server section: **Server windows** and
**On this server** can turn them off. `ServerUi.CanShow(player)` tells your mod whether a player's game can show them.

> **Tested on a dedicated server.** Kiln `0.2.0-dev.33.16`, Enshrouded Steam build `27410843`: Camp Notes builds,
> loads and offers its window. Nobody opened it from a game for this page.

Every type is in the API reference: start at [`ServerUi`](/kiln/api/api/Kiln.ServerUi.html). The full design, including how secrets are
sealed, is `docs/kiln/services/server-ui.md` in [Kiln's repository](https://github.com/frostdev-ops/kiln).
