import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const templates = {
  stackup: 'jlc-4layer-2-1-1-2oz-stackup.json',
  rules: 'jlc-4layer-2-1-1-2oz-rules.json',
};

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}

function applyChanges(config, changes, file) {
  if (!Array.isArray(changes)) throw new Error(`${file} changes must be an array`);
  for (const { path, value } of changes) {
    if (!Array.isArray(path) || !path.length || path.some(key => typeof key !== 'string')) {
      throw new Error(`${file} changes require a non-empty array of string keys as path`);
    }
    const location = `${file}/${path.join('/')}`;
    const parent = path.slice(0, -1).reduce((entry, key) => {
      if (!entry || typeof entry !== 'object' || !Object.hasOwn(entry, key)) {
        throw new Error(`Unknown configuration path: ${location}`);
      }
      return entry[key];
    }, config);
    const key = path.at(-1);
    if (!parent || typeof parent !== 'object' || !Object.hasOwn(parent, key)) {
      throw new Error(`Unknown configuration path: ${location}`);
    }
    if (!['number', 'boolean', 'string'].includes(typeof value) ||
        typeof parent[key] !== typeof value ||
        (typeof value === 'number' && !Number.isFinite(value))) {
      throw new Error(`Expected a scalar of the original type at ${location}`);
    }
    parent[key] = value;
  }
  return config;
}

try {
  const [outputDirectory, changesFile, ...extra] = process.argv.slice(2);
  if (!outputDirectory || extra.length || outputDirectory === '--help') {
    console.log('Usage: node generate-pcb-config.mjs <new-output-directory> [reviewed-changes.json]');
    process.exitCode = outputDirectory === '--help' ? 0 : 1;
  } else {
    const changes = changesFile ? readJson(changesFile) : {};
    if (!changes || Array.isArray(changes) || typeof changes !== 'object' ||
        Object.keys(changes).some(key => !Object.hasOwn(templates, key))) {
      throw new Error('Expected a JSON object with optional stackup and rules change lists');
    }
    const outputs = Object.entries(templates).map(([kind, name]) => {
      const source = new URL(`../examples/${name}`, import.meta.url);
      if (!Object.hasOwn(changes, kind)) return [name, readFileSync(source)];
      const config = applyChanges(readJson(source), changes[kind], kind);
      return [name, `${JSON.stringify(config, null, 2)}\n`];
    });
    const directory = resolve(outputDirectory);
    mkdirSync(directory);
    for (const [name, contents] of outputs) {
      writeFileSync(join(directory, name), contents, { flag: 'wx' });
      console.log(join(directory, name));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
