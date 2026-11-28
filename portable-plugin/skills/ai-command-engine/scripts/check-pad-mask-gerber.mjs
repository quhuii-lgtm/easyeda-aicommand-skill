#!/usr/bin/env node
// Read-only comparison of native Gerber ZIP exports for one top-side pad-mask edit.
// No EDA connection or project write is performed by this utility.

import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const DEFAULT_LAYERS = Object.freeze({ copper: 'Gerber_TopLayer.GTL', mask: 'Gerber_TopSolderMaskLayer.GTS', paste: 'Gerber_TopPasteMaskLayer.GTP' });
const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 128 * 1024 * 1024;
const MAX_ENTRIES = 512;

function fail(message) { throw new Error(message); }

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function findEocd(buf) {
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50 && i + 22 + buf.readUInt16LE(i + 20) === buf.length) return i;
  }
  fail('ZIP 结束目录缺失或带有不支持的尾随数据。');
}

function readZip(input, label) {
  const buf = Buffer.isBuffer(input) ? input : fs.readFileSync(input);
  if (buf.length > MAX_ARCHIVE_BYTES) fail(`${label} ZIP 超过 ${MAX_ARCHIVE_BYTES} 字节限制。`);
  const eocd = findEocd(buf);
  if (buf.readUInt16LE(eocd + 4) !== 0 || buf.readUInt16LE(eocd + 6) !== 0) fail(`${label} ZIP 是多磁盘格式，拒绝解析。`);
  const entriesCount = buf.readUInt16LE(eocd + 10);
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (entriesCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) fail(`${label} ZIP 使用不支持的 ZIP64 格式。`);
  if (entriesCount > MAX_ENTRIES || cdOffset + cdSize > eocd) fail(`${label} ZIP 中央目录超出安全范围。`);

  const entries = new Map();
  let p = cdOffset;
  let expandedTotal = 0;
  for (let i = 0; i < entriesCount; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) fail(`${label} ZIP 中央目录损坏。`);
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const compressedSize = buf.readUInt32LE(p + 20);
    const uncompressedSize = buf.readUInt32LE(p + 24);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const nameStart = p + 46;
    const next = nameStart + nameLength + extraLength + commentLength;
    if (next > buf.length) fail(`${label} ZIP 中央目录条目越界。`);
    const name = new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(nameStart, nameStart + nameLength)).replaceAll('\\', '/');
    p = next;
    if (!name || name.startsWith('/') || name.split('/').includes('..') || name.endsWith('/')) fail(`${label} ZIP 含不支持的路径条目：${name}`);
    if (entries.has(name)) fail(`${label} ZIP 含重复文件名：${name}`);
    if ((flags & 1) !== 0) fail(`${label} ZIP 条目已加密：${name}`);
    if (method !== 0 && method !== 8) fail(`${label} ZIP 使用不支持的压缩方法 ${method}：${name}`);
    expandedTotal += uncompressedSize;
    if (expandedTotal > MAX_EXPANDED_BYTES) fail(`${label} ZIP 解压后超过安全限制。`);
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) fail(`${label} ZIP 本地文件头损坏：${name}`);
    const localNameLength = buf.readUInt16LE(localOffset + 26);
    const localExtraLength = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buf.length) fail(`${label} ZIP 数据越界：${name}`);
    const compressed = buf.subarray(dataStart, dataEnd);
    let content;
    try { content = method === 0 ? Buffer.from(compressed) : inflateRawSync(compressed, { maxOutputLength: MAX_EXPANDED_BYTES }); }
    catch (error) { fail(`${label} ZIP 解压失败：${name} (${error.message})`); }
    if (content.length !== uncompressedSize || crc32(content) !== crc) fail(`${label} ZIP 校验失败：${name}`);
    entries.set(name, content);
  }
  if (p !== cdOffset + cdSize) fail(`${label} ZIP 中央目录长度不一致。`);
  return entries;
}

