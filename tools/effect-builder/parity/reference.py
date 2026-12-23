# SPDX-License-Identifier: MIT
"""Sprite records from Kiln's own compiled modules, for compare.mjs and records.test.mjs to hold the page's simulation against.

  KILN_SRC=<Kiln checkout> python3 -I reference.py <cooked folder> <plan.json> <out folder> [part/parts]

The cooked modules, with the library's hook shaders linked in, run in the SPIR-V interpreter of Kiln's test harness
(native/services/vfx/shaders/test): on the processor, one after the other, so that every run gives the same sprites in the same order.
On a graphics chip the order in the lists is the threads', and with it the random numbers.

plan.json: [{"name", "effect", "seed", "position", "rotation", "scale", "camera", "words", "ticks": [..], "stop"}], written by plan.mjs.
Also: "block", the effect's own text when the library has none of that name; "moves", metres a second; "later", {"tick", "words"}.
One file per run, <name>.json: the emitters' seeds, the parameter blocks, and for each tick the sprites (layer, position 3, rotation 4, scale 3,
colour 3, alpha, flipbook time) and lights.
"""
import json
import math
import os
import random
import struct
import sys
import time
import types
from pathlib import Path

os.environ.pop("KILN_GAME", None)
SRC = Path(os.environ["KILN_SRC"])
for p in ("native/services/vfx/shaders/test", "tools/vfxcook", "tools/kfc"):
    sys.path.insert(0, str(SRC / p))
for name in ("numpy", "render"):      # the harness draws pictures with these, nothing here does, and not every runner has them
    sys.modules[name] = types.ModuleType(name)
sys.modules["render"].SAMPLER = 2             # which sampler a sprite has; run() below writes its own number there
import kfc.contenthash  # noqa: E402

import harness  # noqa: E402
import spvsim  # noqa: E402
from cooked import Cooked  # noqa: E402
from harness import KU, P  # noqa: E402

f32 = spvsim.f32
kfc.contenthash.content_hash = lambda data: None      # the cook has checked every file; again takes 20 s


class Sim(spvsim.Sim):
    """The interpreter with what the library's hooks use beyond Kiln's own modules, and with a quotient rounded to 32 bits like every
    other result: the harness keeps it in 64, which no graphics chip does."""

    def _alu(self, op, a, val):
        r = super()._alu(op, a, val)
        if op == 136:
            return tuple(f32(x) for x in r) if isinstance(r, tuple) else f32(r)
        return r

    def _glsl(self, n, x, t):
        if n == 26 and any(p < 0 for p in (x[0] if isinstance(x[0], tuple) else x[:1])):     # the harness's power stops at a number below 0
            a, b = (x[0], x[1]) if isinstance(x[0], tuple) else (x[:1], x[1:2])
            r = tuple(f32(p ** q) if p >= 0 else math.nan for p, q in zip(a, b))
            return r if isinstance(x[0], tuple) else r[0]
        one = {11: math.radians, 21: math.tan, 16: math.asin, 17: math.acos, 18: math.atan, 28: math.log, 29: lambda p: 2.0 ** p, 30: math.log2}.get(n)
        if one is None:
            return super()._glsl(n, x, t)

        def safe(p):
            try:
                return f32(one(p))
            except (ValueError, OverflowError):
                return -math.inf if n in (28, 30) and p == 0 else math.nan
        return tuple(safe(p) for p in x[0]) if isinstance(x[0], tuple) else safe(x[0])


_sims = {}


def cached(code):
    key = bytes(code)
    if key not in _sims:
        _sims[key] = Sim(code)
    return _sims[key]


harness.Sim = cached


