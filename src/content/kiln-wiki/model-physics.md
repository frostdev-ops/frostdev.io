---
title: "Cloth and bone chains on models"
nav: "Cloth and chains"
description: "Make a banner, cape or skirt hang and sway as cloth, and a tail, braid or pendant swing on a chain of bones: cooked into your model, simulated by the game on each player's machine. Also hair, beards and tails that Kiln moves itself."
status: "works"
updated: "2026-12-29"
---

> **New in 0.2.0-dev.31 (dev.31+).** The cook writes cloth and chains with no switch. If yours hangs wrong, the cook's
> fabric or its fixed tuning may be why: please report it.

Models built with a [recipe](/kiln/wiki/models) can now carry **cloth** (one glTF primitive the game simulates as cloth: a
banner, a cape, a skirt) and **bone chains** (2 to 8 joints of the model's own skeleton that swing: a pendant, a tail, a
braid). The game simulates them on each player's machine with its own cloth and chain code. A dedicated server only
serves the cooked files, and Kiln adds no hook and no runtime call. Players need the mod.

## Hair, beards and tails that move

Since 0.2.0-dev.33.43 a mod can give you hair, beards, tails and ribbons that should hang, swing when you move and stay
out of the body, also at the barber and in the character creator. The game's own hair stays as it is unless a mod
changes it. Not seen in a real game yet.

**For mod authors.** A bone set can take `strands`, and Kiln's own solver then moves lines of 2 to 153 bones, with
presets, a resting pose, the female body and colliders. You can also replace one of the game's own hairstyles. It is
experimental (`KILNX037`). The smallest working example is a beard with five strands of ten bones. The manifest,
`kiln.mod.json`:

```json
{
  "id": "my-beard",
  "name": "My Beard",
  "version": "1.0.0",
  "apiVersion": "0.2",
  "side": "both",
  "clients": "mod",
  "dependencies": { "kiln": ">=0.2.0-dev.33.43" }
}
```