function tokenizeGerber(text, label) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++;
    if (i >= text.length) break;
    if (text[i] === '%') {
      const end = text.indexOf('%', i + 1);
      if (end < 0) fail(`${label}: 未闭合的 Gerber 参数块。`);
      tokens.push({ kind: 'ext', value: text.slice(i + 1, end).trim().replace(/\*+$/, '').toUpperCase() });
      i = end + 1;
      if (text[i] === '*') i++;
      continue;
    }
    const end = text.indexOf('*', i);
    if (end < 0) {
      if (text.slice(i).trim()) fail(`${label}: Gerber 记录缺少结束符。`);
      break;
    }
    const value = text.slice(i, end).trim().toUpperCase();
    i = end + 1;
    if (value) tokens.push({ kind: 'std', value });
  }
  return tokens;
}

function exactDecimalScaled(decimal, places, label) {
  const value = String(decimal).trim();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) fail(`${label} 必须是十进制数字。`);
  const frac = match[3] ?? '';
  if (frac.length > places && /[^0]/.test(frac.slice(places))) fail(`${label} 超出 Gerber 坐标精度，无法精确定位。`);
  const digits = `${match[2]}${frac.padEnd(places, '0').slice(0, places)}`;
  const n = BigInt(digits) * (match[1] === '-' ? -1n : 1n);
  if (n > BigInt(Number.MAX_SAFE_INTEGER) || n < BigInt(Number.MIN_SAFE_INTEGER)) fail(`${label} 超出支持范围。`);
  return Number(n);
}

