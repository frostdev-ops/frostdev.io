// The C# that plays a step's keyframes without the library: the play is moved with Vfx.Move and changed with Vfx.Set while it runs,
// thirty times a second (on a server each change is a message to the players near). Its easing and curve are those of keys.ts, in
// float as there. What is moved cannot be attached to a body, so on somebody it follows their position.
import type { Ease, Key, StepKeys } from '../types.ts';
import { EASES, keysLength, stepAt } from './keys.ts';
import { linear, round } from './values.ts';

const f = (n: number): string => `${round(n)}f`;
const ease = (e: Ease | undefined): number => EASES.indexOf(e ?? 'line');

/** One track as rows of numbers: { milliseconds, the values..., how it goes on }. */
function rows<T>(keys: readonly Key<T>[], values: (to: T) => number[]): string {
  return `[${keys.map((k) => `[${[k.at, ...values(k.to)].map((n) => f(n)).join(', ')}, ${ease(k.ease)}]`).join(', ')}]`;
}

/** What the generated code needs to know of one step's motion. */
export interface Moving {
  keys: StepKeys;
  /** the step's speed: the keys run so much faster */
  speed: number;
  /** the step's own turn, degrees */
  yaw: number;
  pitch: number;
  /** what the play is given as a parameter before any key: size, brightness and count multiply them */
  base: { size: number; brightness: number; count: number };
}
/** true: it goes somewhere or turns, so it has to be moved. */
export const moves = (keys: StepKeys): boolean => keys.place !== undefined || keys.turn !== undefined;

/** The number of sprites at the start, which the play is given: later keys only change what appears after them. */
export const countAtStart = (keys: StepKeys, base: number): number => base * stepAt(keys, 0).count;

/** The motion as a C# field. */
export function motionField(name: string, of: string, m: Moving): string {
  const k = m.keys;
  const lines: string[] = [];
  const track = <T>(field: string, have: Key<T>[] | undefined, values: (to: T) => number[]) => {
    if (have) lines.push(`${field} = ${rows(have, values)},`);
  };
  track('Way', k.place, (p) => [...p]);
  if (k.curved && k.place) lines.push('Curved = true,');
  track('Turn', k.turn, (t) => [...t]);
  track('Size', k.size, (v) => [v]);
  track('Brightness', k.brightness, (v) => [v]);
  track('Count', k.count, (v) => [v]);
  track('Tint', k.tint, (hex) => linear(hex));
  if (k.loop) lines.push('Loop = true,');
  const numbers: [string, number, number][] = [['Length', keysLength(k), 0], ['Speed', m.speed, 1], ['Yaw', m.yaw, 0], ['Pitch', m.pitch, 0],
    ['BaseSize', m.base.size, 1], ['BaseBrightness', m.base.brightness, 1], ['BaseCount', m.base.count, 1]];
  for (const [field, value, usual] of numbers) if (round(value) !== usual) lines.push(`${field} = ${f(value)},`);
  return `// the keyframes of "${of}": { milliseconds, value, how it goes on (0 straight, 1 soft, 2 starts gently, 3 ends gently, 4 holds) }
    private static readonly Motion ${name} = new()
    {
        ${lines.join('\n        ')}
    };`;
}

