import { readFileSync, writeFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import standalone from 'ajv/dist/standalone/index.js';
import { _, strConcat } from 'ajv/dist/compile/codegen/index.js';

const schema = (name) => JSON.parse(readFileSync(new URL(`../src/lib/datapack/schema/${name}.schema.json`, import.meta.url)));

const schemaMaps = ['$defs', 'properties', 'patternProperties', 'dependentSchemas'];
const schemaLists = ['allOf', 'anyOf', 'oneOf', 'prefixItems'];
const schemaChildren = ['if', 'then', 'else', 'not', 'items', 'contains', 'propertyNames', 'additionalProperties', 'unevaluatedProperties'];

function applyKilnAnnotations(node, inheritedWarning = false) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return;
  const warning = inheritedWarning || ['warning', 'info', 'hint'].includes(node['x-kiln-severity']);
  if (warning) node['x-kiln-severity'] = 'warning';
  if (node.type === 'integer') node.kilnIntegerText = true;
  if (node['x-kiln-caseInsensitive']) {
    const fold = text => text.replace(/[a-z]/gi, char => `[${char.toLowerCase()}${char.toUpperCase()}]`);
    if (Array.isArray(node.enum) && node.enum.every(value => typeof value === 'string')) {
      node.pattern = `^(?:${node.enum.map(value => fold(value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&'))).join('|')})$`;
      node.type = 'string';
      delete node.enum;
    } else if (node.pattern) {
      // Preserve escaped characters and character classes as written.
      node.pattern = node.pattern.replace(/\\.|\[[^\]]*\]|[a-z]/gi, part => part.length === 1 ? fold(part) : part);
    }
  }
  // Equivalent, non-overlapping repetitions for patterns in the upstream schemas.
  // AJV runs all constraints even after maxLength fails, unlike Kiln's budgeted matcher.
  if (node.pattern === '^(0[xX])?[0-9a-fA-F]*[1-9a-fA-F][0-9a-fA-F]*$') {
    node.pattern = '^(0[xX])?0*[1-9a-fA-F][0-9a-fA-F]*$';
  }
  if (node.pattern === '^(?!\\.$)(?![\\s\\S]*\\.\\.)[A-Za-z0-9._-]*(\\{version\\})?[A-Za-z0-9._-]*$') {
    node.pattern = '^(?!\\.$)(?![\\s\\S]*\\.\\.)[A-Za-z0-9._-]*(\\{version\\}[A-Za-z0-9._-]*)?$';
  }
  if (typeof node.description === 'string') delete node.description;
  for (const key of Object.keys(node)) {
    if (key.startsWith('x-kiln-') && !['x-kiln-severity', 'x-kiln-message'].includes(key)) delete node[key];
    if (schemaMaps.includes(key)) Object.values(node[key]).forEach(child => applyKilnAnnotations(child, warning));
    if (schemaLists.includes(key)) node[key].forEach(child => applyKilnAnnotations(child, warning));
    if (schemaChildren.includes(key)) applyKilnAnnotations(node[key], warning);
  }
}

// Website imports reject KL103 (unknown keys), even where normal ZIP lint only warns.
// Keep free-form field maps open, just as Kiln's schema reader does.
function strictUnknownKeys(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return;
  if (node['x-kiln-unknownKeys'] && typeof node.additionalProperties !== 'object') {
    // Include properties from allOf/$ref (for example itemDefinition's kitbash fields).
    delete node.additionalProperties;
    node.unevaluatedProperties = false;
  }
  for (const [key, value] of Object.entries(node)) {
    if (schemaMaps.includes(key)) Object.values(value).forEach(strictUnknownKeys);
    if (schemaLists.includes(key)) value.forEach(strictUnknownKeys);
    if (schemaChildren.includes(key)) strictUnknownKeys(value);
  }
}

function compile(filename, schemas, exports) {
  // AJV paths can be relative to an inlined $ref. Keep the annotations on the actual schema node that failed.
  const verbose = schemas.some(definition => /"x-kiln-(?:severity|message)":/.test(JSON.stringify(definition)));
  const ajv = new Ajv2020({ allErrors: true, strict: false, ownProperties: true, passContext: true, verbose, code: { source: true, esm: true } });
  ajv.addKeyword({
    keyword: 'kilnIntegerText', type: 'number', schemaType: 'boolean',
    error: { message: 'must be written as a whole number without a decimal point or exponent' },
    code(cxt) {
      // Kiln's integer type checks the source token, not whether a JS number is integral.
      // Link validation supplies original token paths; ZIP validation checks what JSON.stringify will write.
      const path = strConcat(_`instancePath`, cxt.it.errorPath);
      cxt.fail(_`(this?.nonIntegerPaths ? this.nonIntegerPaths.has((this.prefix || "") + ${path}) : /[.eE]/.test(JSON.stringify(${cxt.data})))`);
    },
  });
  for (const definition of schemas) {
    applyKilnAnnotations(definition);
    ajv.addSchema(definition);
  }
  const helpers = new Map();
  const code = standalone(ajv, exports).replace(/require\(("[^"]+")\)/g, (_match, path) => {
    if (!helpers.has(path)) helpers.set(path, `helper${helpers.size}`);
    return helpers.get(path);
  });
  const imports = [...helpers].map(([path, name]) => `import ${name} from ${path.slice(0, -1)}.js";`);
  const output = new URL(`../src/lib/datapack/${filename}.generated.js`, import.meta.url);
  writeFileSync(output, `// Generated by scripts/compile-kiln-datapack-schemas.mjs\n${imports.join('\n')}\n${code}\n`);
}

// The larger registry schema is loaded by the browser only when a pack uses it.
const pack = schema('content-pack');
pack.properties.registry = { type: 'object' };
const launcherPack = structuredClone(pack);
launcherPack.$id = 'launcher-content-pack.schema.json';
strictUnknownKeys(launcherPack);
compile('validators', [pack, launcherPack, schema('kiln.mod')], {
  validatePack: 'content-pack.schema.json', validateLauncherPack: 'launcher-content-pack.schema.json', validateManifest: 'kiln.mod.schema.json',
});
compile('registry-validator', [schema('registry-section')], { validateRegistry: 'registry-section.schema.json' });
