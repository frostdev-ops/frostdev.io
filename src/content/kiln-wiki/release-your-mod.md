---
title: "From finished mod to release"
nav: "Release your mod"
description: "Pack a C# mod, try the download in a clean setup and publish that exact ZIP as a GitHub release with the Kiln command."
updated: "2026-12-27"
---

On Windows or Linux you'll need the [Kiln command](/kiln/wiki/first-mod#what-you-need), a working C# project and a GitHub repository you can publish to. Run each command in a terminal in your project folder. Try a practice repository first. Kiln's publisher tests used simulated GitHub replies.

Made a data pack in the [Data Pack Generator](/kiln/datapack-generator)? The ZIP from **Download ZIP** is your download. Skip the next section and test that ZIP as it is, without extracting it. A server takes the folder inside the ZIP instead of a `.kiln` file.

## Make the download

1. Set the new version in your project file (`.csproj`) or in `kiln.mod.json` if you write that file yourself.
2. Put this line inside a `PropertyGroup` in the project file. It leaves out files generated from the game and debugging files the publisher rejects. Keep any other exclusions you already have.

   ```xml
   <KilnPackExclude>assets/cooked/**;**/*.pdb</KilnPackExclude>
   ```

3. Run the pack command. Look in `release` for the mod's `.kiln` file and a ZIP containing that file.

   ```sh
   kiln pack -c Release -o release
   ```

## Try it as a player

Back up any existing world before changing its mods. Check the [multiplayer requirements](/kiln/wiki/manifest#what-players-need-clients) to see who should install the mod.

1. Extract the ZIP into an empty folder. You should see one `.kiln` file.
2. With the game and test server closed, move any development copy out of their mod folders. A folder with the same mod ID takes priority over the package.
3. If the server needs the mod, copy the extracted `.kiln` into the test server's `kiln/mods/` folder.
4. If players need the mod, use **Add mods** on **Play** to select the extracted `.kiln`. Check the name, version and switch in the list.
5. For a server test, start the test server. Wait for **Running** in the launcher.
6. Press **Play**. Open a new world or join your test server.
7. Try the feature with only your mod and its requirements enabled. Check that it works the same as it did during development.

## Publish the ZIP you tested

Make sure the tested source is on GitHub. If it's your latest local commit, `git rev-parse HEAD` gives you its full ID.

1. Save this as `kiln.publish.json`. Replace `owner/repo` with your repository and `COMMIT` with the full commit ID (40 characters using 0–9 and a–f). Keep `{version}` as written.

   ```json
   {
     "format": 1,
     "provider": "github",
     "github": {
       "repository": "owner/repo",
       "tag": "v{version}",
       "commit": "COMMIT"
     },
     "notes": "release-notes.md"
   }
   ```

2. Write `release-notes.md` beside it. Include what changed, the Kiln version you tested, required mods and who installs them.
3. Plan the upload. Replace `FILE.zip` with your ZIP name. Use a fresh plan filename each time. Check the repository, tag, commit and files in the plan. Nothing has been sent.

   ```sh
   kiln publish --artifact "release/FILE.zip" --to github --plan release-plan.json
   ```

4. The first time, run `kiln publish --store-token github`. The command waits without showing a message. Paste a fine-grained GitHub token with read and write access to this repository's contents, then press Enter. The token stays hidden as you paste. Look for **The GitHub token is stored**. Never put the token in your files or in a command.
5. Create the draft using your plan filename. On GitHub, check for the ZIP, its `.sha256` file for verifying the download and `kiln-release.json` for update checks.

   ```sh
   kiln publish --apply release-plan.json --confirm
   ```

6. Run the full `kiln publish --publish-draft` command Kiln printed after the upload. It includes the transaction ID for this upload and `--confirm`. Look for **The release is public.**
7. Download the ZIP from the release. You should see the same package you tested.

**A one-click install (since 0.2.0-dev.33.18).** Attach the `.kiln` file to the release as well. On your own web page,
link to `kiln://mod?url=` followed by its `https` address, percent-encoded. The player's launcher shows what it is and
installs nothing until they agree. GitHub and Discord do not make `kiln:` links clickable.

## If it doesn't work

- **A file was refused?** Fix the named file, then repack, retest and make a new plan.
- **`kiln pack` stopped?** [Make one](/kiln/wiki/packages#make-one) says when it refuses to pack.
- **Upload stopped?** Read the reason. If Kiln prints a `--resume` command, use it after fixing the problem to continue the same draft.

See [reading files inside a package](/kiln/wiki/packages#read-your-own-files-with-contextfiles) and [publishing and credential storage](/kiln/wiki/cli#publishing-a-release).