function parseGerber(content, label, targetMm) {
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(content); }
  catch { fail(`${label}: Gerber 不是有效 UTF-8 文本。`); }
  if (text.includes('\0')) fail(`${label}: Gerber 含二进制数据。`);

  const tokens = tokenizeGerber(text, label);
  const macros = new Map();
  const apertures = new Map();
  const records = [];
  let activeAperture = null;
  let format = null;
  let unit = null;
  let seenEnd = false;
  const targetEvents = [];
  for (const token of tokens) {
    const v = token.value;
    if (token.kind === 'ext') {
      if (/^AM[A-Z0-9_.$]+\*/.test(v)) {
        const name = v.slice(2).split('*', 1)[0];
        if (macros.has(name)) fail(`${label}: 重复的宏定义 ${name}。`);
        macros.set(name, v);
        continue;
      }
      const fsMatch = /^FS([LT])A?X(\d)(\d)Y(\d)(\d)$/.exec(v);
      if (fsMatch) {
        if (fsMatch[1] !== 'L') fail(`${label}: 仅支持省略前导零格式。`);
        format = { xInt: Number(fsMatch[2]), xDec: Number(fsMatch[3]), yInt: Number(fsMatch[4]), yDec: Number(fsMatch[5]) };
        if (format.xInt !== format.yInt || format.xDec !== format.yDec) fail(`${label}: X/Y 坐标格式不一致。`);
        records.push({ format: { ...format } });
        continue;
      }
      const unitMatch = /^MO(IN|MM)$/.exec(v);
      if (unitMatch) { unit = unitMatch[1]; records.push({ unit }); continue; }
      const add = /^ADD(\d+)(.+)$/.exec(v);
      if (add) {
        const code = Number(add[1]);
        if (apertures.has(code)) fail(`${label}: 重复的光圈定义 D${code}。`);
        apertures.set(code, add[2]);
        continue;
      }
      // Common RS-274X state and attribute records are preserved as data.
      if (/^(?:LP[DC]|IN|IP|LN|TF|TA|TO|TD|OF|MI|IR|SF|AS|LM|LR|LS|SR|KO|AB|AE|MOMM|MOIN|FSLAX\d+Y\d+)$/.test(v)) {
        records.push(`EXT:${v}`);
        continue;
      }
      fail(`${label}: 遇到未支持的 Gerber 参数 ${v.slice(0, 80)}。`);
    }

    if (v.startsWith('G04')) continue; // comments may include export timestamps; geometry is checked below.
    if (/^G54D\d+$/.test(v)) {
      activeAperture = Number(v.slice(4));
      if (!apertures.has(activeAperture)) fail(`${label}: 使用了未定义光圈 D${activeAperture}。`);
      continue;
    }
    if (/^D\d+$/.test(v) && Number(v.slice(1)) >= 10) {
      activeAperture = Number(v.slice(1));
      if (!apertures.has(activeAperture)) fail(`${label}: 使用了未定义光圈 D${activeAperture}。`);
      continue;
    }
    if (v === 'M02' || v === 'M00') { seenEnd = true; records.push(v); continue; }

    const xy = /^(?:(G0[123]))?(?:X([+-]?\d+))?(?:Y([+-]?\d+))?(?:I([+-]?\d+))?(?:J([+-]?\d+))?D0([123])$/.exec(v);
    if (xy) {
      const op = `D0${xy[6]}`;
      const x = xy[2] === undefined ? null : Number(xy[2]);
      const y = xy[3] === undefined ? null : Number(xy[3]);
      const aperture = op === 'D02' ? null : activeAperture;
      if (aperture !== null && !apertures.has(aperture)) fail(`${label}: 绘制记录引用了未定义光圈。`);
      const macroName = aperture === null ? null : /^[A-Z][A-Z0-9_.$]*/.exec(apertures.get(aperture))?.[0];
      if (macroName && !['C', 'R', 'O', 'P'].includes(macroName) && !macros.has(macroName)) fail(`${label}: 光圈引用了未定义宏 ${macroName}。`);
      const apertureDef = aperture === null ? null : `${apertures.get(aperture)}${macroName && macros.has(macroName) ? `|${macros.get(macroName)}` : ''}`;
      const record = {
        op,
        interpolation: xy[1] ?? '',
        x,
        y,
        i: xy[4] === undefined ? null : Number(xy[4]),
        j: xy[5] === undefined ? null : Number(xy[5]),
        aperture: apertureDef,
      };
      if (op === 'D03') {
        if (x === null || y === null) fail(`${label}: 闪光记录缺少 X/Y 坐标。`);
        if (!format || !unit) fail(`${label}: 闪光记录之前没有声明坐标格式和单位。`);
        const decimalPlaces = format.xDec;
        const scaleFactor = unit === 'MM' ? 1 : 25.4;
        const targetX = exactDecimalScaled(targetMm.xMm, decimalPlaces, '目标 X') / (10 ** decimalPlaces) / scaleFactor;
        const targetY = exactDecimalScaled(targetMm.yMm, decimalPlaces, '目标 Y') / (10 ** decimalPlaces) / scaleFactor;
        const actualX = x / (10 ** decimalPlaces);
        const actualY = y / (10 ** decimalPlaces);
        if (Math.abs(actualX - targetX) < 0.5 / (10 ** decimalPlaces) / scaleFactor && Math.abs(actualY - targetY) < 0.5 / (10 ** decimalPlaces) / scaleFactor) {
          const expectedRawX = exactDecimalScaled(String(targetMm.xMm / scaleFactor), decimalPlaces, '目标 X');
          const expectedRawY = exactDecimalScaled(String(targetMm.yMm / scaleFactor), decimalPlaces, '目标 Y');
          if (x !== expectedRawX || y !== expectedRawY) fail(`${label}: 目标闪光点落在容差内，但没有精确落在请求坐标的 Gerber 网格上。`);
          targetEvents.push(record);
        }
      }
      records.push(record);
      continue;
    }

    // Geometry/state tokens that are valid but not coordinate records are kept verbatim.
    if (/^(?:G0[123]|G36|G37|G74|G75|M0[012])$/.test(v)) { records.push(v); continue; }
    fail(`${label}: 遇到无法安全规范化的 Gerber 记录 ${v.slice(0, 100)}。`);
  }
  if (!seenEnd) fail(`${label}: 缺少 M02/M00 结束记录。`);
  if (!format || !unit) fail(`${label}: 缺少坐标格式或单位声明。`);
  return { records, targetEvents, format, unit };
}

function canonicalNonGerber(buf, name, label) {
  // Excellon output has one known non-geometric volatile field: export timestamp.
  if (/\.drl$/i.test(name)) {
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch { fail(`${label}: Excellon 钻孔文件不是有效 UTF-8 文本。`); }
    return `excellon:${text.replace(/^;EasyEDA Pro (v[^,\r\n]+), \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/gm, ';EasyEDA Pro $1, <export-time>')}`;
  }
  // Other non-Gerber entries (manifest and order notes) must be byte-identical.
  if (buf.includes(0)) return `binary:${buf.toString('base64')}`;
  return `text:${buf.toString('base64')}`;
}

