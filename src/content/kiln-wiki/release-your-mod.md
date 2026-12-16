---
title: "From finished mod to release"
nav: "Release your mod"
description: "Pack a C# mod, try the download in a clean setup and publish that exact ZIP as a GitHub release with the Kiln command."
updated: "2026-12-16"
---

On Windows or Linux you'll need the [Kiln command](/kiln/wiki/first-mod#what-you-need), a working C# project and a GitHub repository you can publish to. Try a practice repository first. Kiln's publisher tests used simulated GitHub replies.

## Make the download

1. Give the mod a new version. Check its [multiplayer requirements](/kiln/wiki/manifest#what-players-need-clients) so you can tell players who needs the file.
2. In your `.csproj` file, put this line inside a `PropertyGroup`. It leaves out game-derived files and debugging files that the publisher rejects.

   ```xml
   <KilnPackExclude>assets/cooked/**;**/*.pdb</KilnPackExclude>
   ```

3. Run this in the project folder. Look in `release` for the mod's `.kiln` file and a ZIP containing that file.

   ```sh
   kiln pack -c Release -o release
   ```

## Try it as a player

1. Extract the ZIP into an empty folder. You should see one `.kiln` file.
2. With the game closed, move any development copy out of the test game's mod folders. A folder with the same mod ID takes priority over the package.
3. On **Play**, use **Add mods** to select the extracted `.kiln`. Check the name, version and switch in the list.
4. Press **Play**. Try the feature in a new world with only the required mods enabled. For a dedicated server, put that same file in the stopped test server's `kiln/mods/` folder and test a join. Back up any existing world before changing its mods.

## Publish the ZIP you tested

1. Save this as `kiln.publish.json` in the project folder. Replace `owner/repo` and `COMMIT` with your repository and the full 40-character commit ID for the tested source on GitHub. Keep `{version}` as written.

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
3. Plan the upload. Replace `FILE.zip` with your actual ZIP name. The command prints the repository, tag, commit and files. Check them before continuing. Nothing has been sent.

   ```sh
   kiln publish --artifact "release/FILE.zip" --to github --plan release-plan.json
   ```

4. If needed, run `kiln publish --store-token github`. Enter a fine-grained GitHub token with read and write access to this repository's contents when the command waits for input. Keep it out of your files and command line. Look for the storage confirmation.
5. Create the draft. On GitHub, check the ZIP, its `.sha256` checksum and `kiln-release.json`, which helps Kiln identify updates.

   ```sh
   kiln publish --apply release-plan.json --confirm
   ```

6. Run the `kiln publish --publish-draft` command printed after the upload. It includes the ID of this draft's transaction and `--confirm`. Look for **The release is public.** Download the ZIP from the release to check what players get.

## If it doesn't work

- **A file was refused?** Fix the named file, then repack, retest and make a new plan.
- **Upload stopped?** Read the reason. If Kiln prints a `--resume` command, use it after fixing the problem to continue the same draft.

See [reading files inside a package](/kiln/wiki/packages#read-your-own-files-with-contextfiles) and [publishing and credential storage](/kiln/wiki/cli#publishing-a-release).