/** The class and the functions every motion shares. */
export function motionHelpers(body: boolean): string[] {
  const helpers = [
    // every field has a value here, or the compiler warns about those no step of yours uses
    `private sealed class Motion
    {
        public float[][]? Way = null, Turn = null, Size = null, Brightness = null, Count = null, Tint = null;
        public bool Curved = false, Loop = false;
        public float Length = 0, Yaw = 0, Pitch = 0;
        public float Speed = 1, BaseSize = 1, BaseBrightness = 1, BaseCount = 1;
    }`,
    `// Moves and changes one play along its keyframes, for so many seconds. place says where it is that long after its start.
    private static async Task Animate(VfxHandle play, Motion m, double seconds, Func<double, (WorldPosition At, Quaternion Facing)?>? place = null)
    {
        var start = Environment.TickCount64;
        float size = float.NaN, brightness = float.NaN, count = float.NaN;
        (byte, byte, byte)? color = null;
        for (var passed = 0.0; passed <= seconds; passed = (Environment.TickCount64 - start) / 1000.0)
        {
            var ms = passed * 1000 * m.Speed;
            if (m.Loop && m.Length > 0) ms %= m.Length;
            if (place is not null)
            {
                if (place(passed) is not { } now) break;   // gone
                var way = m.Way is null ? default : new Vector3(Value(m.Way, ms, 1, m.Curved), Value(m.Way, ms, 2, m.Curved), Value(m.Way, ms, 3, m.Curved));
                var turn = Turned(m.Yaw + (m.Turn is null ? 0 : Value(m.Turn, ms, 1)), m.Pitch + (m.Turn is null ? 0 : Value(m.Turn, ms, 2)));
                if (Vfx.Move(play, Moved(now.At, Vector3.Transform(way, now.Facing)), now.Facing * turn) == VfxMoveResult.NotFound) return;
            }
            // never 0: a sprite of no size is nowhere, and the game takes it away for good
            if (m.Size is not null && Math.Max(m.BaseSize * Value(m.Size, ms, 1), 0.01f) is var s && s != size) Vfx.Set(play, "size", size = s);
            if (m.Brightness is not null && m.BaseBrightness * Value(m.Brightness, ms, 1) is var b && b != brightness) Vfx.Set(play, "brightness", brightness = b);
            if (m.Count is not null && m.BaseCount * Value(m.Count, ms, 1) is var c && c != count) Vfx.Set(play, "count", count = c);
            if (m.Tint is not null)
            {
                var next = (R: Srgb(Value(m.Tint, ms, 1)), G: Srgb(Value(m.Tint, ms, 2)), B: Srgb(Value(m.Tint, ms, 3)));
                if (next != color) { color = next; Vfx.Set(play, "color", new Color(next.R, next.G, next.B)); }
            }
            await Task.Delay(33);
        }
    }`,
    `// what one column of a track holds after so many milliseconds; curved: through its keys in a curve (Catmull-Rom)
    private static float Value(float[][] keys, double ms, int column, bool curved = false)
    {
        var i = 0;
        while (i + 1 < keys.Length && ms >= keys[i + 1][0]) i++;
        var a = keys[i];
        var b = keys[Math.Min(i + 1, keys.Length - 1)];
        var u = b[0] > a[0] ? Math.Clamp((float)((ms - a[0]) / (b[0] - a[0])), 0f, 1f) : 0f;
        u = (int)a[^1] switch { 1 => u * u * (3 - 2 * u), 2 => u * u, 3 => 1 - (1 - u) * (1 - u), 4 => 0, _ => u };
        float p1 = a[column], p2 = b[column];
        if (!curved) return p1 + (p2 - p1) * u;
        float p0 = keys[Math.Max(i - 1, 0)][column], p3 = keys[Math.Min(i + 2, keys.Length - 1)][column];
        return 0.5f * (2 * p1 + u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))));
    }`,
    `private static Quaternion Turned(float yaw, float pitch) => Quaternion.CreateFromYawPitchRoll(yaw * MathF.PI / 180, -pitch * MathF.PI / 180, 0);`,
    `// colors are mixed in linear light and handed to the game as they are written
    private static byte Srgb(float v) => (byte)MathF.Round(255 * Math.Clamp(v <= 0.0031308f ? v * 12.92f : 1.055f * MathF.Pow(v, 1 / 2.4f) - 0.055f, 0f, 1f));`,
  ];
  if (body)
    helpers.push(
      `// the code runs for the server's world, not for this player's screen
    private static bool OnServer => Client.IsDedicatedServer || (Client.IsHosting && Game.IsTickThread && !Client.IsClientThread);`,
      `// where somebody stands, in the world this code runs for; null once they are gone
    private static WorldPosition? Where(EntityId who) => OnServer ? World.Position(who) : ClientItems.ReadsAvailable ? ClientItems.Position(who) : null;`,
      `// beside somebody, this far from their feet, turned the way they look. A player's own game cannot tell yet, so it is north there.
    private static (WorldPosition, Quaternion)? Beside(EntityId who, Vector3 offset)
    {
        if (Where(who) is not { } feet) return null;
        var facing = OnServer ? Turned((float)(World.Transform(who)?.YawDegrees ?? 0), 0) : Quaternion.Identity;
        return (Moved(feet, Vector3.Transform(offset, facing)), facing);
    }`,
    );
  return helpers;
}