function canonicalEntries(entries, label, targetMm) {
  const result = new Map();
  const parsedGerbers = new Map();
  for (const [name, bytes] of entries) {
    if (/\.(?:gbr|ger|g[0-9a-z]{1,2}|gt[ops]|gb[ops]|gm[0-9a-z]*)$/i.test(name)) {
      const parsed = parseGerber(bytes, `${label}/${name}`, targetMm);
      parsedGerbers.set(name, parsed);
      result.set(name, JSON.stringify(parsed.records));
    } else {
      result.set(name, canonicalNonGerber(bytes, name, `${label}/${name}`));
    }
  }
  return { normalized: result, gerbers: parsedGerbers };
}

function findExactTarget(parsed, name, targetMm) {
  if (!parsed) fail(`缺少必须的 Gerber 层：${name}`);
  if (parsed.targetEvents.length !== 1) fail(`${name}: 目标坐标 ${targetMm.xMm}, ${targetMm.yMm} mm 必须恰有一个闪光点，实际 ${parsed.targetEvents.length} 个。`);
  return parsed.targetEvents[0];
}

function analyzeEntries(beforeEntries, afterEntries, reopenEntries, options) {
  const { xMm, yMm, copperLayer, maskLayer, pasteLayer } = options;
  const targetMm = { xMm: String(xMm), yMm: String(yMm) };
  const beforeNames = [...beforeEntries.keys()].sort();
  const afterNames = [...afterEntries.keys()].sort();
  if (JSON.stringify(beforeNames) !== JSON.stringify(afterNames)) fail('前后 Gerber ZIP 文件清单不同，不能证明改动仅限目标阻焊开窗。');
  if (reopenEntries) {
    const reopenNames = [...reopenEntries.keys()].sort();
    if (JSON.stringify(afterNames) !== JSON.stringify(reopenNames)) fail('保存重开 Gerber ZIP 文件清单与写入后不一致。');
  }
  for (const required of [copperLayer, maskLayer, pasteLayer]) if (!beforeEntries.has(required)) fail(`基线 ZIP 缺少必须层：${required}`);

  const before = canonicalEntries(beforeEntries, 'before', targetMm);
  const after = canonicalEntries(afterEntries, 'after', targetMm);
  const reopen = reopenEntries ? canonicalEntries(reopenEntries, 'reopen', targetMm) : null;

  const copperBefore = findExactTarget(before.gerbers.get(copperLayer), copperLayer, targetMm);
  const copperAfter = findExactTarget(after.gerbers.get(copperLayer), copperLayer, targetMm);
  const maskBefore = findExactTarget(before.gerbers.get(maskLayer), maskLayer, targetMm);
  const maskAfter = findExactTarget(after.gerbers.get(maskLayer), maskLayer, targetMm);
  const pasteBefore = findExactTarget(before.gerbers.get(pasteLayer), pasteLayer, targetMm);
  const pasteAfter = findExactTarget(after.gerbers.get(pasteLayer), pasteLayer, targetMm);

  const failures = [];
  for (const [name, a, b] of [[copperLayer, copperBefore, copperAfter], [pasteLayer, pasteBefore, pasteAfter]]) {
    if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`${name} 的目标焊盘图形发生变化。`);
  }
  if (JSON.stringify(maskBefore) === JSON.stringify(maskAfter)) failures.push('目标 GTS 开窗没有变化。');
  if (maskAfter.aperture !== copperAfter.aperture) failures.push('修改后的顶层阻焊开窗与同位置顶层铜焊盘图形不一致。');

  const differences = [];
  for (const name of beforeNames) {
    if (name === maskLayer) {
      const a = before.gerbers.get(name);
      const b = after.gerbers.get(name);
      if (!a || !b) fail(`目标阻焊层无法解析：${name}`);
      const stripTarget = (parsed) => parsed.records.map((record) => record.op === 'D03' && record.x !== null && record.y !== null && record.x === maskBefore.x && record.y === maskBefore.y ? { ...record, aperture: '[TARGET_MASK_FLASH]' } : record);
      if (JSON.stringify(stripTarget(a)) !== JSON.stringify(stripTarget(b))) failures.push(`${name} 除目标闪光点外还有其他制造图形变化。`);
      const diffCount = a.records.filter((r, i) => JSON.stringify(r) !== JSON.stringify(b.records[i])).length;
      if (a.records.length !== b.records.length || diffCount !== 1) failures.push(`${name} 的规范化图形差异不是单个目标闪光点（记录差异 ${diffCount}）。`);
    } else if (before.normalized.get(name) !== after.normalized.get(name)) {
      failures.push(`${name} 的制造几何或文件内容发生变化。`);
    }
    if (reopen && after.normalized.get(name) !== reopen.normalized.get(name)) failures.push(`${name} 保存重开后与写入后不一致。`);
  }
  if (maskBefore.x !== maskAfter.x || maskBefore.y !== maskAfter.y) failures.push('阻焊目标点坐标发生变化。');
  if (pasteBefore.x !== pasteAfter.x || pasteBefore.y !== pasteAfter.y) failures.push('锡膏目标点坐标发生变化。');

  return {
    ok: failures.length === 0,
    target: { xMm: targetMm.xMm, yMm: targetMm.yMm, copperLayer, maskLayer, pasteLayer },
    aperture: {
      copperBefore: copperBefore.aperture,
      copperAfter: copperAfter.aperture,
      maskBefore: maskBefore.aperture,
      maskAfter: maskAfter.aperture,
      pasteBefore: pasteBefore.aperture,
      pasteAfter: pasteAfter.aperture,
    },
    fileCount: beforeNames.length,
    reopenCompared: Boolean(reopen),
    failures,
  };
}