def run(cooked, effects, emitter, r):
    v = effects[r["effect"]]
    entries, data = cooked.entries(v)
    data = bytearray(data)
    for x in v["meshes"]:
        struct.pack_into("<I", data, x["patchPoint"]["resourceDataRange"]["start"], 1)
    layer, blocks = 0, []
    for e, raw in zip(entries, v["particles"]):
        at = raw["evaluateParametersGpuResourceDataRange"]
        block = bytes(data[at["start"]:at["start"] + at["count"]])
        if e.depth:
            struct.pack_into("<I", data, at["start"] + P["KS_SAMPLER"], layer)     # the record's sampler says whose sprite it is
            layer += 1
        elif e.child:
            e.sim = emitter
        blocks.append(block.hex())
    w = harness.World(entries, resource=bytes(data), meshes=[(0, 0, 0, 0, 0.0)] + [(0, 0, 6, 4, 0.7071)] * 2, cap=8192, light_cap=8, seed=r["seed"])
    place = dict(position=tuple(r["position"]), scale=(r["scale"],) * 3, orientation=tuple(r["rotation"]))
    w.set_instance(flags=1, **place)
    if r.get("words"):
        w.set_play(**r["words"])
    for i in range(4):
        w.buf[(1, 0)].put_f32(KU["camera_orientation"] + 4 * i, r["camera"][i])
    dice = random.Random(r["seed"])
    seeds = [dice.getrandbits(32) for e in entries if e.depth == 0]
    moments, buf = [], w.buf[harness.TRANSPARENT[3]]
    for tick in range(1, max(r["ticks"]) + 1):
        if r.get("moves"):
            place["position"] = tuple(p + v * (tick - 1) / 60 for p, v in zip(r["position"], r["moves"]))
        if r.get("later") and tick == r["later"]["tick"]:
            w.set_play(**r["later"]["words"])
        if r.get("moves") or r.get("stop") == tick:
            w.set_instance(flags=1 if r.get("stop") is None or tick < r["stop"] else 0, **place)
        w.tick(shuffle=False)
        if tick not in r["ticks"]:
            continue
        sprites = []
        for k in range(w.counter(w.draw_counters["count"])):
            b = 176 * k
            # rounded to nine digits, which is all a 32 bit number has
            sprites.append([buf.u32(b + 32)] + [float(f"{buf.f32(b + 4 * i):.9g}") for i in (11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 42)])
        lights = []
        for k in range(w.counter(w.draw_counters["light"])):
            raw = bytes(w.buf[harness.LIGHTS].data[52 * k:52 * k + 24])
            x, y, z, _, radius, g, red, _, blue = struct.unpack("<3f6e", raw)
            lights.append([x, y, z, radius, red, g, blue])
        alive = [w.counter(w.active_counter(c)) for c, e in zip(w.chunks, entries) if e.depth]
        moments.append(dict(tick=tick, alive=alive, sprites=sprites, lights=lights))
    return dict(r, seeds=seeds, blocks=blocks, moments=moments)


def main():
    folder, plan, out = sys.argv[1], json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3])
    part, parts = (int(x) for x in sys.argv[4].split("/")) if len(sys.argv) > 4 else (0, 1)
    out.mkdir(parents=True, exist_ok=True)
    cooked = Cooked(folder)
    cooked.blobs = {"-".join([k.split("-")[0], *(x.zfill(8) for x in k.split("-")[1:])]): v for k, v in cooked.blobs.items()}
    for i, (m, _, _) in enumerate(cooked.by_type("keen::RenderTextureResource")):
        cooked.slots[m["guid"]] = i + 1
    effects = {cooked.names[m["guid"]]["name"]: v for m, _, v in cooked.by_type("keen::VfxResource")}
    emitter = cached((SRC / "native/services/vfx/shaders/build/kiln_emitter.spv").read_bytes())
    # the plan is sorted by weight: every part gets some of the heavy ones
    for r in plan[part::parts]:
        began = time.time()
        try:
            done = run(cooked, effects, emitter, r)
        except Exception as e:      # one that the interpreter cannot do is no reason to leave the rest out
            print(f"{r['name']}: FAILED {type(e).__name__} {e}", flush=True)
            continue
        (out / f"{r['name']}.json").write_text(json.dumps(done, separators=(",", ":")) + "\n")
        print(f"{r['name']}: {[len(m['sprites']) for m in done['moments']]} sprites, {time.time() - began:.0f} s", flush=True)


main()
