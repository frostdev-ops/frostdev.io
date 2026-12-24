// SPDX-License-Identifier: MIT
// Turns a compiled hook module of the effect library (mod/shaders/build/*.spv, what the game runs) into plain JavaScript, one function per
// motion and hook. Nothing is rewritten by hand: SPIR-V in, the same arithmetic in the same order out, every step rounded to 32 bits.
//
// Needs spirv-dis, spirv-as and spirv-opt (SPIRV-Tools) on the PATH. Only the importer runs this, the site's build does not.
//
// How: the module's stub entry is replaced by one that takes the three structs of kiln_hooks.hlsl as inputs and gives them back as outputs.
// spirv-opt puts the functions into one and takes the memory out. It gets only passes that leave floating point alone: folding a * b * c would
// change the last bit, and noise made by hashing makes a new number of that. Then each motion gets its own copy, in which its number is known,
// so what belongs to the others falls away. What is left is written down as expressions.
//
// One function stays a function: kiln_noise. A swirl reads it twelve times, and written out in place each time it makes functions of 35 KB,
// which a browser runs slowly for the first second. Its calls go through spirv-opt as the distance of the point to itself, which no
// hook asks for.
//
// The game gives a hook only so many turns of its loops (guard below), so the same limit is written in here.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The order of the context's numbers in the array every function gets as C. engine/sim.ts has the same places.
export const CONTEXT = [
  ['dt', 1], ['origin', 3], ['rotation', 4], ['scale', 1], ['wind', 3], ['sun', 3], ['tint', 3], ['alpha', 1], ['size', 1], ['speed', 1],
  ['brightness', 1], ['count', 1], ['user0', 4], ['user1', 4], ['index', 1],
];
// ... of a sprite's numbers in S, and of a look's in L
export const SPRITE = [['position', 3], ['age', 1], ['velocity', 3], ['life', 1], ['roll', 1], ['spin', 1], ['aux', 1]];
export const LOOK = [['scale', 3], ['alpha', 1], ['color', 3], ['roll', 1]];
const places = (list) => { const out = {}; let at = 0; for (const [name, n] of list) { out[name] = at; at += n; } return out; };

const MEMORY = ['--convert-local-access-chains', '--eliminate-local-single-block', '--eliminate-local-single-store', '--ssa-rewrite'];
const SAFE = ['--merge-return', '--inline-entry-points-exhaustive', '--eliminate-dead-functions', '--private-to-local', '--scalar-replacement=0', ...MEMORY,
  '--ccp', '--eliminate-dead-branches', '--merge-blocks', '--scalar-replacement=0', ...MEMORY,
  // an access chain nobody reads keeps its variable in memory, so the dead code goes before the second round
  '--eliminate-dead-code-aggressive', '--scalar-replacement=0', ...MEMORY, '--ccp', '--eliminate-dead-branches', '--merge-blocks', '--local-redundancy-elimination',
  '--redundancy-elimination', '--eliminate-dead-code-aggressive', '--cfg-cleanup'];
const AGAIN = ['--ccp', '--eliminate-dead-branches', '--merge-blocks', '--redundancy-elimination', '--eliminate-dead-code-aggressive', '--cfg-cleanup'];

function tools(folder) {
  let n = 0;
  const run = (tool, args, output) => { execFileSync(tool, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }); return output; };
  return {
    dis: (file) => execFileSync('spirv-dis', ['--raw-id', '--no-color', '--no-indent', file], { encoding: 'utf8', maxBuffer: 1 << 28 }),
    as: (text) => { const a = join(folder, `${n}.spvasm`), b = join(folder, `${n++}.spv`); writeFileSync(a, text); return run('spirv-as', ['--preserve-numeric-ids', '--target-env', 'spv1.5', a, '-o', b], b); },
    opt: (file, passes) => { const out = join(folder, `${n++}.o.spv`); return run('spirv-opt', [...passes, file, '-o', out], out); },
  };
}

