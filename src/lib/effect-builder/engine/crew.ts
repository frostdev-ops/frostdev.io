// Who stands on the stage, and the places effects take from them. Somebody who goes over the ground takes along what stands at them, by the rules of the
// library (Painter.Start and Show.Place there; way.rs and theater.rs of Glimmer for desktop).
import type { Actor, Setup } from '../types.ts';
import type { Given } from '../model/library.ts';
import { actorOf, ENDS, PERSON, type End } from '../model/staging.ts';
import { mount, Somebody } from './figure.ts';
import { socketsOf } from '../model/gear.ts';
import { BEHIND, inHand, lined, placeAt, spotsAt, type Part, type Spots } from './rules.ts';
import { inside, turnOf, type Frame } from './rig.ts';
import { degrees, join, minus, plus, times, turned, type V3 } from './turn.ts';

const RATE = 60;
/** Ten minutes of a hand: with more than that known it begins anew. */
const KNOWN = 36_000;
type Both<T> = Record<End, T>;
const both = <T>(make: (end: End) => T): Both<T> => ({ caster: make('caster'), target: make('target') });
const along = (z: number): V3 => [0, 0, z];

/** Tick n ends with the births sampled at tick n - 1. The model and camera must show that pose too. */
export const carriedTick = (tick: number) => Math.max(0, tick - 1);

export class Crew {
  private who: Both<Somebody | null> = { caster: null, target: null };
  /** what they do, as text: the same text, the same way */
  private said: Both<string> = { caster: '', target: '' };
  private hands: Both<Map<number, V3>> = both(() => new Map());
  private places = new Map<number, Spots>();
  private poses = new Map<number, Frame[]>();
  private setup!: Setup;
  /** ms of the time line at which what is shown begins */
  private origin = 0;

  constructor(setup: Setup) { this.set(setup, 0); }
  /** true: somebody is another one now, or does something else. */
  set(setup: Setup, origin: number): boolean {
    const had = this.said, rest = JSON.stringify([setup.on_joints, setup.distance, origin]);
    this.said = both((end) => rest + JSON.stringify(setup[end]));
    [this.setup, this.origin] = [setup, origin];
    let other = false;
    for (const end of ENDS) {
      if (had[end] === this.said[end]) continue;
      other = true;
      this.hands[end] = new Map();
      // with nobody there, a plain person stands where an effect goes
      const actor: Actor | null = setup[end] ?? (end === 'target' ? actorOf(PERSON) : null);
      this.who[end] = actor && new Somebody(actor, end, this.stands(end));
    }
    if (other) {
      this.places = new Map();
      this.poses = new Map();
    }
    return other;
  }
  private stands(end: End): number { return end === 'caster' ? 0 : this.setup.distance + BEHIND; }
  somebody(end: End): Somebody | null { return this.who[end]; }
  /** Meters along the way somebody has gone, so many ms after the beginning of what is shown. */
  gone(end: End, ms: number): number { return this.who[end]?.gone(this.origin + ms) ?? 0; }
  /** Another one in their place, to try something. */
  instead(end: End, actor: Actor): Somebody { return new Somebody(actor, end, this.stands(end)); }

  /** Where everything is so many ms after the beginning of what is shown. */
  private spots(ms: number): Spots {
    const had = this.places.get(ms);
    if (had) return had;
    const out = spotsAt(this.setup.distance), { caster, target } = this.who, t = this.origin + ms;
    if (caster) {
      const by = along(caster.gone(t));
      [out.feet, out.hand] = [plus(out.feet, by), plus(out.hand, by)];
      if (this.setup.on_joints) { const joints = caster.joints(t); out.hand = caster.socket('right_hand', joints) ?? out.hand; out.body = caster.socket('chest', joints); }
    }
    if (target) {
      const by = along(target.gone(t));
      [out.far, out.farChest] = [plus(out.far, by), plus(out.farChest, by)];
      if (this.setup.on_joints) {
        const joints = target.joints(t);
        out.farBody = target.socket('chest', joints);
        if (out.farBody) out.farChest = plus(out.farBody, along(-0.3));
        out.farHand = target.socket('right_hand', joints);
      }
    }
    this.places.set(ms, out);
    return out;
  }
  /** Somebody's right hand at a tick of what is shown. Worked out when it is asked for, and once. */
  private hand(end: End, tick: number): V3 | null {
    const known = this.hands[end], had = known.get(tick);
    if (had) return had;
    const one = this.who[end], t = this.origin + (tick * 1000) / RATE, at = one?.socket('right_hand', one.joints(t)) ?? null;
    if (known.size >= KNOWN) known.clear();
    if (at) known.set(tick, at);
    return at;
  }

