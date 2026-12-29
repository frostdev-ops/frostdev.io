---
title: "3D models"
description: "Give an item a new mesh, or a new item its own model: model in Blender, ship glTF and a recipe, cook on the player's machine."
status: "partial"
updated: "2026-12-29"
---

> **Partly built.** Rigid weapon models, skinned models, worn looks and animations cook from glTF. Retargeted animations
> (new in 0.2.0-dev.16) have no foot IK and no mirroring yet ([Animations from another rig](#animations-from-another-rig)).

Model in Blender (or anything that writes glTF 2.0). A recipe, `assets/cook.json`, turns it into the game's format on the player's
machine. Start with `kiln new model MyWeapons`. Since 0.2.0-dev.31 a model can also carry cloth and bone chains (a cape, a banner,
a tail that sways): [Cloth and bone chains](/kiln/wiki/model-physics).

<!-- shot: cube-sword | The ModelSample cube sword in a player's hand -->

## Ship sources and a recipe, never game data

Anything from the game (a model's base fields, material references) is named by GUID in the recipe and made on the player's machine.

```
MyWeapons/
  kiln.mod.json            side "both", clients "mod"
  MyWeapons.dll
  content/swords.json      the items, pointing at the models
  assets/
    assets.json            names the cooked files
    cook.json              the recipe
    src/frost_sword.gltf   your model
    cooked/                made on the player's machine; add to .gitignore
```

`kiln cook` reads the game read-only, writes `assets/cooked/`, and checks the result: valid ranges, materials that exist, the base
model's vertex format. Players don't run it: since 0.2.0-dev.33.29 their launcher cooks the mod in the background when
they install it (and finishes any remaining work if they press **Play** first;
[Mods the launcher cooks](/kiln/wiki/install#mods-the-launcher-cooks)). Since 0.2.0-dev.33.43 a server started from the
launcher or with `kilnctl` should prepare them by itself; other server owners run `kiln cook` from a release's `sdk/`
folder ([Mods with a cook recipe](/kiln/wiki/dedicated-servers#mods-with-a-cook-recipe)).

Each cook records what it wrote in the game's `kiln/state/cook-receipts`. A cooked file no receipt of that game lists
(shipped inside a mod, copied in, or changed afterwards) loads with a warning. So ship recipes and sources, never `assets/cooked`: `kiln pack` leaves it out. `kiln cook --force` cooks every recipe
again. A mod's assets are read from its own folder only: a link that leads out of it, or to another mod's cooked file,
is an error.

Since 0.2.0-dev.33.43:

- `kiln cook` prints what the model cook warns about, one line for each kind of warning. Before, that was only in
  `cook-report.json`. Two warnings no longer come up for models that are fine: an empty object in a skinned file, and
  faces that point away from their normals when the game's own model does the same.
- A damaged glTF file gives one sentence that names the file.
- Looks that share one model file but name their own `materials`, `attach`, `lods` or `pixelSizes` should each show
  their own, once the mod is prepared again. What a look leaves out comes from the file's first look. Players with an
  older Kiln still see the plain model.

## A new item with its own model

1. In `cook.json`, add a model with a new, fixed GUID, and a visual template copied from the base item.
2. Define the item in a data pack ([New items](/kiln/wiki/new-items)) and point its references at those GUIDs.
3. Render an icon with Kiln's `render-icon.py`.

An [item block](/kiln/wiki/blocks#items-and-weapons) whose look has a `Model` of your own lies on the ground as that
model too (since 0.2.0-dev.27; before, it took the ground model of the item it was made like). The look's `Dropped`
names another item whose ground model it takes. Items written for earlier releases change their look on the ground with
this release unless they set `Dropped`.

The ModelSample mod has a Bronze Sword made of cubes and a Tower Sword with its own model.

## Modelling weapons

| | |
|---|---|
| Units | metres; the origin is the hand grip |
| Axes in Blender | blade up (+Z), crossguard along ±Y, flat of the blade facing ±X |
| Size | the one-handed Bronze Sword is about 1.1 m long, tip 0.94 m above the grip |
| Export | glTF with Blender's defaults, +Y up, transforms applied |
| Geometry | triangles, one primitive per material, up to 65,535 vertices each; no bones (a weapon is rigid) |
| UVs | with the base model's material, your UVs sample its textures |
| More than usual | since 0.2.0-dev.33.29 the cook warns and does what you ask: what is known to work, and what the game does beyond it, is in [Limits](https://frostdev.io/kiln/api/modding/models.html#limits) |

## Skinned models and animations

The same `cook.json` cooks:

- **a skinned model**: a glTF with a skin, on a skeleton made from its armature or on one of the game's skeletons. Bind it
  in the rest pose; joints are matched by name.
- **animations**: clips from the glTF, new or replacing one of the game's, and a state machine that plays them, with
  blend spaces, layers, root motion and events on the timeline (a sound, a footstep).
- **worn looks**: a model on the body for armour and vanity pieces, skinned or on one joint, with an optional female
  shape.

The game's animation engine plays cooked clips on their authored curves, and skinned vertices land within a few
millimetres of Blender's. [Building blocks](/kiln/wiki/blocks#creatures-and-npcs)
use them for creatures with bodies of their own, and for armour and cosmetics.

## States of your own in the player's animation graph

A weapon that swings, guards or casts in its own way needs states of its own in the player's animation graph. You don't
edit the graph (Kiln refuses an override of it): you list your states in `assets/player-states.json`, each placed
**like** one of the game's states, and Kiln adds every enabled mod's states to the game's graph when the game starts.

```json
{
  "format": 1,
  "states": {
    "cinder-slash-1": { "clip": "cinder_slash_1", "like": "Attack_Sword_Shield_01" },
    "cinder-guard":   { "clip": "cinder_guard", "like": "Block_FullBody", "loop": true },
    "cinder-cast":    { "clip": "cinder_cast", "like": "Staff_Cast_U_Shoot" }
  }
}
```

- `clip` is a clip your mod cooks (made for the player's skeleton) or a clip's GUID; `like` names the game's state yours
  takes the place of: the same machine, blends, ways out, layer and bone mask. `blendIn`, `loop` and `speed` are
  optional.
- A sequence enters your state by its GUID (`PlayerAnimStates.GuidOf(mod, name)`), in a `SetAnimationEvent` or, for an
  overlay such as a cast while walking, a `SetAnimationOverlayEvent`.
- The manifest must state `"side": "both", "clients": "mod"`: the server plays every player's graph and every player's
  game draws it. A player whose graph differs from the server's is refused at the join, also under `modSync: warn`. A
  dedicated server needs the cooked clips too: one started from the launcher or with `kilnctl` should make them itself
  since 0.2.0-dev.33.43, otherwise run the mod's cook against the server's folder.
- `PlayerAnimStates.Find(mod, name)` says whether a state is `Live` or why it was refused; the capability is
  `anim.player_states`. The sample `PlayerStates` is a sword with its own attacks and guard.

Since 0.2.0-dev.33.31 there is room for about 5,700 added states over all mods, and since 0.2.0-dev.33.33
`"villagers": true` puts a state into the villagers' graph too. Each state costs memory for every player in view, so use
as few as you need. The full guide:
[Animations, player states](https://frostdev.io/kiln/api/modding/animations.html#player-states-states-of-your-own-in-the-players-graph).

## Your own creature

`kiln new body MyGolem` makes a creature from your own files: a skinned glTF (`models/creature.glb`; replace it with your
Blender export) as its body and animations, and blocks that give it an AI and an attack. `kiln build` cooks the
skeleton, clips, state machine and model on your machine. In game, `/my-golem` (admins) spawns one next to you. Players
need the mod (`clients: mod`).

From Blender: File > Export > glTF 2.0, +Y up, the armature at rest, each animation an action. Name the actions as the
blocks name the clips. The whole way from the export to the package, with hit shapes and sounds:
[Make a creature](https://frostdev.io/kiln/api/modding/make-a-creature.html) and
[a creature with its own model](/kiln/wiki/creatures#a-creature-with-its-own-model).

## Animations from another rig

New in 0.2.0-dev.16. Animation packs and other tools rarely use your skeleton's joint names or proportions. A clips step
(or an animation block) with `retarget` plays them anyway: name the skeleton they should play on, and pair the joints.

```json
"animations": { "golem-moves": { "clips": "models/anim-pack.glb", "skeleton": "golem",
    "retarget": { "map": { "mixamorig:Hips": "pelvis", "mixamorig:Spine": "spine", "mixamorig:Head": "head" } },
    "idle": "Idle", "walk": "Walking" } }
```

- Joints with the same name pair by themselves; `"retarget": {}` pairs by name alone. Joints with no pair keep their
  rest pose.
- Bone lengths and rest orientations may differ. The two rest poses must show the same posture (T-pose for T-pose), or
  `reference` names a frame of the pack that does.
- The hips' travel is scaled by the rigs' heights.
- It works onto a skeleton of your own and onto one of the game's (joints named `j<index>`). Without `retarget`, a clips
  file must use the skeleton's own joint names and rest pose.
- Since 0.2.0-dev.33.42 a recipe can also move a clip made for one skeleton (a game creature's walk, say) onto another,
  when the mod is prepared (`fromSkeleton`, [animations guide](https://frostdev.io/kiln/api/modding/animations.html)). Not seen in a game yet.

Not done: foot IK after a retarget (feet can slide when leg lengths differ), and mirroring left onto
right. A clip made from another clip can be mirrored and reworked at cook time, and since 0.2.0-dev.33.28 `feet` on a
creature's graph puts the game's foot solver behind it: see the
[animations guide](https://frostdev.io/kiln/api/modding/animations.html).