/** Compare native Gerber ZIPs. Inputs may be file paths or Buffers. Throws on unsafe/unsupported data. */
export function analyzePadMaskGerberComparison({ beforeZip, afterZip, reopenZip, xMm, yMm, copperLayer = DEFAULT_LAYERS.copper, maskLayer = DEFAULT_LAYERS.mask, pasteLayer = DEFAULT_LAYERS.paste } = {}) {
  if (!beforeZip || !afterZip) fail('必须提供 beforeZip 和 afterZip。');
  if (xMm === undefined || yMm === undefined) fail('必须提供从基线 Gerber 核对过的目标 xMm 和 yMm 坐标。');
  const beforeEntries = readZip(beforeZip, '基线');
  const afterEntries = readZip(afterZip, '写入后');
  const reopenEntries = reopenZip ? readZip(reopenZip, '重开后') : null;
  return analyzeEntries(beforeEntries, afterEntries, reopenEntries, { xMm, yMm, copperLayer, maskLayer, pasteLayer });
}

function parseArgs(args) {
  const out = { ...DEFAULT_LAYERS };
  const names = { '--before': 'beforeZip', '--after': 'afterZip', '--reopen': 'reopenZip', '--x-mm': 'xMm', '--y-mm': 'yMm', '--copper': 'copperLayer', '--mask': 'maskLayer', '--paste': 'pasteLayer' };
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (key === '--help' || key === '-h') { out.help = true; continue; }
    if (!(key in names)) fail(`未知参数：${key}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) fail(`${key} 缺少参数值。`);
    out[names[key]] = value;
  }
  return out;
}

function helpText() {
  return `用法：node check-pad-mask-gerber.mjs --before <基线.zip> --after <写入后.zip> --x-mm <毫米> --y-mm <毫米> [选项]\n\n` +
    `选项：\n` +
    `  --reopen <重开后.zip>   可选；要求重开后与写入后完全一致\n` +
    `  --x-mm <毫米>           目标焊盘在基线 Gerber 中的 X 坐标\n` +
    `  --y-mm <毫米>           目标焊盘在基线 Gerber 中的 Y 坐标\n` +
    `  --copper <文件名>        顶层铜层（默认 ${DEFAULT_LAYERS.copper}）\n` +
    `  --mask <文件名>          顶层阻焊层（默认 ${DEFAULT_LAYERS.mask}）\n` +
    `  --paste <文件名>         顶层锡膏层（默认 ${DEFAULT_LAYERS.paste}）\n` +
    `\n只读比较 Gerber ZIP：必须存在且唯一的目标闪光点，改动仅能是目标 GTS 开窗，并与同位置 GTL 焊盘形状相同。其余所有制造文件及图形须保持一致。`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.help) { process.stdout.write(helpText() + '\n'); process.exitCode = 0; }
    else {
      const result = analyzePadMaskGerberComparison(args);
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      process.exitCode = result.ok ? 0 : 1;
    }
  } catch (error) {
    process.stderr.write(`检查失败（拒绝放行）：${error.message}\n`);
    process.exitCode = 2;
  }
}