`blocks/beard.json`, with `models/beard.glb` from the
[example files](https://dl.frostdev.io/kiln/examples/moving-hair-1.zip):

```json
{
  "format": 1,
  "boneSets": {
    "long_beard": {
      "model": "models/beard.glb",
      "strands": [
        { "rootJoint": "outer_L_00", "tipJoint": "outer_L_09", "preset": "beard" },
        { "rootJoint": "inner_L_00", "tipJoint": "inner_L_09", "preset": "beard" },
        { "rootJoint": "centre_00", "tipJoint": "centre_09", "preset": "beard" },
        { "rootJoint": "inner_R_00", "tipJoint": "inner_R_09", "preset": "beard" },
        { "rootJoint": "outer_R_00", "tipJoint": "outer_R_09", "preset": "beard" }
      ]
    }
  },
  "beards": {
    "long_locks": {
      "name": "Long Locks",
      "look": { "model": "models/beard.glb", "bones": "long_beard" }
    }
  }
}
```

Run `kiln cook` in the mod's folder. The guide goes through it, with the presets and every field:
[Hair, beards, tails and ribbons that move](https://frostdev.io/kiln/api/modding/strands.html).

## Step by step

1. **Model it.** Cloth is a primitive of its own (its own material slot in Blender) with real triangles: a quad strip, a
   cape. Chains are a line of bones of **your own skeleton**, each link with a length and nothing hanging below the last.
   Keep scale 1 everywhere.
2. **Say what moves** in `assets/physics.json`: for cloth, a `pin` per particle (1 holds it on the model, 0 lets it hang); for a chain,
   its first and last swinging bone. A creature's body block can hold the same entries.
3. **Cook it** like any model: a `model` step in `assets/cook.json` names the glTF, then `kiln build` (or `kiln cook` in the mod's
   folder). The cook refuses, naming the field, anything it can't write, and writes nothing then.
4. **Look at it in the game**: place, wear or spawn the thing, walk past it, turn, teleport and reload.
   `assets/cooked/cook-report.json` lists each model's cloth particles and chain joints.

## assets/physics.json

One file names every model's physics, by the model file's path in the mod:

```json
{ "format": 1,
  "models": {
    "models/banner.gltf": { "cloth": [ { "mesh": 0, "primitive": 0, "particleIds": [0, 1, 2, 3], "pin": [1, 1, 0, 0], "massKg": 0.3 } ] },
    "models/pendant.glb": { "chains": [ { "rootJoint": "pendant_0", "tipJoint": "pendant_2" } ] } } }
```

| Field | Default, range | Meaning |
|---|---|---|
| `mesh`, `primitive` | required | the glTF mesh and primitive, by index |
| `particleIds` | every vertex its own | equal ids weld the copies a UV or normal seam made |
| `pin` | required, 0 to 1 each | one per particle: 1 holds it on the model, 0 lets it hang; between is heavier and limits its motion |
| `massKg` | 1, 0.001 to 100 | the whole cloth's mass |
| `gravity`, `damping`, `stiffness` | 9.81, 0.4, 0.8 | cloth tuning |
| `colliders` | none | spheres and capsules in bind pose; on a skinned model each names the joint it follows; up to 32 spheres work, a capsule counting two (above that the game uses none of them; since 0.2.0-dev.33.29 the cook warns instead of refusing) |
| `rootJoint`, `tipJoint` | required | a chain from the first joint that swings to the last, along one branch |
| `particleMassKg`, `damping`, `stiffness`, `bendStiffness` | 1, 0.01, 10000, 5 | chain tuning |
| `particleRadius` | 0 m | the size of a chain joint against its colliders |
| `colliders` (chain, since 0.2.0-dev.33.28) | none, up to 4 | spheres the chain does not pass through; the game reads no capsule for a chain |
| `gravityScale`, `angleLimit`, `reach`, `inertia` (chain, since 0.2.0-dev.33.34) | 1, none, 1 to 3 m, 0.2 | how much gravity pulls, how far each link may bend and move, how much of the body's motion it takes over |
| `wind` (chain, since 0.2.0-dev.33.42) | 0, 0 to 10 (more warns) | how much the game's breeze moves the chain, also while the character stands: 0.5 is a good start for hair, 1 suits long loose hair |
| `bendStiffnessTipScale`, `angleLimits`, `inertiaVertical`, `angularInertia`, `centrifugalInertia`, `friction`, `restCurvatureScale`, `stretchLimit`, `compressionLimit` (chain, since 0.2.0-dev.33.43) | all optional | stiff at the root and loose at the tip, a limit for each bend, and how much the chain follows a jump or a turn |

Everything else is fixed by Kiln (drag, the solver rate and so on). The wind moves cloth by itself and a chain only with its
own `wind`, which nobody has judged in a game yet. The character in the inventory, at the barber and in character creation
should have room for 256 chains, all that it wears together (since 0.2.0-dev.33.42; the game alone has 32). Since that version
models with chains and blend shapes are also prepared much faster. A model with cloth is still prepared the slow way, so
keep cloth in a small model of its own. The `ModelPhysics` sample in the Kiln repository shows the banner and the pendant. All fields:
[Physics in the models guide](https://frostdev.io/kiln/api/modding/models.html#physics).

The nine settings of 0.2.0-dev.33.43 also work in a bone set's `swing`. They should make a line easier to keep stiff at
the root and loose at the tip. A mod that uses one needs `"kiln": ">=0.2.0-dev.33.43"`. Nobody has seen them move in a
real game yet.

**From Blender.** `tools/modelcook/blender/kiln_physics_export.py` writes a model's entry from what you painted: a vertex
group `pin` on the cloth mesh and the bone names of each chain, and exports the glTF so the ids match.

## On a creature's body

A creature's body of your own ([Creature blocks](/kiln/wiki/blocks)) carries the same entries as `cloth` and `chains` (a model's
physics come from one place: a body or `physics.json`, never both). Written as C# records:

```csharp
new BodyBlock
{
    Model = "models/caped.glb",
    Cloth = [new ModelClothBlock { Mesh = 0, Primitive = 1, Pin = [1, 1, 1, 0, 0, 0], MassKg = 0.8,
                                   Colliders = [new ClothCapsuleBlock(new(0, 1.2, 0.1, 0.15, "spine"), new(0, 0.7, 0.1, 0.12, "spine"))] }],
    Chains = [new ModelChainBlock { RootJoint = "tail_0", TipJoint = "tail_3", ParticleMassKg = 0.5 }],
}
```

The cook reads bodies from `blocks/*.json` only: a body that carries cloth or chains is refused at `Define` unless its model
was cooked with exactly these, so build the mod again after changing them. Keep the body's scale unset or 1. A game body keeps its own
physics (`Cloth` and `Chains` are refused there). A roster NPC's [authored body](/kiln/wiki/survivors#a-body-of-your-own)
has a boot build of its own: writing cloth or chains for it is not evidence that the body is built or drawn yet.

## What the cook checks

Each error and warning names the field. Since **0.2.0-dev.33.30** the cook stops only for what the game's format or this
version can't write; what is only beyond what we have tried warns and is cooked as you ask. The ranges in the table above
are the ones known to work.

- **Cloth:** every triangle has an area, a face appears once (no back faces), an edge is in at most two triangles, and every
  connected piece has a pinned particle. At most 65,535 particles per cloth mesh and 255 cloth meshes per model. A model with
  cloth has one LOD and no morph target on a cloth primitive. A scale other than 1 warns.
- **Chains** need a skeleton of the mod's own: the game's skeletons, the player's too, are moved by the game's animations,
  so none of their joints can swing. Bones of your own on the player's skeleton can
  ([Character bones](https://frostdev.io/kiln/api/modding/character-bones.html)). The root's parent stays animated, a chain has 2 to 8 joints and no joint swings in two
  chains. A joint hanging below a swinging one, or a clip that animates a swinging joint, warns: it is known to work
  without them.
- A cloth vertex weighted to a swinging joint warns: the cloth follows the joint's animated pose, not the swing.
- Not written: sleeves, simulated morph targets, per-vertex stiffness, a second cloth LOD.

**The fabric is Kiln's own, not the game's cooker.** Every triangle edge is a distance constraint, each particle is
tethered to its nearest pinned one, and the mass is spread by area. It may hang stiffer or looser than the game's own
cloth. A game update that moves the game's cloth or chain types makes the cook refuse physics for that build; models
without physics cook as before.