const struct = (lines, name) => { const id = lines.map((l) => l.match(/^OpName (%\d+) "([^"]*)"/)).find((m) => m && m[2] === name); if (!id) throw new Error(`no struct ${name}`); return id[1]; };
const typeOf = (lines, start) => { const l = lines.find((x) => new RegExp(`^%\\d+ = ${start}$`).test(x)); return l && l.split(' ')[0]; };

// What Kiln's cooker does to the loops of a hook module when it links it into the game's (native/services/vfx/cook/spvlink.cpp): one counter for
// the whole call of a hook, one up at the head of every loop, and past the cap the loop is left. The cap is a budget of instructions divided by the
// longest hook, every call counted once. The counter is not set back between two calls of the same function, so this changes what a sprite does.
const BUDGET = 16384;
/** The module with that counter: { text, counter, cap }, cap 0 when no hook has a loop. */
export function guard(text) {
  const lines = text.split('\n'), functions = new Map(), hooks = [];
  const fixed = new Set(lines.map((l) => l.match(/^(%\d+) = Op(?:Spec)?Constant/)?.[1]).filter(Boolean));
  let f = null;
  for (const l of lines) {
    const named = l.match(/^OpName (%\d+) "kiln_hook_(?:spawn|update|draw)\(/);
    if (named) hooks.push(named[1]);
    const words = l.split(' '), start = words[2] === 'OpFunction', op = words[1] === '=' ? words[2] : words[0], args = words[1] === '=' ? words.slice(4) : words.slice(1);
    if (start) { functions.set(words[0], f = { own: 0, calls: [], loops: 0 }); continue; }
    if (op === 'OpFunctionEnd') { f = null; continue; }
    if (!f || !op || /^Op(FunctionParameter|Label|Line|NoLine|Nop)$/.test(op)) continue;
    f.own++;
    if (op === 'OpFunctionCall') f.calls.push(args[0]);
    else if (op === 'OpLoopMerge') { f.own += 6; f.loops++; }
    else if (op === 'OpVectorExtractDynamic' || op === 'OpVectorInsertDynamic') f.own += fixed.has(args[op === 'OpVectorExtractDynamic' ? 1 : 2]) ? 0 : 1;
    else if (op === 'OpAccessChain' || op === 'OpInBoundsAccessChain') f.own += args.slice(1).filter((a) => !fixed.has(a)).length;
  }
  const total = (id, what) => functions.get(id)[what] + functions.get(id).calls.reduce((n, c) => n + total(c, what), 0);
  if (!hooks.some((h) => total(h, 'loops'))) return { text, counter: null, cap: 0 };
  const noise = lines.map((l) => l.match(/^OpName (%\d+) "kiln_noise\(/)?.[1]).find(Boolean);
  if (noise && total(noise, 'loops')) throw new Error('kiln_noise has a loop, and it is written as a function that does not count');
  const cap = Math.max(1, Math.floor(BUDGET / Math.max(...hooks.map((h) => total(h, 'own')))));
  let next = Math.max(...[...text.matchAll(/%(\d+)/g)].map((m) => +m[1])) + 1;
  const id = () => `%${next++}`, extra = [];
  const need = (what) => { const have = lines.find((l) => l.replace(/^%\d+ = /, '') === what && l !== what); if (have) return have.split(' ')[0]; const n = id(); extra.push(`${n} = ${what}`); return n; };
  const uint = need('OpTypeInt 32 0'), bool = need('OpTypeBool'), zero = need(`OpConstant ${uint} 0`), one = need(`OpConstant ${uint} 1`), most = need(`OpConstant ${uint} ${cap}`);
  const pointer = need(`OpTypePointer Private ${uint}`), counter = id();
  extra.push(`${counter} = OpVariable ${pointer} Private ${zero}`);
  const out = [];
  for (let k = 0; k < lines.length; k++) {
    const merge = lines[k].match(/^OpLoopMerge (%\d+) /)?.[1];
    if (lines[k].includes(' = OpFunction ') && extra.length) out.push(...extra.splice(0));
    if (!merge) { out.push(lines[k]); continue; }
    if (lines[lines.findIndex((l) => l === `${merge} = OpLabel`) + 1] === 'OpUnreachable') throw new Error('a loop that only the cap ends');
    const before = id(), now = id(), ok = id(), [op, a, b, c] = lines[k + 1].split(' ');
    out.push(`${before} = OpLoad ${uint} ${counter}`, `${now} = OpIAdd ${uint} ${before} ${one}`, `OpStore ${counter} ${now}`, `${ok} = OpULessThanEqual ${bool} ${now} ${most}`);
    if (op === 'OpBranch') out.push(lines[k], `OpBranchConditional ${ok} ${a} ${merge}`);
    else if (c === merge) { const both = id(); out.push(`${both} = OpLogicalAnd ${bool} ${a} ${ok}`, lines[k], `OpBranchConditional ${both} ${b} ${c}`); }
    else if (b === merge) { const over = id(), either = id(); out.push(`${over} = OpLogicalNot ${bool} ${ok}`, `${either} = OpLogicalOr ${bool} ${a} ${over}`, lines[k], `OpBranchConditional ${either} ${b} ${c}`); }
    else throw new Error(`a loop head Kiln would refuse: ${lines[k + 1]}`);
    k++;
  }
  return { text: out.join('\n'), counter, cap };
}

/** The module with a new entry that runs one hook on inputs. */
function entry(text, hook, counter) {
  let lines = text.split('\n').filter((l) => l && !l.startsWith(';'));
  let next = Math.max(...[...text.matchAll(/%(\d+)/g)].map((m) => +m[1])) + 1;
  const id = () => `%${next++}`;
  const sprite = struct(lines, 'KilnSprite'), context = struct(lines, 'KilnContext');
  let look; try { look = struct(lines, 'KilnLook'); } catch { look = null; }
  const main = lines.find((l) => l.startsWith('OpEntryPoint')).match(/%\d+/)[0];
  const stub = lines.map((l) => l.match(/^OpName (%\d+) "@cs_main\(/)).find(Boolean)?.[1];
  const named = (name) => lines.map((l) => l.match(/^OpName (%\d+) "([^("]*)\(/)).find((m) => m && m[2] === name)?.[1];
  const noise = named('kiln_noise'), target = hook === 'noise' ? noise : named(`kiln_hook_${hook}`);
  if (!target) return null;
  // the old entry goes
  const out = [];
  let skip = false;
  for (const l of lines) {
    const f = l.match(/^(%\d+) = OpFunction /);
    if (f && (f[1] === main || f[1] === stub)) skip = true;
    if (!skip && !/^Op(Name|MemberName|Source|SourceExtension|ExecutionMode|EntryPoint|ModuleProcessed)\b/.test(l)) out.push(l);
    if (l === 'OpFunctionEnd') skip = false;
  }
  lines = out;
  if (noise && hook !== 'noise') {
    const set = lines.find((l) => / = OpExtInstImport "GLSL.std.450"/.test(l)).split(' ')[0], call = new RegExp(`^(%\\d+) = OpFunctionCall (%\\d+) ${noise} (%\\d+)$`);
    const vec3 = typeOf(lines, `OpTypeVector ${typeOf(lines, 'OpTypeFloat 32')} 3`);
    lines = lines.flatMap((l) => { const c = l.match(call); if (!c) return [l]; const p = id(); return [`${p} = OpLoad ${vec3} ${c[3]}`, `${c[1]} = OpExtInst ${c[2]} ${set} Distance ${p} ${p}`]; });
  }
  const decorations = [], globals = [], faces = [], names = new Map();
  const need = (pattern, make) => { const have = typeOf(lines, pattern) ?? globals.find((g) => new RegExp(`^%\\d+ = ${pattern}$`).test(g))?.split(' ')[0]; if (have) return have; const n = id(); globals.push(`${n} = ${make}`); return n; };
  const voidT = need('OpTypeVoid', 'OpTypeVoid'), bool = need('OpTypeBool', 'OpTypeBool'), uint = need('OpTypeInt 32 0', 'OpTypeInt 32 0'), float = need('OpTypeFloat 32', 'OpTypeFloat 32');
  const vec = (n) => need(`OpTypeVector ${float} ${n}`, `OpTypeVector ${float} ${n}`);
  const fn = need(`OpTypeFunction ${voidT}`, `OpTypeFunction ${voidT}`);
  const yes = need(`OpConstantTrue ${bool}`, `OpConstantTrue ${bool}`);
  const one = need(`OpConstant ${uint} 1`, `OpConstant ${uint} 1`), zero = need(`OpConstant ${uint} 0`, `OpConstant ${uint} 0`);
  const pointer = (kind, t) => need(`OpTypePointer ${kind} ${t}`, `OpTypePointer ${kind} ${t}`);
  let place = 0;
  const variable = (kind, t, name) => {
    const v = id();
    globals.push(`${v} = OpVariable ${pointer(kind, t)} ${kind}`);
    decorations.push(`OpDecorate ${v} Location ${place++}`);
    faces.push(v);
    names.set(v, name);
    return v;
  };
  const body = [];
  const input = (t, name) => { const v = variable('Input', t, name), r = id(); body.push(`${r} = OpLoad ${t} ${v}`); return r; };
  const make = (t, parts) => { const r = id(); body.push(`${r} = OpCompositeConstruct ${t} ${parts.join(' ')}`); return r; };
  if (hook === 'noise') {
    const p = id(), start = id(), r = id();
    body.push(`OpStore ${p} ${input(vec(3), 'p')}`, `${r} = OpFunctionCall ${float} ${target} ${p}`, `OpStore ${variable('Output', float, 'value')} ${r}`);
    return finish(start, [`${p} = OpVariable ${pointer('Function', vec(3))} Function`]);
  }
  const members = lines.find((l) => l.startsWith(`${context} = OpTypeStruct`)).split(' ').slice(3), play = members[8];
  const s0 = make(sprite, [input(vec(3), 'S.position'), input(vec(3), 'S.velocity'), input(float, 'S.age'), input(float, 'S.life'), input(float, 'S.roll'), input(float, 'S.spin'), input(float, 'S.aux'), input(uint, 'rng'), yes]);
  const p0 = make(play, [input(vec(3), 'C.tint'), input(float, 'C.alpha'), input(float, 'C.size'), input(float, 'C.speed'), input(float, 'C.brightness'), input(float, 'C.count')]);
  // hook ABI 2 has more at the end. The page has the index; the camera and the eight numbers are zero here, and a module that reads them is not
  // shown as it is in the game
  const nothing = (n) => need(`OpConstantNull ${vec(n)}`, `OpConstantNull ${vec(n)}`);
  const more = members.length > 12 ? [input(uint, 'C.index'), nothing(3), nothing(3), nothing(3), nothing(4), nothing(4)] : [];
  const c0 = make(context, [input(float, 'C.dt'), input(float, 't'), zero, input(vec(3), 'C.origin'), input(vec(4), 'C.rotation'), input(float, 'C.scale'), input(vec(3), 'C.wind'), input(vec(3), 'C.sun'), p0, input(vec(4), 'C.user0'), input(vec(4), 'C.user1'), zero, ...more]);
  const l0 = hook === 'draw' ? make(look, [input(vec(3), 'L.scale'), input(vec(3), 'L.color'), input(float, 'L.alpha'), input(float, 'L.roll'), yes]) : null;
  const locals = [], local = (t, value) => { const v = id(); locals.push(`${v} = OpVariable ${pointer('Function', t)} Function`); body.push(`OpStore ${v} ${value}`); return v; };
  const vs = local(sprite, s0), vc = local(context, c0), vl = l0 && local(look, l0);
  if (counter) body.push(`OpStore ${counter} ${zero}`);
  body.push(`${id()} = OpFunctionCall ${voidT} ${target} ${[vl, vs, vc].filter(Boolean).join(' ')}`);
  const back = id();
  const result = l0 ? look : sprite;
  body.push(`${back} = OpLoad ${result} ${vl ?? vs}`);
  const output = (t, index, name) => {
    let r = id();
    body.push(`${r} = OpCompositeExtract ${t} ${back} ${index}`);
    if (t === bool) { const u = id(); body.push(`${u} = OpSelect ${uint} ${r} ${one} ${zero}`); r = u; t = uint; }
    body.push(`OpStore ${variable('Output', t, name)} ${r}`);
  };
  if (l0) [[vec(3), 'L.scale'], [vec(3), 'L.color'], [float, 'L.alpha'], [float, 'L.roll'], [bool, 'return']].forEach(([t, n], i) => output(t, i, n));
  else [[vec(3), 'S.position'], [vec(3), 'S.velocity'], [float, 'S.age'], [float, 'S.life'], [float, 'S.roll'], [float, 'S.spin'], [float, 'S.aux'], [uint, 'rng'], [bool, 'return']].forEach(([t, n], i) => output(t, i, n));
  return finish(id(), locals);

  function finish(start, locals) {
  const firstFunction = lines.findIndex((l) => / = OpFunction /.test(l));
  const firstType = lines.findIndex((l) => / = OpType/.test(l));
  const model = lines.findIndex((l) => l.startsWith('OpMemoryModel'));
  const head = [...lines.slice(0, model + 1), `OpEntryPoint Vertex ${start} "main" ${[...faces, counter].filter(Boolean).join(' ')}`, ...lines.slice(model + 1, firstType), ...decorations, ...lines.slice(firstType, firstFunction), ...globals];
  return { text: [...head, `${start} = OpFunction ${voidT} None ${fn}`, `${id()} = OpLabel`, ...locals, ...body, 'OpReturn', 'OpFunctionEnd', ...lines.slice(firstFunction)].join('\n') + '\n', names };
  }
}

const motionOf = (v) => v.op === 'floor' && v.args[0].from === 'C.user0' && v.args[0].c === 0;
const KNOWN = {
  add: (a, b) => Math.fround(a + b), sub: (a, b) => Math.fround(a - b), mul: (a, b) => Math.fround(a * b), neg: (a) => -a, floor: Math.floor, abs: Math.abs,
  feq: (a, b) => a === b, fne: (a, b) => a !== b, fueq: (a, b) => !(a < b || a > b), lt: (a, b) => a < b, gt: (a, b) => a > b, le: (a, b) => a <= b, ge: (a, b) => a >= b,
  nge: (a, b) => !(a >= b), nle: (a, b) => !(a <= b), ngt: (a, b) => !(a > b), nlt: (a, b) => !(a < b), lnot: (a) => !a,
};
/**
 * What follows from the motion's number: every single value of the module that is a constant once floor(user0.x) is known. The hooks are compiled as
 * "precise", so spirv-opt does not work out one comparison of floats by itself. Id -> true, false or a number.
 */
function settled(m, motion) {
  const { of } = resolver(m), seen = new Map(), out = new Map();
  const value = (v) => {
    if (seen.has(v)) return seen.get(v);
    seen.set(v, undefined);                 // a phi can lead back to itself
    let r;
    if (v.op === 'const') r = v.value;
    else if (motionOf(v)) r = motion;
    else if (v.op === 'land' || v.op === 'lor') { const [a, b] = v.args.map(value), stop = v.op === 'lor'; r = a === stop || b === stop ? stop : a === !stop && b === !stop ? !stop : undefined; }
    else if (v.op === 'select') { const c = value(v.args[0]); r = c === undefined ? undefined : value(v.args[c ? 1 : 2]); }
    else if (KNOWN[v.op]) { const a = v.args.map(value); r = a.includes(undefined) ? undefined : KNOWN[v.op](...a); }
    seen.set(v, r);
    return r;
  };
  for (const i of m.list) {
    const k = i.type && m.types.get(i.type).k;
    if (k !== 'float' && k !== 'bool' || i.op === 'OpPhi' || i.op === 'OpCopyObject' || i.op === 'OpLoad') continue;
    const r = value(of(i.id)[0]);
    if (r !== undefined) out.set(i.id, r);
  }
  return out;
}
/** The module for one motion: what is settled becomes a constant, what nobody reaches any more goes, until nothing changes. */
function specialise(t, plain, names, motion) {
  for (let round = 0; round < 8; round++) {
    const m = parse(plain, names), values = settled(m, motion);
    if (!values.size) return plain;
    let next = Math.max(...[...plain.matchAll(/%(\d+)/g)].map((x) => +x[1])) + 1;
    const lines = plain.split('\n'), first = lines.findIndex((l) => / = OpFunction /.test(l)), extra = [], have = new Map();
    const constant = (type, v) => {
      const key = `${type} ${Object.is(v, -0) ? '-0' : v}`;
      if (!have.has(key)) { have.set(key, `%${next}`); extra.push(typeof v === 'boolean' ? `%${next++} = OpConstant${v ? 'True' : 'False'} ${type}` : `%${next++} = OpConstant ${type} ${Object.is(v, -0) ? '-0' : v}`); }
      return have.get(key);
    };
    const text = lines.map((l) => { const x = l.match(/^(%\d+) = Op\w+ (%\d+)/); return x && values.has(x[1]) ? `${x[1]} = OpCopyObject ${x[2]} ${constant(x[2], values.get(x[1]))}` : l; });
    text.splice(first, 0, ...extra);
    plain = t.dis(t.opt(t.as(text.filter((l) => { const x = l.match(/^OpDecorate (%\d+) NoContraction/); return !x || !values.has(x[1]); }).join('\n')), AGAIN));
  }
  return plain;
}

// ---- the optimised module, read ------------------------------------------------------------------------------------------
function parse(text, names) {
  const list = [], by = new Map(), types = new Map(), constants = new Map(), decls = new Map();
  let fn = 0, block = null;
  const blocks = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith(';') || line.startsWith('OpName') || line.startsWith('OpMemberName') || line.startsWith('OpSource')) continue;
    const words = line.match(/"[^"]*"|\S+/g);
    let id = null;
    if (words[1] === '=') { id = words[0]; words.splice(0, 2); }
    const op = words.shift();
    const i = { id, op, type: null, args: words };
    if (id && !/^OpType|^OpLabel|^OpExtInstImport|^OpString/.test(op)) i.type = i.args.shift();
    if (/^OpType/.test(op)) {
      const a = i.args;
      types.set(id, op === 'OpTypeFloat' ? { k: 'float', n: 1 } : op === 'OpTypeInt' ? { k: 'int', n: 1 } : op === 'OpTypeBool' ? { k: 'bool', n: 1 }
        : op === 'OpTypeVector' ? { k: 'vec', of: a[0], n: +a[1] } : op === 'OpTypeStruct' ? { k: 'struct', of: a } : op === 'OpTypePointer' ? { k: 'ptr', of: a[1], kind: a[0] } : { k: op });
    }
    if (op === 'OpConstant') constants.set(id, types.get(i.type).k === 'float' ? Math.fround(number(i.args[0])) : i.args[0] | 0);
    if (id) by.set(id, i);
    if (op === 'OpFunction') { fn++; continue; }
    if (fn) {
      if (op === 'OpLabel') { block = { id, list: [], phis: [], merge: null, loop: null, end: null }; blocks.push(block); continue; }
      if (op === 'OpFunctionEnd') { block = null; continue; }
      i.block = block;
      if (op === 'OpPhi') block.phis.push(i);
      else if (op === 'OpSelectionMerge') block.merge = i.args[0];
      else if (op === 'OpLoopMerge') block.loop = { merge: i.args[0], next: i.args[1] };
      else if (/^Op(Branch|BranchConditional|Switch|Return|Unreachable|Kill)$/.test(op)) block.end = i;
      else block.list.push(i);
      list.push(i);
    } else decls.set(id, i);
  }
  if (fn > 1) throw new Error(`${fn} functions are left`);
  return { list, by, types, constants, decls, blocks, names };
}
const number = (s) => {
  const hex = s.match(/^(-?)0x([\da-f.]+)p([+-]\d+)$/i);
  if (!hex) return Number(s);
  const [whole, part = ''] = hex[2].split('.');
  if (+hex[3] === 128) return hex[2] === '1' ? (hex[1] ? -Infinity : Infinity) : NaN;
  return (hex[1] ? -1 : 1) * (parseInt(whole, 16) + (part ? parseInt(part, 16) / 16 ** part.length : 0)) * 2 ** +hex[3];
};

// ---- written down ------------------------------------------------------------------------------------------------------
// Every scalar is a node: a leaf (a constant, an input, a phi) or an operation on nodes. A vector is a list of nodes.
function resolver(m) {
  const { types, constants, names } = m;
  const cat = { S: places(SPRITE), C: places(CONTEXT), L: places(LOOK) };
  const flat = (t) => { const y = types.get(t); return y.k === 'vec' ? Array(y.n).fill(y.of) : y.k === 'struct' ? y.of.flatMap(flat) : [t]; };
  const values = new Map(), inputs = new Map();
  let serial = 0;
  const node = (kind, op, args, block, extra) => ({ n: serial++, kind, op, args, block, ...extra });
  const literal = (kind, value) => node(kind, 'const', [], null, { value });
  const float = (v) => literal('float', v);

  function of(id) {
    if (values.has(id)) return values.get(id);
    const i = m.by.get(id);
    if (!i) throw new Error(`no value ${id}`);
    let v;
    if (i.op === 'OpConstant') v = [literal(types.get(i.type).k, constants.get(id))];
    else if (i.op === 'OpConstantTrue' || i.op === 'OpConstantFalse') v = [literal('bool', i.op === 'OpConstantTrue')];
    else if (i.op === 'OpConstantComposite') v = i.args.flatMap(of);
    else if (i.op === 'OpConstantNull' || i.op === 'OpUndef') v = flat(i.type).map((t) => { const k = types.get(t).k; return literal(k, k === 'bool' ? false : 0); });
    else if (i.op === 'OpPhi') { v = flat(i.type).map((t, c) => node(types.get(t).k, 'phi', [], i.block, { of: i, c })); values.set(id, v); return v; }
    else v = compute(i);
    values.set(id, v);
    return v;
  }
  const member = (t, path) => { let at = 0; for (const p of path) { const y = types.get(t); const k = +p; if (y.k === 'vec') { at += k; t = y.of; } else { for (let j = 0; j < k; j++) at += flat(y.of[j]).length; t = y.of[k]; } } return [at, flat(t).length]; };

  function compute(i) {
    const b = i.block, kinds = flat(i.type).map((t) => types.get(t).k);
    const each = (op, ...lists) => kinds.map((kind, c) => node(kind, op, lists.map((l) => l.length === 1 ? l[0] : l[c]), b));
    const wide = (op, ...lists) => Array.from({ length: Math.max(...lists.map((l) => l.length)) }, (_, c) => node(kinds[0], op, lists.map((l) => l.length === 1 ? l[0] : l[c]), b));
    const a = i.args;
    switch (i.op) {
      case 'OpLoad': {
        const face = names.get(a[0]);
        if (!face) throw new Error(`a load from memory is left: ${a[0]}`);
        if (!inputs.has(a[0])) inputs.set(a[0], kinds.map((kind, c) => face === 't' ? node(kind, 'input', [], null, { text: 't' }) : face === 'rng' ? node(kind, 'input', [], null, { text: 'R[i]' }) : node(kind, 'input', [], null, { from: face, c, text: place(face, c) })));
        return inputs.get(a[0]);
      }
      case 'OpCompositeExtract': { const [at, n] = member(m.by.get(a[0]).type, a.slice(1)); return of(a[0]).slice(at, at + n); }
      case 'OpCompositeConstruct': return a.flatMap(of);
      case 'OpCompositeInsert': { const [at, n] = member(i.type, a.slice(2)); const v = [...of(a[1])]; v.splice(at, n, ...of(a[0])); return v; }
      case 'OpVectorShuffle': { const both = [...of(a[0]), ...of(a[1])]; return a.slice(2).map((k) => k === '4294967295' || k === '0xFFFFFFFF' ? float(0) : both[+k]); }
      case 'OpCopyObject': case 'OpCopyLogical': return of(a[0]);
      case 'OpFMul': return each('mul', of(a[0]), of(a[1]));
      case 'OpFAdd': return each('add', of(a[0]), of(a[1]));
      case 'OpFSub': return each('sub', of(a[0]), of(a[1]));
      case 'OpFDiv': return each('div', of(a[0]), of(a[1]));
      case 'OpVectorTimesScalar': return each('mul', of(a[0]), of(a[1]));
      case 'OpFNegate': return each('neg', of(a[0]));
      case 'OpDot': return [node('float', 'dot', [...of(a[0]), ...of(a[1])], b)];
      case 'OpIAdd': return each('iadd', of(a[0]), of(a[1]));
      case 'OpISub': return each('isub', of(a[0]), of(a[1]));
      case 'OpIMul': return each('imul', of(a[0]), of(a[1]));
      case 'OpUDiv': return each('udiv', of(a[0]), of(a[1]));
      case 'OpUMod': return each('umod', of(a[0]), of(a[1]));
      case 'OpShiftRightLogical': return each('shr', of(a[0]), of(a[1]));
      case 'OpShiftLeftLogical': return each('shl', of(a[0]), of(a[1]));
      case 'OpBitwiseXor': return each('xor', of(a[0]), of(a[1]));
      case 'OpBitwiseAnd': return each('and', of(a[0]), of(a[1]));
      case 'OpBitwiseOr': return each('or', of(a[0]), of(a[1]));
      case 'OpLogicalAnd': return each('land', of(a[0]), of(a[1]));
      case 'OpLogicalOr': return each('lor', of(a[0]), of(a[1]));
      case 'OpLogicalNot': return each('lnot', of(a[0]));
      case 'OpLogicalEqual': return each('ieq', of(a[0]), of(a[1]));
      case 'OpLogicalNotEqual': return each('ine', of(a[0]), of(a[1]));
      case 'OpSelect': return each('select', of(a[0]), of(a[1]), of(a[2]));
      case 'OpConvertUToF': return each('utof', of(a[0]));
      case 'OpConvertSToF': return each('stof', of(a[0]));
      case 'OpConvertFToU': case 'OpConvertFToS': return each('ftoi', of(a[0]));
      case 'OpBitcast': { const from = of(a[0]); return kinds.map((kind, c) => kind === from[c].kind ? from[c] : node(kind, kind === 'float' ? 'itof_bits' : 'ftoi_bits', [from[c]], b)); }
      case 'OpFOrdEqual': return each('feq', of(a[0]), of(a[1]));
      case 'OpFUnordEqual': return each('fueq', of(a[0]), of(a[1]));
      case 'OpFOrdNotEqual': case 'OpFUnordNotEqual': return each('fne', of(a[0]), of(a[1]));
      case 'OpFOrdLessThan': return each('lt', of(a[0]), of(a[1]));
      case 'OpFOrdGreaterThan': return each('gt', of(a[0]), of(a[1]));
      case 'OpFOrdLessThanEqual': return each('le', of(a[0]), of(a[1]));
      case 'OpFOrdGreaterThanEqual': return each('ge', of(a[0]), of(a[1]));
      case 'OpFUnordLessThan': return each('nge', of(a[0]), of(a[1]));
      case 'OpFUnordGreaterThan': return each('nle', of(a[0]), of(a[1]));
      case 'OpFUnordLessThanEqual': return each('ngt', of(a[0]), of(a[1]));
      case 'OpFUnordGreaterThanEqual': return each('nlt', of(a[0]), of(a[1]));
      case 'OpIEqual': return each('ieq', of(a[0]), of(a[1]));
      case 'OpINotEqual': return each('ine', of(a[0]), of(a[1]));
      case 'OpSLessThan': return each('lt', of(a[0]), of(a[1]));
      case 'OpSGreaterThan': return each('gt', of(a[0]), of(a[1]));
      case 'OpSLessThanEqual': return each('le', of(a[0]), of(a[1]));
      case 'OpSGreaterThanEqual': return each('ge', of(a[0]), of(a[1]));
      case 'OpULessThan': return each('ult', of(a[0]), of(a[1]));
      case 'OpUGreaterThan': return each('ult', of(a[1]), of(a[0]));
      case 'OpULessThanEqual': return each('ule', of(a[0]), of(a[1]));
      case 'OpUGreaterThanEqual': return each('ule', of(a[1]), of(a[0]));
      case 'OpAny': return [of(a[0]).reduce((x, y) => node('bool', 'lor', [x, y], b))];
      case 'OpAll': return [of(a[0]).reduce((x, y) => node('bool', 'land', [x, y], b))];
      case 'OpIsNan': return each('isnan', of(a[0]));
      case 'OpIsInf': return each('isinf', of(a[0]));
      case 'OpExtInst': {
        const x = a.slice(2).map(of), g = a[1];
        const one = { Sin: 'sin', Cos: 'cos', Tan: 'tan', Acos: 'acos', Asin: 'asin', Atan: 'atan', Exp: 'exp', Exp2: 'exp2', Log: 'log', Log2: 'log2', Sqrt: 'sqrt', InverseSqrt: 'isqrt', FAbs: 'abs', SAbs: 'iabs', Floor: 'floor', Ceil: 'ceil', Trunc: 'trunc', RoundEven: 'round', Round: 'round', Fract: 'fract', FSign: 'sign', Radians: 'radians' }[g];
        if (one) return each(one, x[0]);
        const more = { FMin: 'min', NMin: 'min', FMax: 'max', NMax: 'max', FClamp: 'clamp', NClamp: 'clamp', FMix: 'mix', Pow: 'pow', Atan2: 'atan2', Step: 'step', Fma: 'fma', SmoothStep: 'smoothstep' }[g];
        if (more) return wide(more, ...x);
        if (g === 'Length') return [node('float', 'length', x[0], b)];
        if (g === 'Distance' && a[2] === a[3]) return [node('float', 'noise', x[0], b)];
        if (g === 'Distance') return [node('float', 'length', x[0].map((p, c) => node('float', 'sub', [p, x[1][c]], b)), b)];
        if (g === 'Normalize') { const long = node('float', 'hypot', x[0], b, { wide: true }); return x[0].map((p) => node('float', 'div', [p, long], b)); }
        if (g === 'Cross') { const [p, q] = x; return [[1, 2], [2, 0], [0, 1]].map(([j, k]) => node('float', 'cross', [p[j], q[k], p[k], q[j]], b)); }
        throw new Error(`GLSL.std.450 ${g}`);
      }
      default: throw new Error(`${i.op} is not known`);
    }
  }
  const place = (face, c) => { if (face === 'p') return 'xyz'[c]; const [list, key] = face.split('.'); const at = cat[list][key]; if (at === undefined) throw new Error(`no place for ${face}`); return list === 'S' ? `S[o+${at + c}]` : `${list}[${at + c}]`; };
  return { of, place };
}

function write(m, hook) {
  const { of, place } = resolver(m), { names } = m;
  const index = new Map(m.blocks.map((b) => [b.id, b]));

  // --- what is needed: from the outputs, the conditions and the phis back
  const stores = new Map();
  let last = null;
  for (const b of m.blocks) for (const i of b.list) {
    if (i.op !== 'OpStore') continue;
    const face = names.get(i.args[0]);
    if (!face) throw new Error('a store to memory is left');
    last = b;
    of(i.args[1]).forEach((v, c) => stores.set(`${face}#${c}`, { face, c, v }));
  }
  // structure: every block's parent in the written text, and its loop
  const parent = new Map(), depth = new Map(), loops = new Map();
  const entryBlock = m.blocks[0];
  const uses = new Map();     // node -> [{ block, node }]
  const use = (v, block, by) => {
    if (v.op === 'const') return;
    const list = uses.get(v);
    if (list) { list.push({ block, by }); return; }
    uses.set(v, [{ block, by }]);
    for (const a of v.args) use(a, null, v);
  };
  const livePhis = new Set(), work = [];
  const see = (v) => { const seen = new Set(), stack = [v]; while (stack.length) { const x = stack.pop(); if (seen.has(x)) continue; seen.add(x); if (x.op === 'phi' && !livePhis.has(x)) { livePhis.add(x); work.push(x); } stack.push(...x.args); } };
  const roots = [];
  for (const b of m.blocks) if (b.end.op === 'OpBranchConditional' || b.end.op === 'OpSwitch') { const c = of(b.end.args[0])[0]; if (b.end.op === 'OpSwitch' && b.end.args.length === 2) continue; roots.push([c, b]); see(c); }
  const written = [...stores.values()].filter(({ face, c, v }) => !(v.op === 'input' && (v.from === face && v.c === c || face === 'rng' && v.text === 'R[i]')));
  for (const s of written) { roots.push([s.v, last]); see(s.v); }
  const edges = new Map();       // `${from}>${to}` -> [[phi, value]]
  while (work.length) {
    const p = work.pop();
    for (let k = 0; k < p.of.args.length; k += 2) {
      const v = of(p.of.args[k])[p.c], from = p.of.args[k + 1], key = `${from}>${p.block.id}`;
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push([p, v]);
      if (v !== p) { roots.push([v, index.get(from)]); see(v); }
    }
  }

  // --- the shape of the text: who stands inside whom
  const order = [];
  const shape = (b, up, loop, stack) => {
    if (parent.has(b)) throw new Error(`block ${b.id} is reached twice`);
    parent.set(b, up); depth.set(b, up ? depth.get(up) + 1 : 0); loops.set(b, loop); order.push(b);
    const inner = [...stack];
    let own = loop;
    if (b.loop) { inner.push(b.loop.merge, b.loop.next, b.id); own = { id: b.id, up: loop, n: (loop?.n ?? 0) + 1 }; loops.set(b, own); }
    if (b.merge) inner.push(b.merge);
    for (const t of targets(b)) if (!inner.includes(t) && !parent.has(index.get(t))) shape(index.get(t), b, own, inner);
    if (b.loop) { const next = index.get(b.loop.next); if (next !== b && !parent.has(next)) shape(next, b, own, inner); if (reached(b.loop.merge)) shape(index.get(b.loop.merge), b, loop, stack); }
    if (b.merge && reached(b.merge)) shape(index.get(b.merge), b, own, stack);
  };
  const into = new Map();
  const targets = (b) => b.end.op === 'OpBranch' ? [b.end.args[0]] : b.end.op === 'OpBranchConditional' ? [b.end.args[1], b.end.args[2]] : b.end.op === 'OpSwitch' ? b.end.args.filter((_, k) => k % 2 === 1) : [];
  for (const b of m.blocks) for (const t of targets(b)) into.set(t, (into.get(t) ?? 0) + 1);
  const reached = (id) => into.has(id) && index.get(id).end;
  shape(entryBlock, null, null, []);

  // --- where each value is worked out: as late as its uses allow, but not inside a loop it does not belong to
  for (const [v, b] of roots) use(v, b, null);
  const at = new Map();
  const meet = (a, b) => { while (a !== b) { if (depth.get(a) >= depth.get(b)) a = parent.get(a); else b = parent.get(b); } return a; };
  const under = (a, b) => { while (a && depth.get(a) > depth.get(b)) a = parent.get(a); return a === b; };
  const level = (b) => loops.get(b)?.n ?? 0;
  const within = (b, loop) => { let l = loops.get(b); while (l && l !== loop) l = l.up; return l === loop; };
  const hoisted = new Set();
  const settle = (v) => {
    if (at.has(v)) return at.get(v);
    let b = null;
    for (const u of uses.get(v)) { const w = u.by ? settle(u.by) : u.block; b = b ? meet(b, w) : w; }
    if (v.op !== 'phi' && v.op !== 'input') {
      const own = v.block;
      if (!under(b, own)) { hoisted.add(v); b = own; }
      else while (level(b) > level(own) || loops.get(b) !== loops.get(own) && level(b) >= level(own) && b !== own) b = parent.get(b);
      // worked out in a loop and read behind it: the name has to live outside
      const loop = loops.get(b);
      if (loop && uses.get(v).some((u) => !within(u.by ? at.get(u.by) : u.block, loop))) hoisted.add(v);
    }
    at.set(v, b);
    return b;
  };
  for (const v of uses.keys()) settle(v);

  // --- text
  const used = new Set(), label = new Map(), vars = new Map();
  const letters = (n) => { let s = ''; do { s = 'abcdefghjkmnpquvwxyz'[n % 20] + s; n = Math.floor(n / 20) - 1; } while (n >= 0); return s; };
  let count = 0;
  const reserved = new Set(['do', 'if', 'in', 'as', 'of', 'S', 'C', 'L', 'R', 'o', 'i', 't', 'f', 'x', 'y', 'z']);
  const fresh = () => { let s; do s = letters(count++); while (reserved.has(s) || s.length > 1 && /^(is|by|at|to|let|var|for|new|try)$/.test(s)); return s; };
  const lets = [];
  for (const p of livePhis) { const n = fresh(); vars.set(p, n); lets.push(`${n}=${p.kind === 'bool' ? 'false' : 0}`); }
  const consts = (v) => {
    if (v.kind === 'bool') return String(v.value);
    if (Object.is(v.value, -0)) return '-0';
    return v.value === Infinity ? '1/0' : v.value === -Infinity ? '-1/0' : v.value !== v.value ? '0/0' : String(v.value).replace(/^(-?)0\./, '$1.');
  };
  // [text, how tightly it holds together]: 20 an atom, 15 a sign, 13 * /, 12 + -, 11 shifts, 10 < >, 9 ==, 8 &, 7 ^, 6 |, 5 &&, 4 ||, 3 ?:
  const text = (v) => vars.has(v) ? [vars.get(v), 20] : v.op === 'const' ? [consts(v), consts(v).startsWith('-') ? 15 : consts(v).includes('/') ? 13 : 20] : v.op === 'input' ? [v.text, 20] : say(v);
  const put = (v, least) => { const [s, p] = text(v); return p >= least ? s : `(${s})`; };
  const two = (v, sign, p) => [`${put(v.args[0], p)}${sign}${put(v.args[1], p + 1)}`, p];
  const f = (s) => { used.add('f'); return [`f(${s})`, 20]; };
  const math = (name, ...args) => { used.add(name); return `${name}(${args.map((x) => put(x, 0)).join(',')})`; };
  const simple = (v) => vars.has(v) || v.op === 'const' || v.op === 'input';
  const fixed = (v) => v.op === 'const' && v.value === v.value;
  function say(v) {
    const a = v.args;
    switch (v.op) {
      case 'mul': return f(two(v, '*', 13)[0]);
      case 'add': return f(two(v, '+', 12)[0]);
      case 'sub': return f(minus(a));
      case 'div': return f(two(v, '/', 13)[0]);
      case 'neg': { const s = put(a[0], 15); return [`-${s.startsWith('-') ? `(${s})` : s}`, 15]; }
      case 'dot': { const n = a.length / 2; return f(Array.from({ length: n }, (_, k) => `${put(a[k], 13)}*${put(a[k + n], 14)}`).join('+')); }
      case 'cross': return f(`${put(a[0], 13)}*${put(a[1], 14)}-${put(a[2], 13)}*${put(a[3], 14)}`);
      case 'length': return f(root(a));
      case 'hypot': return [root(a), 20];
      case 'mix': if (a[2].op === 'const') return f(`${put(a[0], 13)}*${Object.is(1 - a[2].value, -0) ? 0 : 1 - a[2].value}+${put(a[1], 13)}*${put(a[2], 14)}`); return f(`${put(a[0], 13)}*(1-${put(a[2], 13)})+${put(a[1], 13)}*${put(a[2], 14)}`);
      case 'fma': return f(`${put(a[0], 13)}*${put(a[1], 14)}+${put(a[2], 13)}`);
      case 'fract': return f(simple(a[0]) ? `${put(a[0], 12)}-${math('floor', a[0])}` : math('part', a[0]));
      case 'floor': case 'ceil': case 'trunc': case 'abs': case 'sign': return [math(v.op, a[0]), 20];
      case 'sin': case 'cos': case 'tan': case 'acos': case 'asin': case 'atan': case 'exp': case 'sqrt': case 'log': case 'log2': return f(math(v.op, a[0]));
      case 'exp2': used.add('pow'); return f(`pow(2,${put(a[0], 0)})`);
      case 'isqrt': return f(`1/${math('sqrt', a[0])}`);
      case 'radians': return f(`${put(a[0], 13)}*.017453292519943295`);
      case 'pow': case 'atan2': return f(math(v.op, a[0], a[1]));
      case 'round': return [math('even', a[0]), 20];
      // a value that is no number loses against the limit, as in the game
      case 'max': return fixed(a[1]) ? pick(a[0], a[1], '>') : fixed(a[0]) ? pick(a[1], a[0], '>') : [math('most', a[0], a[1]), 20];
      case 'min': return fixed(a[1]) ? pick(a[0], a[1], '<') : fixed(a[0]) ? pick(a[1], a[0], '<') : [math('least', a[0], a[1]), 20];
      case 'clamp': return [a[1].op === 'const' && a[1].value === 0 && a[2].op === 'const' && a[2].value === 1 ? math('unit', a[0]) : math('clamp', a[0], a[1], a[2]), 20];
      case 'step': return [`${put(a[1], 11)}<${put(a[0], 11)}?0:1`, 3];
      case 'smoothstep': return f(math('smooth', a[0], a[1], a[2]));
      case 'iadd': return [`${put(a[0], 12)}+${put(a[1], 13)}|0`, 6];
      case 'isub': return [`${minus(a)}|0`, 6];
      case 'imul': return [math('imul', a[0], a[1]), 20];
      case 'udiv': return [`(${put(a[0], 11)}>>>0)/(${put(a[1], 11)}>>>0)|0`, 6];
      case 'umod': return [`(${put(a[0], 11)}>>>0)%(${put(a[1], 11)}>>>0)|0`, 6];
      case 'shr': return a[1].op === 'const' && (a[1].value & 31) ? [`${put(a[0], 11)}>>>${a[1].value & 31}`, 11, 'u'] : [`${put(a[0], 11)}>>>${put(a[1], 12)}|0`, 6];
      case 'shl': return two(v, '<<', 11);
      case 'xor': return two(v, '^', 7);
      case 'and': return two(v, '&', 8);
      case 'or': return two(v, '|', 6);
      case 'land': return two(v, '&&', 5);
      case 'lor': return two(v, '||', 4);
      case 'lnot': return [`!${put(a[0], 15)}`, 15];
      case 'select': return [`${put(a[0], 4)}?${put(a[1], 3)}:${put(a[2], 3)}`, 3];
      case 'utof': return f(`${put(a[0], 11)}>>>0`);
      case 'stof': return f(put(a[0], 0));
      case 'ftoi': return [`${put(a[0], 7)}|0`, 6];
      case 'itof_bits': return [math('asFloat', a[0]), 20];
      case 'ftoi_bits': return [math('asInt', a[0]), 20];
      case 'feq': return two(v, '===', 9);
      case 'fne': return two(v, '!==', 9);
      case 'fueq': return [`!(${two(v, '<', 10)[0]}||${two(v, '>', 10)[0]})`, 15];
      case 'lt': return two(v, '<', 10);
      case 'gt': return two(v, '>', 10);
      case 'le': return two(v, '<=', 10);
      case 'ge': return two(v, '>=', 10);
      case 'nge': return [`!(${two(v, '>=', 10)[0]})`, 15];
      case 'nle': return [`!(${two(v, '<=', 10)[0]})`, 15];
      case 'ngt': return [`!(${two(v, '>', 10)[0]})`, 15];
      case 'nlt': return [`!(${two(v, '<', 10)[0]})`, 15];
      case 'ult': return [`${put(a[0], 11)}>>>0<${put(a[1], 11)}>>>0`, 10];
      case 'ule': return [`${put(a[0], 11)}>>>0<=${put(a[1], 11)}>>>0`, 10];
      case 'ieq': return v.args[0].kind === 'bool' ? two(v, '===', 9) : [`${int(a[0])}===${int(a[1])}`, 9];
      case 'ine': return v.args[0].kind === 'bool' ? two(v, '!==', 9) : [`${int(a[0])}!==${int(a[1])}`, 9];
      case 'noise': return [math('noise', ...a), 20];
      case 'isnan': return [math('isNaN', a[0]), 20];
      case 'isinf': return [`${math('abs', a[0])}===1/0`, 9];
      default: throw new Error(`no text for ${v.op}`);
    }
  }
  const int = (v) => { const t = text(v); return t[2] === 'u' ? `(${t[0]}|0)` : put(v, 10); };
  const minus = (a) => { const s = put(a[1], 13); return `${put(a[0], 12)}-${s.startsWith('-') ? `(${s})` : s}`; };
  const pick = (x, limit, sign) => simple(x) ? [`${put(x, 11)}${sign}${put(limit, 11)}?${put(x, 3)}:${put(limit, 3)}`, 3] : [math(sign === '>' ? 'most' : 'least', x, limit), 20];
  const root = (a) => { used.add('sqrt'); return `sqrt(${a.map((x) => { const s = put(x, 13); return `${s}*${put(x, 14)}`; }).join('+')})`; };
  // read more than once inside one expression
  const twice = new Set(['length', 'hypot']);

  // which values get a name: those read more than once, and what is hoisted
  const named = new Set();
  for (const [v, list] of uses) {
    if (v.op === 'phi') continue;
    const reads = list.length + (list.some((u) => u.by && twice.has(u.by.op)) ? 1 : 0);
    const cheap = v.op === 'input' && v.text === 't';
    if (hoisted.has(v) || reads > 1 && !cheap) named.add(v);
  }
  const at0 = new Map();     // block -> named values worked out there
  for (const v of named) { const b = at.get(v); if (!at0.has(b)) at0.set(b, []); at0.get(b).push(v); }

  const lines = [];
  function declare(b) {
    const mine = new Set(at0.get(b) ?? []), done = new Set();
    const go = (v) => {
      if (done.has(v)) return;
      done.add(v);
      for (const a of v.args) go(a);
      if (!mine.has(v) || vars.has(v)) return;
      const [s] = v.op === 'input' ? [v.text] : say(v);
      const n = fresh();
      vars.set(v, n);
      if (hoisted.has(v)) { lets.push(`${n}=${v.kind === 'bool' ? 'false' : 0}`); lines.push(`${n}=${s};`); } else lines.push(`const ${n}=${s};`);
    };
    [...mine].sort((x, y) => x.n - y.n).forEach(go);
  }
  let labels = 0;
  const wants = new Set();
  function go(from, to, stack, next) {
    const moves = (edges.get(`${from.id}>${to}`) ?? []).filter(([p, v]) => p !== v);
    if (moves.length) {
      const said = moves.map(([p, v]) => [vars.get(p), put(v, 0), v]);
      const touched = new Set(moves.map(([p]) => p));
      const reads = (v, seen = new Set()) => { if (seen.has(v)) return false; seen.add(v); if (touched.has(v)) return true; return !vars.has(v) && v.args.some((a) => reads(a, seen)); };
      if (moves.length > 1 && moves.some(([, v]) => reads(v))) {
        const t = said.map(([, s]) => { const n = fresh(); lines.push(`const ${n}=${s};`); return n; });
        said.forEach(([p], k) => lines.push(`${p}=${t[k]};`));
      } else for (const [p, s] of said) if (p !== s) lines.push(`${p}=${s};`);
    }
    const known = stack.findLast((x) => x.id === to);
    if (known) {
      if (to === next) return;
      wants.add(known.label);
      lines.push(known.back ? `continue ${known.label};` : `break ${known.label};`);
      return;
    }
    block(index.get(to), stack, next);
  }
  const open = (n) => { const at = lines.length; lines.push(null); return (many) => { lines[at] = many ?? (wants.has(n) ? `${n}:{` : '{'); }; };
  function block(b, stack, next) {
    if (b.loop) {
      const n = `l${labels++}`, c = `l${labels++}`, after = reached(b.loop.merge);
      lines.push(`${n}:for(;;){`);
      wants.add(n);
      const own = b.loop.next === b.id;
      const inside = [...stack, { id: b.loop.merge, label: n }, { id: b.id, label: n, back: true }];
      declare(b);
      if (own) finish(b, inside, null);
      else {
        const close = open(c);
        finish(b, [...inside, { id: b.loop.next, label: c }], b.loop.next);
        close();
        lines.push('}');
        const tail = index.get(b.loop.next);
        if (into.has(b.loop.next)) block(tail, inside, b.id);
      }
      lines.push('}');
      if (after) block(index.get(b.loop.merge), stack, next);
      return;
    }
    declare(b);
    if (b.merge) {
      const n = `l${labels++}`, close = open(n);
      finish(b, [...stack, { id: b.merge, label: n }], b.merge);
      const used_ = wants.has(n);
      close(used_ ? `${n}:{` : '{');
      lines.push('}');
      if (reached(b.merge)) block(index.get(b.merge), stack, next);
    } else finish(b, stack, next);
  }
  function finish(b, stack, next) {
    const e = b.end;
    if (b === last) out();
    if (e.op === 'OpBranch') go(b, e.args[0], stack, next);
    else if (e.op === 'OpSwitch') {
      if (e.args.length === 2) return go(b, e.args[1], stack, next);
      lines.push(`switch(${put(of(e.args[0])[0], 0)}){`);
      for (let k = 2; k < e.args.length; k += 2) { lines.push(`case ${e.args[k] | 0}:{`); go(b, e.args[k + 1], stack, null); lines.push('break;}'); }
      lines.push('default:{'); go(b, e.args[1], stack, null); lines.push('}}');
    } else if (e.op === 'OpBranchConditional') {
      const c = put(of(e.args[0])[0], 0), here = lines.length;
      lines.push(`if(${c}){`);
      go(b, e.args[1], stack, next);
      const first = lines.length;
      lines.push('}else{');
      go(b, e.args[2], stack, next);
      if (lines.length === first + 1) lines.pop();
      if (first === here + 1) { if (lines.length > first) { lines.splice(here, 2, `if(!(${c})){`); } else { lines.splice(here); return; } }
      lines.push('}');
    }
  }
  // the outputs, all worked out before the first is written: they are read from the same arrays
  let answer = 'true';
  function out() {
    const plain = [];
    for (const { face, c, v } of written) {
      if (face === 'value') { answer = put(v, 0); continue; }
      if (face === 'return') { answer = v.op === 'const' ? String(v.value !== 0) : v.op === 'select' && v.args[1].value === 1 && v.args[2].value === 0 ? put(v.args[0], 0) : `${put(v, 9)}!==0`; continue; }
      const target = face === 'rng' ? 'R[i]' : place(face, c);
      if (simple(v)) plain.push([target, put(v, 0)]);
      else { const n = fresh(); lines.push(`const ${n}=${put(v, 0)};`); plain.push([target, n]); }
    }
    if (!/^(true|false|\w+)$/.test(answer)) { const n = fresh(); lines.push(`const ${n}=${answer};`); answer = n; }
    for (const [t, s] of plain) lines.push(`${t}=${s};`);
    lines.push(`return ${answer};`);
  }
  block(entryBlock, [], null);
  const args = hook === 'noise' ? 'x,y,z' : hook === 'draw' ? 'L,S,o,C,t' : 'S,o,R,i,C,t';
  const src = lines.filter((l) => l !== null).join('\n');
  return { args, body: `${lets.length ? `let ${lets.join(',')};\n` : ''}${src}`, used };
}

// helpers a module may need; only those that are used are written
const HELPERS = {
  f: 'const f=Math.fround;', sin: 'const sin=Math.sin;', cos: 'const cos=Math.cos;', tan: 'const tan=Math.tan;', acos: 'const acos=Math.acos;', asin: 'const asin=Math.asin;',
  atan: 'const atan=Math.atan;', atan2: 'const atan2=Math.atan2;', exp: 'const exp=Math.exp;', log: 'const log=Math.log;', log2: 'const log2=Math.log2;', pow: 'const pow=Math.pow;',
  sqrt: 'const sqrt=Math.sqrt;', floor: 'const floor=Math.floor;', ceil: 'const ceil=Math.ceil;', trunc: 'const trunc=Math.trunc;', abs: 'const abs=Math.abs;', sign: 'const sign=Math.sign;', imul: 'const imul=Math.imul;',
  part: 'const part=(x)=>x-Math.floor(x);', unit: 'const unit=(x)=>x>0?x<1?x:1:0;', clamp: 'const clamp=(x,a,b)=>{const y=x>a?x:a;return y<b?y:b;};',
  most: 'const most=(x,y)=>x>y||y!==y?x:y;', least: 'const least=(x,y)=>x<y||y!==y?x:y;', even: 'const even=(x)=>{const r=Math.round(x);return Math.abs(x%1)===.5&&r%2!==0?r-1:r;};',
  smooth: 'const smooth=(a,b,x)=>{const s=Math.max(0,Math.min(1,(x-a)/(b-a)));return s*s*(3-2*s);};',
  asFloat: 'const bits=new DataView(new ArrayBuffer(4));const asFloat=(x)=>{bits.setInt32(0,x);return bits.getFloat32(0);};',
  asInt: 'const word=new DataView(new ArrayBuffer(4));const asInt=(x)=>{word.setFloat32(0,x);return word.getInt32(0);};',
};

/** One .spv file as the text of a module: export const motions = { number: [spawn, update, draw] }, for the motions wanted. */
export function translate(file, wanted) {
  const folder = mkdtempSync(join(tmpdir(), 'eb-shaders-'));
  try {
    const t = tools(folder), { text, counter, cap } = guard(t.dis(file));
    const made = {};
    for (const hook of ['spawn', 'update', 'draw']) {
      const e = entry(text, hook, counter);
      if (!e) continue;
      const plain = t.dis(t.opt(t.as(e.text), SAFE));
      made[hook] = { ...e, plain };
    }
    const functions = new Map(), table = [], used = new Set();
    for (const n of wanted) {
      const row = [];
      for (const hook of ['spawn', 'update', 'draw']) {
        const h = made[hook];
        if (!h) { row.push('null'); continue; }
        const plain = specialise(t, h.plain, h.names, n);
        const w = write(parse(plain, h.names), hook);
        w.used.forEach((u) => used.add(u));
        const key = `(${w.args})=>{\n${w.body}\n}`;
        if (!functions.has(key)) functions.set(key, `${hook}${n}`);
        row.push(functions.get(key));
      }
      table.push(`${n}:[${row.join(',')}]`);
    }
    if (used.has('noise')) {
      const e = entry(text, 'noise', counter), w = write(parse(t.dis(t.opt(t.as(e.text), SAFE)), e.names), 'noise');
      w.used.forEach((u) => used.add(u));
      functions.set(`(${w.args})=>{\n${w.body}\n}`, 'noise');
    }
    const helpers = Object.keys(HELPERS).filter((h) => used.has(h)).map((h) => HELPERS[h]);
    return { motions: wanted, cap, source: `${helpers.join('\n')}\n${[...functions].map(([s, n]) => { const cut = s.indexOf(')=>{'); return `function ${n}${s.slice(0, cut + 1)}{${s.slice(cut + 4)}`; }).join('\n')}\nexport const motions={${table.join(',')}};\n` };
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
if (process.argv[1] === import.meta.filename) {
  const { motions: list, source } = translate(process.argv[2], process.argv[4].split(',').map(Number));
  if (process.argv[3]) writeFileSync(process.argv[3], source); else process.stdout.write(source);
  console.error(`${list.length} motions: ${list.join(' ')}; ${readFileSync(process.argv[2]).length} -> ${source.length} bytes`);
}