  /** The parts with the places they get. What was thrown stays where the hand was when it began; what is in the hand, or stands at somebody who goes over
      the ground, goes along. given "place": the play stays where it began, whoever goes away from it. */
  give(parts: readonly Part[], given: Given): Part[] {
    const { caster, target } = this.who, goes = !!(caster?.goes || target?.goes), start = goes && given === 'place' ? this.spots(0) : null;
    return parts.flatMap((p) => {
      if (p.step.on && caster) {
        const { poses, origin } = this, { on, at } = p.step, from = Math.ceil(at * RATE / 1000 - 1e-6);
        return socketsOf(on, this.setup.caster).map((socket, i) => {
          const part = mount(socket, on === 'weapon' || on === 'offhand');
          const carrier = (t: number) => {
            const tick = from + Math.floor(Math.max(t, 0) * RATE + 1e-6);
            let pose = poses.get(tick);
            if (!pose) {
              // All layers and both hands use the same sample. Keep a short window for seeking.
              if (poses.size >= 240) poses.clear();
              poses.set(tick, pose = caster.joints(origin + tick * 1000 / RATE));
            }
            const frame = pose[part.joint], axis = (k: 0 | 1 | 2) => times(frame[k], 1 / caster.scale);
            const rotation = join(turnOf(axis(0), axis(1), axis(2)), part.turn);
            return { position: inside(frame, part.at), rotation, scale: caster.scale };
          };
          return { ...p, id: i ? p.id + ':left' : p.id, mirror: !!i, key: `${p.key} ${socket} ${at} ${this.said.caster}`, carrier };
        });
      }
      const { at } = p.step, spots = start ?? this.spots(at), here: Part = { ...p, spots }, end: End = (p.step.along ?? 0) >= 1 ? 'target' : 'caster';
      const held = !start && this.setup.on_joints && inHand(p) && !!this.who[end]?.body.sockets.right_hand, going = held || (goes && !start) ? this.going(here, held ? end : null) : null;
      // (only what changes the play: another stance is no matter of a ring on the ground)
      const first = placeAt(here, 0), key = going ? [lined(p) ? [this.said.caster, this.said.target] : this.said[end]] : [first.position, first.rotation, first.scale, p.flight === null ? null : spots.farChest].flat().map((x) => x && Math.round(x * 1e4));
      return { ...here, going, key: `${p.key} ${going ? at : ''} ${JSON.stringify(key)}` };
    });
  }
  /** How a part stays with the two while they move. held: whose hand it is in. */
  private going(p: Part, held: End | null): (t: number) => Spots {
    const { spots } = p, { at } = p.step, { caster, target } = this.who, from = Math.ceil((at / 1000) * RATE - 1e-6), then = both((end) => this.who[end]?.gone(this.origin + at) ?? 0), line = lined(p);
    return (t) => {
      const tick = from + Math.floor(Math.max(t, 0) * RATE + 1e-6), ms = this.origin + (tick * 1000) / RATE;
      const near = along((caster?.gone(ms) ?? 0) - then.caster), far = along((target?.gone(ms) ?? 0) - then.target);
      if (line) {
        // both ends follow, each from its feet and turned with the way between them. A shot leaves from where the hand was
        const a = plus(spots.feet, near), b = plus(spots.far, far), way = minus(b, a), turn = degrees((Math.atan2(way[0], way[2]) * 180) / Math.PI, 0);
        return { ...spots, feet: a, far: b, hand: p.flight !== null ? spots.hand : plus(a, turned(turn, minus(spots.hand, spots.feet))), farChest: plus(b, turned(turn, minus(spots.farChest, spots.far))) };
      }
      const hand = held && this.hand(held, tick);
      return {
        feet: plus(spots.feet, near), hand: held === 'caster' && hand ? hand : plus(spots.hand, near), body: spots.body && plus(spots.body, near),
        far: plus(spots.far, far), farChest: plus(spots.farChest, far), farBody: spots.farBody && plus(spots.farBody, far), farHand: held === 'target' && hand ? hand : spots.farHand && plus(spots.farHand, far),
      };
    };
  }
  /** Everybody as they stand at a moment. second: somebody has to be there to be hit. */
  standing(ms: number, second: boolean): { end: End; who: Somebody; joints: Frame[] }[] {
    return ENDS.flatMap((end) => { const who = this.who[end]; return who && (end === 'caster' || second || this.setup.target) ? [{ end, who, joints: who.joints(this.origin + ms) }] : []; });
  }
}
