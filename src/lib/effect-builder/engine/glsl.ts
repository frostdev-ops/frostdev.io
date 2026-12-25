// The shaders of the picture: the film tool's stage, which all effects were judged on, in WebGL2's language.
// three.js writes the version line itself
const HEAD = `
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const FRAME = `
uniform vec3 eye;
uniform mat3 axes;          // right, up, ahead
uniform vec4 lens;          // f/aspect, f, near, aspect
uniform vec4 sun;           // towards the sun, w strength
uniform vec4 sunColor;      // rgb, w haze density
uniform vec3 ambient, hazeColor, zenith;
uniform vec4 air;           // clouds, stars, how large the disc of sun or moon is, a weak light from where one looks
uniform int ground;         // 0 grass, 1 stone, 2 a grid, 3 none
uniform int lightCount;
uniform vec4 lightPos[16];  // xyz, w radius
uniform vec3 lightColor[16];
uniform sampler2D noise;
// far away is no matter of depth: near / w, and the buffer holds 1 - 2 near / w
vec4 project(vec3 world) {
    vec3 v = (world - eye) * axes;
    return vec4(v.x * lens.x, v.y * lens.y, v.z - 2.0 * lens.z, v.z);
}
float vnoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return texture(noise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 512.0).r;
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
vec3 haze(vec3 c, float dist) { return mix(hazeColor, c, exp(-dist * sunColor.w)); }
float reach(vec4 light, float q) { float w = clamp(1.0 - pow(q / max(light.w, 0.01), 4.0), 0.0, 1.0); return w * w / (q * q + 1.0); }
vec3 lights(vec3 p, vec3 n) {
    vec3 sum = vec3(0);
    for (int i = 0; i < lightCount; i++) {
        vec3 d = lightPos[i].xyz - p;
        float q = length(d);
        sum += lightColor[i] * reach(lightPos[i], q) * max(dot(n, d / max(q, 0.001)) * 0.8 + 0.2, 0.0);
    }
    return sum;
}
`;

export const FULL_VS = `${HEAD}
out vec2 uv;
void main() { uv = vec2((gl_VertexID & 1) * 2, (gl_VertexID >> 1) * 2); gl_Position = vec4(uv * 2.0 - 1.0, 1.0, 1.0); }`;

export const SKY_FS = `${HEAD}${FRAME}
in vec2 uv;
out vec4 color;
void main() {
    vec2 ndc = uv * 2.0 - 1.0;
    vec3 dir = normalize(axes * vec3(ndc.x / lens.x, ndc.y / lens.y, 1.0));
    float h = clamp(dir.y, -0.1, 1.0);
    vec3 c = mix(hazeColor, zenith, pow(clamp(h, 0.0, 1.0), 0.55));
    float s = max(dot(dir, sun.xyz), 0.0);
    c += sunColor.rgb * (pow(s, 900.0 / max(air.z * air.z, 0.01)) * 6.0 * min(air.z, 1.0) + pow(s, 12.0) * 0.10 * min(air.z, 1.0));
    if (air.y > 0.0 && dir.y > 0.0) {
        // few of the stars are bright
        vec2 p = dir.xz / (1.0 + dir.y) * 110.0;
        ivec2 cell = ivec2(floor(p)) & 511;
        float much = texelFetch(noise, cell, 0).r;
        vec2 at = vec2(texelFetch(noise, (cell + 71) & 511, 0).r, texelFetch(noise, (cell + 193) & 511, 0).r) * 0.6 + 0.2;
        c += vec3(0.8, 0.88, 1.0) * pow(much, 22.0) * smoothstep(0.16, 0.0, distance(fract(p), at)) * air.y * smoothstep(0.0, 0.25, dir.y);
    }
    float cloud = smoothstep(0.45, 0.85, fbm(dir.xz / max(dir.y + 0.12, 0.05) * 1.3));
    color = vec4(mix(c, c * 1.15 + sunColor.rgb * 0.05, cloud * smoothstep(0.02, 0.3, dir.y) * air.x), 1);
    // with no ground to end it the sky falls into the dark
    if (ground == 3) color.rgb *= mix(1.0, 0.45, smoothstep(0.0, -0.9, dir.y));
}`;

export const GROUND_VS = `${HEAD}${FRAME}
in vec3 position, normal;
out vec3 world, n;
void main() {
    // the grid is flat all the way
    world = ground == 2 ? vec3(position.x, 0, position.z) : position;
    n = ground == 2 ? vec3(0, 1, 0) : normal;
    gl_Position = project(world);
}`;
// KIND is ground's number, and each kind a shader of its own: a processor that draws works out both sides of an if
export const GROUND_FS = `${HEAD}${FRAME}
in vec3 world, n;
out vec4 color;
uniform float dark;         // a dark room: the ground ends where the light does
// lines that fade instead of flickering
float lines(vec2 p, float every, float wide) {
    vec2 q = p / every, d = max(fwidth(q), vec2(1e-6)), w = vec2(wide / every), drawn = clamp(w, d, vec2(0.5)), near = 1.0 - abs(fract(q) * 2.0 - 1.0);
    vec2 g = smoothstep(drawn + d * 1.5, drawn - d * 1.5, near) * clamp(w / drawn, 0.0, 1.0);
    g = mix(g, w, clamp(d * 2.0 - 1.0, 0.0, 1.0));
    return mix(g.x, 1.0, g.y);
}
vec3 grid(vec2 p) {
    vec3 c = mix(mix(vec3(0.052, 0.055, 0.062), vec3(0.115, 0.122, 0.135), lines(p, 1.0, 0.012)), vec3(0.215, 0.225, 0.245), lines(p, 5.0, 0.030));
    vec2 d = max(fwidth(p), vec2(1e-5)), axis = smoothstep(vec2(0.022) + d, vec2(0.022) - d * 0.5, abs(p));
    c = mix(c, vec3(0.10, 0.22, 0.42), axis.x * (p.y > 0.0 ? 1.0 : 0.35));      // ahead
    return mix(c, vec3(0.42, 0.14, 0.10), axis.y * (p.x > 0.0 ? 1.0 : 0.35));   // to the right
}
/** Rows of slabs, each row cut at its own places; w: how much of the point is a gap. */
vec4 stones(vec2 p, float fine) {
    vec2 q = p + (vnoise(p * 3.0) - 0.5) * 0.03;
    float row = floor(q.y / 0.62), x = (q.x + texelFetch(noise, ivec2(int(row) & 511, 11), 0).r * 1.4) / 1.42, cell = floor(x), cut = 0.36 + 0.28 * texelFetch(noise, ivec2(int(cell), int(row)) & 511, 0).r, f = fract(x);
    bool second = f > cut;
    vec2 size = vec2((second ? 1.0 - cut : cut) * 1.42, 0.62), at = vec2((second ? f - cut : f) * 1.42, fract(q.y / 0.62) * 0.62), edge = min(at, size - at);
    float to = min(edge.x, edge.y), point = max(length(fwidth(p)), 1e-4), gap = smoothstep(0.016 + point, 0.006, to) * clamp(0.02 / point, 0.0, 1.0);
    ivec2 id = ivec2(int(cell) * 2 + int(second), int(row)) & 511;
    vec3 c = mix(vec3(0.155, 0.150, 0.142), vec3(0.205, 0.190, 0.165), texelFetch(noise, (id + 37) & 511, 0).r) * (0.72 + 0.42 * texelFetch(noise, (id + 5) & 511, 0).r) * (0.55 + 0.8 * fine);
    return vec4(c * (1.0 - 0.35 * smoothstep(0.045, 0.0, to) * clamp(0.05 / point, 0.0, 1.0)), gap);
}
void main() {
    vec3 m = normalize(n);
#if KIND == 2
    vec3 c = grid(world.xz) * (sunColor.rgb * sun.w * max(sun.y, 0.0) + ambient + lights(world, m));
    color = vec4(haze(c, distance(world, eye)) * (dark > 0.5 ? smoothstep(17.0, 3.0, length(world.xz)) : 1.0), 1);
#else
    float big = fbm(world.xz * 0.035), fine = fbm(world.xz * 1.7);
    vec3 grass = mix(vec3(0.045, 0.075, 0.022), vec3(0.10, 0.115, 0.04), big) * (0.65 + 0.7 * fine);
    vec3 dirt = mix(vec3(0.10, 0.075, 0.05), vec3(0.16, 0.13, 0.095), fine);
    vec3 a = mix(grass, dirt, smoothstep(0.52, 0.66, fbm(world.xz * 0.05 + 9.0)));
    a = mix(a, vec3(0.13, 0.12, 0.11) * (0.7 + 0.6 * fine), smoothstep(0.75, 0.55, m.y));
#if KIND == 1
    // a paved place that ends in the grass
    float on = smoothstep(0.4, 0.6, (15.0 - length(world.xz)) * 0.12 + 0.5 + (big + fine - 1.0) * 0.6);
    if (on > 0.0) { vec4 s = stones(world.xz, fine); a = mix(a, mix(s.rgb, vec3(0.03, 0.026, 0.02), s.w * 0.85), on); }
#endif
    vec3 c = a * (sunColor.rgb * sun.w * max(dot(m, sun.xyz), 0.0) + ambient * (0.6 + 0.4 * m.y) + lights(world, m));
    color = vec4(haze(c, distance(world, eye)), 1);
#endif
}`;

/** Somebody on the stage: a skin whose corners go with up to four joints. */
export const BODY_VS = `${HEAD}${FRAME}
in vec3 position, normal, tone;
in vec4 joint, weight;
uniform vec4 bones[66];     // three rows for each joint: from where it is at rest to where it is now
out vec3 world, n;
out vec3 paint;
void main() {
    vec4 a = vec4(0), b = vec4(0), c = vec4(0);
    for (int i = 0; i < 4; i++) { int k = int(joint[i] + 0.5) * 3; a += bones[k] * weight[i]; b += bones[k + 1] * weight[i]; c += bones[k + 2] * weight[i]; }
    vec4 p = vec4(position, 1);
    world = vec3(dot(a, p), dot(b, p), dot(c, p));
    n = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal));
    paint = tone * tone;
    gl_Position = project(world);
}`;
export const BODY_FS = `${HEAD}${FRAME}
in vec3 world, n, paint;
out vec4 color;
void main() {
    vec3 m = normalize(n), to = normalize(eye - world);
    float edge = pow(1.0 - max(dot(m, to), 0.0), 3.0);
    vec3 light = sunColor.rgb * sun.w * max(dot(m, sun.xyz) * 0.85 + 0.15, 0.0) + ambient * (0.65 + 0.35 * m.y) * (1.0 + 0.6 * edge) + lights(world, m);
    // and a weak one from over the shoulder: it shows where on a body an effect sits
    light += vec3(air.w) * max(dot(m, to), 0.0);
    color = vec4(haze(paint * light, distance(world, eye)), 1);
}`;
/** so many meters to each side */
export const SHADE = 1.4;
/** The ground under somebody is darker where a foot or a body is near. */
export const SHADE_VS = `${HEAD}${FRAME}
in vec3 position;
uniform vec4 balls[8];      // place, and how wide; hips last
out vec3 world;
void main() { world = vec3(balls[7].x + position.x * ${SHADE}, 0.012, balls[7].z + position.z * ${SHADE}); gl_Position = project(world); }`;
export const SHADE_FS = `${HEAD}${FRAME}
in vec3 world;
uniform vec4 balls[8];
out vec4 color;
void main() {
    float open = 1.0;
    for (int i = 0; i < 8; i++) { vec3 d = balls[i].xyz - world; float r = balls[i].w; open *= 1.0 - 0.75 * exp(-dot(d.xz, d.xz) / (r * r * 1.6 + d.y * d.y * 0.25)) * r / (r + max(d.y, 0.0) * 0.9); }
    color = vec4(0, 0, 0, (1.0 - open) * exp(-distance(world, eye) * sunColor.w));
}`;

export const THING_VS = `${HEAD}${FRAME}
in vec3 position, normal;
in vec4 place;              // x, z, turn, height of the foot
in vec4 size;               // w: what it is made of
uniform float clearing;     // no tree this near to the middle
out vec3 world, n;
flat out float material;
void main() {
    float c = cos(place.z), s = sin(place.z);
    vec3 p = position * size.xyz * (length(place.xy) < clearing && length(place.xy) > 26.0 ? 0.0 : 1.0);
    world = vec3(place.x, place.w, place.y) + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
    n = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
    material = size.w;
    gl_Position = project(world);
}`;
export const THING_FS = `${HEAD}${FRAME}
in vec3 world, n;
flat in float material;
out vec4 color;
void main() {
    vec3 a = material < 0.5 ? vec3(0.03, 0.055, 0.022) : material < 1.5 ? vec3(0.07, 0.05, 0.035) : material < 2.5 ? vec3(0.32, 0.10, 0.07) : vec3(0.2, 0.17, 0.13);
    a *= 0.75 + 0.5 * fbm(world.xz * 2.0 + world.y);
    vec3 m = normalize(n);
    vec3 c = a * (sunColor.rgb * sun.w * max(dot(m, sun.xyz) * 0.8 + 0.2, 0.0) + ambient * (0.7 + 0.3 * m.y) + lights(world, m));
    color = vec4(haze(c, distance(world, eye)), 1);
}`;

/** How many pictures one draw call can choose from. A browser gives a fragment shader at least 16; one is the depth. */
export const UNITS = 14;
// a sprite is four texels: place and width; turn; colour and alpha; height, time in its flipbook, what it is, depth fade
export const SPRITE_VS = `${HEAD}${FRAME}
uniform highp sampler2D sprites;
out vec2 uv;
out float depth;
out vec3 rel;
flat out vec4 tint;
flat out vec4 more;
vec3 rot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
    int id = gl_VertexID / 6, k = gl_VertexID % 6;
    ivec2 at = ivec2(id % 256 * 4, id / 256);
    vec4 a = texelFetch(sprites, at, 0), q = texelFetch(sprites, at + ivec2(1, 0), 0);
    tint = texelFetch(sprites, at + ivec2(2, 0), 0);
    more = texelFetch(sprites, at + ivec2(3, 0), 0);
    uv = vec2(k == 2 || k == 3 || k == 4 ? 1.0 : 0.0, k == 1 || k == 2 || k == 3 ? 1.0 : 0.0);
    vec2 c = vec2(uv.x - 0.5, 0.5 - uv.y) * vec2(a.w, more.x);
    rel = rot(q, (int(more.z) & 4) != 0 ? vec3(c.x, 0, c.y) : vec3(c, 0)) + a.xyz - eye;
    gl_Position = project(rel + eye);
    depth = gl_Position.w;
}`;
export const SPRITE_FS = `${HEAD}${FRAME}
uniform sampler2D sceneDepth;
uniform sampler2D pictures[${UNITS}];
in vec2 uv;
in float depth;
in vec3 rel;
flat in vec4 tint;
flat in vec4 more;
out vec4 color;
vec4 picture(int i, vec2 p, vec2 dx, vec2 dy) {
    switch (i) {
${Array.from({ length: UNITS }, (_, i) => `        case ${i}: return textureGrad(pictures[${i}], p, dx, dy);`).join('\n')}
    }
    return vec4(1);
}
void main() {
    // what: 1 additive, 2 lit, 4 flat, 8 a soft round glow; then the picture, and the flipbook's columns and rows
    int what = int(more.z), cols = what >> 9 & 63, rows = what >> 15;
    vec2 cut = vec2(cols, rows), st = uv / cut, dx = dFdx(uv) / cut, dy = dFdy(uv) / cut;
    int frame = int(fract(more.y) * float(cols * rows));
    st += vec2(frame % cols, frame / cols) / cut;
    vec4 tex = picture(what >> 4 & 31, st, dx, dy);
    if ((what & 8) != 0) { float r = clamp(1.0 - 2.0 * length(uv - 0.5), 0.0, 1.0); tex = vec4(1, 1, 1, r * r); }
    float a = tint.a * tex.a;
    // 1 - d is 2 near / w cut in half
    float z = lens.z / max(1.0 - texelFetch(sceneDepth, ivec2(gl_FragCoord.xy), 0).r, 1e-7);
    if (depth > z) discard;
    if (more.w > 0.001) a *= clamp((z - depth) / more.w, 0.0, 1.0);
    vec3 c = tint.rgb * tex.rgb;
    if ((what & 2) != 0) {
        vec3 near = vec3(0);     // the fog volume holds ambient and point light: no direction there
        for (int i = 0; i < lightCount; i++) near += lightColor[i] * reach(lightPos[i], distance(lightPos[i].xyz, rel + eye)) * 0.5;
        c *= ambient + sunColor.rgb * sun.w * 0.35 + near;
    }
    float t = exp(-length(rel) * sunColor.w);
    bool add = (what & 1) != 0;
    color = vec4((c * t + (add ? vec3(0) : hazeColor * (1.0 - t))) * a, add ? 0.0 : a);
}`;

const SCREEN = `${HEAD}
in vec2 uv;
out vec4 color;
uniform sampler2D source;
uniform vec2 texel;
`;
export const COPY_FS = `${SCREEN}
void main() { color = texelFetch(source, ivec2(gl_FragCoord.xy), 0); }`;
export const DOWN_FS = `${SCREEN}
void main() {
    vec3 s = texture(source, uv).rgb * 4.0;
    for (int i = 0; i < 4; i++) s += texture(source, uv + texel * vec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1)).rgb;
    color = vec4(min(s / 8.0, vec3(60.0)), 1);
}`;
/** Laid over what is there by 0.62. */
export const UP_FS = `${SCREEN}
void main() {
    vec3 s = vec3(0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(source, uv + texel * vec2(x, y)).rgb * float((2 - abs(x)) * (2 - abs(y)));
    color = vec4(s / 16.0, 0.62);
}`;
export const FINAL_FS = `${SCREEN}
uniform sampler2D bloom;
uniform float grain;
void main() {
    vec3 c = mix(texture(source, uv).rgb, texture(bloom, uv).rgb, 0.10);
    c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    // half a step of the screen's 256, so that a night sky has no bands
    float r = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    color = vec4(c + (r - 0.5) * grain, 1);
}`;
