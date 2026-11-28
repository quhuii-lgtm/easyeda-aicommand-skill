import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkPlacementDfm } from './check-pcb-placement.mjs';

const mmPerMil = 0.0254;
const stages = ['setup', 'placement', 'routing', 'repour', 'manufacturing'];
const positive = value => Number.isFinite(value) && value > 0;
const text = value => typeof value === 'string' && value.trim().length > 0;
const digest = value => createHash('sha256').update(value).digest('hex');
const below = (actual, limit) => actual + 1e-9 < limit;
const sha256 = value => typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value);
const stableJson = value => JSON.stringify(value, (_, node) => node && typeof node === 'object' && !Array.isArray(node)
	? Object.fromEntries(Object.keys(node).sort().map(key => [key, node[key]])) : node);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function comparePlacementInventory(planned, actual) {
	if (!Array.isArray(actual) || !Array.isArray(planned)) return { complete: false, reason: '宿主或摆放清单未提供器件数组' };
	const byRef = new Map(actual.map(item => [item.designator, item]));
	if (byRef.size !== actual.length || actual.some(item => !text(item.designator))) return { complete: false, reason: '宿主位号缺失或重复' };
	const expected = new Set(planned.map(item => item.ref));
	const unlisted = actual.filter(item => !expected.has(item.designator)).map(item => item.designator);
	const extra = planned.filter(item => !byRef.has(item.ref)).map(item => item.ref);
	const mismatched = planned.filter((item) => {
		const found = byRef.get(item.ref);
		if (!found) return false;
		const offset = Math.hypot(item.xMm - found.x * mmPerMil, item.yMm - found.y * mmPerMil);
		const turn = Math.abs(((item.rotationDeg - found.rotation) % 360 + 540) % 360 - 180);
		return (item.side === 'top' ? 1 : 2) !== found.layer || !(offset <= 0.001 && turn <= 0.01);
	}).map(item => item.ref);
	return { complete: !unlisted.length && !extra.length && !mismatched.length, unlisted, extra, mismatched };
}

function readPourSelectors(source, docUuid) {
	const newest = new Map();
	let document;
	for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
		if (!line.trim()) continue;
		const separator = line.indexOf('||');
		if (separator < 0) throw new Error('PCB 源码格式无法识别');
		const header = JSON.parse(line.slice(0, separator));
		if (header.type !== 'DOCHEAD' && header.type !== 'RULE_SELECTOR') continue;
		const body = line.slice(separator + 2).replace(/\|$/, '');
		const value = body ? JSON.parse(body) : null;
		if (header.type === 'DOCHEAD') { document = value; continue; }
		const id = JSON.parse(header.id);
		if (id?.[0] !== 'RULE_SELECTOR' || id?.[1]?.[0] !== 'POUR') continue;
		if (!text(id[1][1]) || !Number.isSafeInteger(header.ticket)) throw new Error('铺铜规则绑定的 ID 或修订序号无效');
		if (header.ticket >= (newest.get(id[1][1])?.ticket ?? -Infinity)) newest.set(id[1][1], { ticket: header.ticket, value });
	}
	if (document?.docType !== 'PCB' || document.uuid !== docUuid) throw new Error('规则对照源码与目标 PCB 不符');
	return new Map([...newest].filter(([, entry]) => entry.value !== null && entry.value !== '').map(([id, entry]) => [id, entry.value]));
}

export function comparePourRuleBindings(beforeSource, afterSource, docUuid) {
	const before = readPourSelectors(beforeSource, docUuid);
	const after = readPourSelectors(afterSource, docUuid);
	return [...new Set([...before.keys(), ...after.keys()])].sort().filter(id => stableJson(before.get(id)) !== stableJson(after.get(id)))
		.map(id => ({ id, before: before.get(id) ?? null, after: after.get(id) ?? null }));
}

export function checkViaDrills(source, docUuid, minimumGapMm, minimumRingMm) {
	const records = new Map();
	let document;
	for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
		if (!line.trim()) continue;
		const separator = line.indexOf('||');
		if (separator < 0) throw new Error('PCB 源码格式无法识别');
		const header = JSON.parse(line.slice(0, separator));
		if (!['DOCHEAD', 'VIA'].includes(header.type)) continue;
		const value = line.slice(separator + 2).replace(/\|$/, '');
		const data = value ? JSON.parse(value) : null;
		if (header.type === 'DOCHEAD') {
			document = data;
			continue;
		}
		if (!text(header.id) || !Number.isSafeInteger(header.ticket)) throw new Error('过孔记录缺少 ID 或修订序号');
		if (header.ticket >= (records.get(header.id)?.ticket ?? -Infinity)) records.set(header.id, { ticket: header.ticket, data });
	}
	if (document?.docType !== 'PCB' || document.uuid !== docUuid) throw new Error('源码与目标 PCB 不符');
	const vias = [], unsupported = [], findings = [];
	for (const [id, { data }] of records) {
		if (data === null || data === '') continue;
		const { centerX: x, centerY: y, holeDiameter: hole, viaDiameter: outer, viaType, netName: net } = data;
		if (viaType !== 'NORMAL' || ![x, y].every(Number.isFinite) || !positive(hole) || !positive(outer)) {
			unsupported.push({ id, reason: '非常规过孔或缺精确孔径、位置' });
			continue;
		}
		const ringMm = (outer - hole) * mmPerMil / 2;
		if (ringMm <= 0 || (positive(minimumRingMm) && ringMm + 0.000002 < minimumRingMm))
			findings.push({ check: 'via-annular-ring', id, net, x, y, ringMm, requiredMm: minimumRingMm ?? null, holeMm: hole * mmPerMil, outerMm: outer * mmPerMil });
		vias.push({ id, net, x, y, hole });
	}
	vias.sort((a, b) => a.x - b.x);
	const maxHoleMil = vias.reduce((maximum, via) => Math.max(maximum, via.hole), 0);
	if (positive(minimumGapMm)) {
		for (let i = 0; i < vias.length; i++) {
			const a = vias[i];
			for (let j = i + 1; j < vias.length; j++) {
				const b = vias[j];
				if ((b.x - a.x - (a.hole + maxHoleMil) / 2) * mmPerMil > minimumGapMm) break;
				const gapMm = (Math.hypot(b.x - a.x, b.y - a.y) - (a.hole + b.hole) / 2) * mmPerMil;
				if (below(gapMm, minimumGapMm)) findings.push({ check: 'via-hole-to-hole', a, b, gapMm, minimumGapMm });
			}
		}
	}
	return { count: vias.length, minimumGapMm: minimumGapMm ?? null, positionUnit: 'mil', includesSameNet: true, findings, unsupported };
}

function compareSetupRules(expected, actual) {
	const differences = [];
	for (const [category, ruleType] of [['Spacing', 'Safe Spacing'], ['Physics', 'Track']]) {
		const wanted = expected[category]?.[ruleType];
		if (!isRecord(wanted) || Object.values(wanted).filter(rule => rule?.isSetDefault === true).length !== 1
			|| Object.values(wanted).some(rule => typeof rule?.isSetDefault !== 'boolean')) {
			throw new Error(`规则文件中的 ${ruleType} 须恰有一条通用默认规则，专用规则须明确为非默认`);
		}
		const names = Object.keys(wanted).sort();
		const applied = Object.keys(actual[category]?.[ruleType] ?? {}).sort();
		if (stableJson(names) !== stableJson(applied)) differences.push({ path: [category, ruleType], expected: names, actual: applied });
	}
	function compare(wanted, applied, path) {
		if (wanted !== null && typeof wanted === 'object' && applied !== null && typeof applied === 'object'
			&& Array.isArray(wanted) === Array.isArray(applied)) {
			if (!Array.isArray(wanted) || wanted.length === applied.length) {
				for (const [key, value] of Object.entries(wanted)) {
					if (!['isRule', 'categorayKey', 'redStar'].includes(key)) compare(value, applied[key], [...path, key]);
				}
				return;
			}
		}
		if (wanted === applied || (Number.isFinite(wanted) && Number.isFinite(applied) && Math.abs(wanted - applied) < 1e-9)) return;
		differences.push({ path, expected: wanted, actual: applied ?? null });
	}
	compare(expected, actual, []);
	return differences;
}

function readSetupSource(source, docUuid) {
	const layers = new Map();
	const selectors = new Map();
	let document;
	for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
		if (!line.trim()) continue;
		const separator = line.indexOf('||');
		if (separator < 0) throw new Error('PCB 源码格式无法识别');
		const header = JSON.parse(line.slice(0, separator));
		if (!['DOCHEAD', 'LAYER_PHYS', 'RULE_SELECTOR'].includes(header.type)) continue;
		const data = JSON.parse(line.slice(separator + 2).replace(/\|$/, '') || 'null');
		if (header.type === 'DOCHEAD') { document = data; continue; }
		if (header.type === 'RULE_SELECTOR') {
			const id = JSON.parse(header.id);
			if (id?.[0] !== 'RULE_SELECTOR' || !Array.isArray(id[1]) || !text(id[1][0]) || !Number.isSafeInteger(header.ticket)) {
				throw new Error('规则绑定记录缺少身份或修订序号');
			}
			const key = stableJson(id);
			if (header.ticket >= (selectors.get(key)?.ticket ?? -Infinity)) selectors.set(key, { id: id[1], data, ticket: header.ticket });
			continue;
		}
		const [, id] = JSON.parse(header.id);
		if (!Number.isSafeInteger(id) || !Number.isSafeInteger(header.ticket)) throw new Error('物理叠层记录缺少层号或修订序号');
		if (header.ticket >= (layers.get(id)?.ticket ?? -Infinity)) layers.set(id, { id, ticket: header.ticket, data });
	}
	if (document?.docType !== 'PCB' || document.uuid !== docUuid) throw new Error('叠层源码与目标 PCB 不符');
	const active = [...layers.values()].filter(layer => layer.data && typeof layer.data === 'object');
	if (!active.length || active.some(({ data }) => ![data.zIndex, data.thickness, data.permittivity, data.lossTangent].every(Number.isFinite))) {
		throw new Error('物理叠层的层序或物理数值未读全');
	}
	const stack = active.sort((a, b) => a.data.zIndex - b.data.zIndex).map(({ id, data }) => ({
		id, thicknessMm: data.thickness * mmPerMil, permittivity: data.permittivity, lossTangent: data.lossTangent,
	}));
	const scopes = [...selectors].sort(([a], [b]) => a.localeCompare(b))
		.flatMap(([, { id, data }]) => data === null || data === '' ? [] : [{ id, data }]);
	return { stack, scopes };
}

function isDefaultNetScope({ id, data }) {
	if (!['NET', 'NET_CLASS'].includes(id[0]) || !isRecord(data) || data.parent != null) return false;
	const empty = value => value === undefined || (isRecord(value) && !Object.keys(value).length);
	const knownKeys = ['ruleOrder', 'ruleKeyValue', 'copperValue', 'innerPlaneValue', 'parent'];
	return Object.keys(data).every(key => knownKeys.includes(key)) && empty(data.copperValue) && empty(data.innerPlaneValue)
		&& (empty(data.ruleKeyValue) || (isRecord(data.ruleKeyValue) && Object.values(data.ruleKeyValue).every(value =>
			value === 'default' || (Array.isArray(value) && value.length === 2 && value[0] === 'default' && value[1] === null))));
}

function findUnexpectedNetBindings(expected, rows) {
	const groups = new Map(Object.values(expected).flatMap(group => Object.entries(group)));
	const invalid = [], explicit = [];
	function visit(ruleRows) {
		for (const row of ruleRows) {
			if (!isRecord(row)) throw new Error('网络规则条目格式无法识别');
			if (row.targetNet != null && row.targetNet !== '') explicit.push({ kind: 'targetNet', bound: row.targetNet, name: row.name, type: row.type });
			for (const [kind, bound] of Object.entries(row)) {
				if (['type', 'name', 'sub', 'targetNet'].includes(kind) || bound === null || bound === '' || bound === 'default') continue;
				const detail = { kind, bound, name: row.name, type: row.type };
				const family = groups.get(kind);
				if (!family || typeof bound !== 'string' || !Object.hasOwn(family, bound)) invalid.push(detail);
				else if (family[bound]?.isSetDefault !== true) explicit.push(detail);
			}
			if (row.sub != null) {
				if (!Array.isArray(row.sub)) throw new Error('网络类成员格式无法识别');
				visit(row.sub);
			}
		}
	}
	visit(rows);
	return { invalid, explicit };
}

export async function checkPcbStage(config, root, send) {
	const { stage, projectUuid, docUuid, instanceId, process: processRules = {} } = config;
	if (!stages.includes(stage) || ![projectUuid, docUuid, instanceId].every(text)) throw new Error('需要阶段、实例、工程 UUID 和 PCB UUID');
	for (const key of ['minimumViaHoleGapMm', 'minimumViaAnnularRingMm', 'minimumMaskBridgeMm', 'minimumSilkDrillGapMm']) {
		if (processRules[key] !== undefined && !positive(processRules[key])) throw new Error(`${key} 必须为正的毫米数`);
	}
	const report = { stage, target: { instanceId, projectUuid, docUuid }, processSource: processRules.source ?? null,
		readOnly: true, checks: {}, findings: [], pending: [] };
	const pending = (check, reason) => report.pending.push({ check, reason });
	const finding = (check, detail) => report.findings.push({ check, detail });
	const readJson = async file => JSON.parse((await readFile(resolve(root, file), 'utf8')).replace(/^\uFEFF/, ''));
	const readZip = async file => (await readFile(resolve(root, file))).toString('base64');
	const targetParams = { __projectUuid: projectUuid, __docUuid: docUuid };
	const check = async (cmd, params = {}) => {
		try {
			const result = await send(cmd, { ...params, ...targetParams });
			if (result === undefined || result === null) throw new Error('未返回结果');
			return result;
		}
		catch (error) {
			pending(cmd, error.message);
			return undefined;
		}
	};
	const revision = await check('pcb.getRevision');
	if (!sha256(revision?.digest) || revision.target?.uuid !== docUuid
		|| revision.target?.parentProjectUuid !== projectUuid) {
		pending('revision', '无法确认当前工程、PCB 和修订');
		return { ...report, status: 'incomplete' };
	}
	report.revision = revision.digest;
	report.rulesDigest = revision.rulesDigest ?? null;
	if (config.expectedRevision !== undefined && config.expectedRevision !== report.revision) {
		pending('revision', '请求指定的 PCB 修订已过期');
		return { ...report, status: 'incomplete', freshness: 'stale' };
	}
	const finish = async () => {
		const after = await check('pcb.getRevision', { expectedDigest: revision.digest, ...(sha256(revision.rulesDigest) ? { expectedRulesDigest: revision.rulesDigest } : {}) });
		report.freshness = after?.target?.uuid === docUuid && after.target.parentProjectUuid === projectUuid
			&& after.digest === revision.digest && sha256(revision.rulesDigest) && after.rulesDigest === revision.rulesDigest ? 'current'
			: after?.digest ? 'stale' : 'unknown';
		if (report.freshness !== 'current') pending('revision', '检查后板卡或修订无法再次确认，结果不可作为当前板结论');
		return { ...report, status: report.freshness !== 'current' ? 'incomplete' : report.findings.length ? 'fail' : report.pending.length ? 'incomplete' : 'pass' };
	};
	const confirmedProcess = text(processRules.source);
	if (!confirmedProcess) pending('process', '缺适用于本次订单的工艺参数来源');
	if (stage === 'setup') {
		const { rulesFile, stackupFile } = config;
		if (![rulesFile, stackupFile].every(text)) throw new Error('建板检查需要两份已确定的 EDA 原生配置文件');
		const [rules, stackup] = await Promise.all([readJson(rulesFile), readJson(stackupFile)]);
		const approved = processRules.expectedRulesFile ? await readJson(processRules.expectedRulesFile) : undefined;
		if (approved && !Array.isArray(approved.scope?.netRules)) throw new Error('已批准的规则读回文件缺少 scope.netRules');
		const actualRules = await check('pcb.getDesignRules');
		if (actualRules?.document?.uuid !== docUuid || actualRules.document.parentProjectUuid !== projectUuid || !actualRules.configuration?.config) {
			pending('design-rules', '未取得目标板的设计规则');
		}
		else {
			const differences = compareSetupRules(rules, actualRules.configuration.config);
			report.checks.setupRules = { name: actualRules.configurationName, expectedSha256: digest(stableJson(rules)), differences };
			if (differences.length) finding('design-rules', differences);
			if (!Array.isArray(actualRules.netRules)) pending('net-rules', '未取得网络规则绑定');
			else if (approved) {
				const actual = { configuration: actualRules.configuration, netRules: actualRules.netRules };
				const matches = stableJson(approved.scope) === stableJson(actual);
				report.checks.setupBindings = { matches, expectedSha256: digest(stableJson(approved.scope)), actualSha256: digest(stableJson(actual)) };
				if (!matches) finding('net-rules', { expected: approved.scope, actual });
			}
			else {
				try {
					const { invalid, explicit } = findUnexpectedNetBindings(rules, actualRules.netRules);
					if (invalid.length) finding('net-rules', invalid);
					if (explicit.length) pending('net-rules', { reason: '专用网络绑定缺少已批准的对照', bindings: explicit });
				}
				catch (error) { pending('net-rules', error.message); }
			}
		}
		const copperRows = stackup.layerManagement?.map(row => row.values).filter(layer => ['TOP', 'BOTTOM', 'SIGNAL', 'PLANE'].includes(layer?.layerType));
		const copperType = type => ['TOP', 'BOTTOM'].includes(type) ? 'SIGNAL' : type;
		const expectedCopper = copperRows?.filter(layer => [1, 2].includes(layer.status))
			.map(layer => ({ id: layer.layerId, type: copperType(layer.layerType) })).sort((a, b) => a.id - b.id);
		if (!expectedCopper?.length || expectedCopper.some(layer => !Number.isInteger(layer.id))) throw new Error('叠层文件缺少启用的铜层');
		const layers = await check('pcb.listLayers');
		const copper = Array.isArray(layers) ? layers.filter(layer => ['TOP', 'BOTTOM', 'SIGNAL', 'PLANE'].includes(layer.type)) : [];
		if (!copper.length || copper.some(layer => ![0, 1, 2].includes(layer.layerStatus ?? layer.status) || !Number.isInteger(layer.id ?? layer.layerId))) {
			pending('enabled-copper', '无法读取铜层的启用状态');
		}
		else {
			const active = copper.filter(layer => (layer.layerStatus ?? layer.status) !== 0)
				.map(layer => ({ id: layer.id ?? layer.layerId, type: copperType(layer.type) })).sort((a, b) => a.id - b.id);
			report.checks.enabledCopper = { expected: expectedCopper, actual: active };
			if (stableJson(expectedCopper) !== stableJson(active)) finding('enabled-copper', report.checks.enabledCopper);
		}
		const expectedStack = stackup.physicalStacking?.map(({ values }) => ({
			id: values['Layer Id'], thicknessMm: values.Thickness, permittivity: values.Permittivity, lossTangent: values['Loss Tangent'],
		}));
		if (!expectedStack?.length || expectedStack.some(layer => !Object.values(layer).every(Number.isFinite))) throw new Error('叠层文件缺层号或物理数值');
		const source = await check('project.getDocumentSource');
		try {
			const { stack: appliedStack, scopes } = readSetupSource(source?.source ?? '', docUuid);
			const differences = expectedStack.length !== appliedStack.length || expectedStack.some((layer, index) => {
				const actual = appliedStack[index];
				return layer.id !== actual.id || Math.abs(layer.thicknessMm - actual.thicknessMm) > 0.000013
					|| Math.abs(layer.permittivity - actual.permittivity) > 1e-9 || Math.abs(layer.lossTangent - actual.lossTangent) > 1e-9;
			});
			report.checks.setupStackup = { expected: expectedStack, actual: appliedStack, expectedSha256: digest(stableJson(stackup)) };
			if (differences) finding('physical-stack', '实际层序、厚度或介电参数与配置文件不符');
			const customScopes = scopes.filter(scope => !isDefaultNetScope(scope));
			if (processRules.expectedRuleBindingsSource) {
				const reference = await readFile(resolve(root, processRules.expectedRuleBindingsSource), 'utf8');
				const expectedScopes = readSetupSource(reference, docUuid).scopes.filter(scope => !isDefaultNetScope(scope));
				const matches = stableJson(expectedScopes) === stableJson(customScopes);
				report.checks.sourceBindings = { matches, expected: expectedScopes, actual: customScopes };
				if (!matches) finding('source-rule-bindings', report.checks.sourceBindings);
			}
			else if (customScopes.length) pending('source-rule-bindings', { reason: '专用网络、区域或其他源码规则绑定缺少同板对照', bindings: customScopes });
		}
		catch (error) { pending('physical-stack', error.message); }
		return finish();
	}
	if (processRules.profile || processRules.expectedRulesFile) {
		const actual = await check('pcb.getDesignRules');
		if (actual?.configuration && Array.isArray(actual.netRules)) {
			const scope = { configuration: actual.configuration, netRules: actual.netRules };
			report.checks.designRules = { name: actual.configurationName, scopeSha256: digest(stableJson(scope)), scope };
			if (processRules.expectedRulesFile) {
				const expected = await readJson(processRules.expectedRulesFile);
				if (expected.name !== actual.configurationName || stableJson(expected.scope) !== stableJson(scope))
					finding('design-rule-scope', { actual: report.checks.designRules.scopeSha256, expectedName: expected.name, actualName: actual.configurationName });
			}
			else pending('design-rule-scope', '缺已核对的规则及网络绑定快照');
		}
		else pending('design-rule-scope', '未读到当前板完整配置或网络绑定');
	}
	if (processRules.beforeRuleChangeSource) {
		const current = await check('project.getDocumentSource');
		if (typeof current?.source === 'string') {
			try {
				const before = await readFile(resolve(root, processRules.beforeRuleChangeSource), 'utf8');
				const changed = comparePourRuleBindings(before, current.source, docUuid);
				report.checks.pourRuleBindings = { beforeSourceSha256: digest(before), afterSourceSha256: digest(current.source), changed };
				if (changed.length) finding('pour-rule-bindings', changed);
			}
			catch (error) { pending('pour-rule-bindings', error.message); }
		}
		else pending('pour-rule-bindings', '无法获取当前板源码');
	}
	if (processRules.profile) {
		const profile = await readJson(processRules.profile);
		const details = await check('pcb.checkManufacturingProfile', { profile });
		if (details) report.checks.profile = details;
		if (!details || details.projectUuid !== projectUuid || details.documentUuid !== docUuid || !['matched-within-scope', 'mismatch'].includes(details.overall))
			pending('stackup', '层序、铜厚、制造工艺或实际规则仍有未核实项');
		else if (details.overall === 'mismatch') finding('stackup', { items: details.items });
	}
	if (stage === 'manufacturing') {
		if (!config.saveReadbackFile) pending('saved-revision', '缺保存重开与当前板修订对照');
		else {
			const receipt = await readJson(config.saveReadbackFile);
			const saved = receipt.data ?? receipt;
			const current = saved.persistenceVerified === true && saved.phases?.closed === true && text(saved.phases.reopenedTabId)
				&& saved.target?.uuid === docUuid && saved.target.parentProjectUuid === projectUuid && saved.after === report.revision;
			report.checks.savedRevision = { current, revision: saved.after, target: saved.target };
			if (!current) pending('saved-revision', '保存重开回执不属于当前 PCB 或修订');
		}
	}

	if (stage === 'placement') {
		if (config.placementFile) {
			const input = await readJson(config.placementFile);
			if (input.revision !== report.revision || (input.projectUuid !== undefined && input.projectUuid !== projectUuid)
				|| (input.docUuid !== undefined && input.docUuid !== docUuid)) pending('placement', '摆放清单与当前工程、板或修订不一致');
			else {
				const inventory = comparePlacementInventory(input.components, await check('pcb.listComponents'));
				const result = checkPlacementDfm({ ...input, requireAssemblyEnvelopes: input.requireAssemblyEnvelopes ?? Boolean(processRules.profile) });
				report.checks.placement = { ...result, inventory, status: !inventory.complete && result.status === 'pass' ? 'incomplete' : result.status };
				if (!inventory.complete) pending('placement-inventory', inventory);
				for (const item of result.findings) finding('placement', item);
				for (const item of result.unresolved) pending('placement', item);
			}
		}
		else pending('placement', '缺实配尺寸、板框和装配清单');
		pending('assembly-details', '夹持区、V 割、跨板干涉与引脚/极性匹配须结合实际装配核对');
	}
	else {
		const drc = await check('pcb.runDrcDetailed');
		if (drc) {
			report.checks.drc = drc;
			const binding = drc.revision;
			const same = binding?.target?.uuid === docUuid && binding.target.parentProjectUuid === projectUuid
				&& binding.before === report.revision && binding.after === report.revision
				&& sha256(report.rulesDigest) && binding.rulesBefore === report.rulesDigest && binding.rulesAfter === report.rulesDigest;
			const completeRows = Array.isArray(drc.violations) && drc.violations.length === drc.totalCount && !drc.truncated && !drc.incomplete;
			if (same && drc.totalCount > 0) finding('native-drc', { count: drc.totalCount, categories: drc.categoryCount, violations: drc.violations, completeRows });
			if (!same || !completeRows || drc.coverage?.ruleCoverage !== 'verified') pending('native-drc', '修订、结果明细或实际执行规则覆盖未证实');
		}
		if (confirmedProcess && processRules.pcbDfm) {
			const result = await check('pcb.runDfm', processRules.pcbDfm);
			if (result) {
				report.checks.pcbDfm = result;
				if (result.complete && result.passed === false) finding('pcb-dfm', { results: result.results });
				if (!result.complete || result.checkScope?.revision !== report.revision) pending('pcb-dfm', '检查项或修订证据未齐');
			}
		}
		else pending('pcb-dfm', '缺板材、板厚和订单铜厚');
		const source = await check('project.getDocumentSource');
		if (source) {
			try {
				const holes = checkViaDrills(source.source, docUuid, confirmedProcess ? processRules.minimumViaHoleGapMm : undefined,
					confirmedProcess ? processRules.minimumViaAnnularRingMm : undefined);
				report.checks.viaDrills = holes;
				for (const item of holes.findings) finding(item.check, item);
				if (!holes.minimumGapMm || holes.unsupported.length) pending('via-drills', '过孔孔距规则或非常规过孔几何未齐');
			}
			catch (error) { pending('via-drills', error.message); }
		}
		pending('drill-and-edge', '补查各层孔到铜、插件孔/机械孔间距、铜到板边/槽/V割及实际成品孔公差');
	}

	if (stage === 'routing') {
		if (config.routingRemnants) {
			const result = await check('pcb.reviewRoutingRemnants', config.routingRemnants);
			if (result) report.checks.routingRemnants = result;
			pending('routing-remnants', '余线和少接触过孔仅是候选，核对载流、缝合及散热用途');
		}
		if (config.routing) {
			const result = await check('pcb.reviewLocalRouting', config.routing);
			if (result) {
				report.checks.routing = result;
				pending('routing', '核对局部接触、间距及转角证据，再与全板连接和既有结果对照');
			}
		}
		else pending('routing', '缺本批网络或区域');
	}
	if (stage === 'repour') {
		const pours = await check('pcb.listPours', { withFill: true });
		if (Array.isArray(pours)) {
			report.checks.pours = pours.map(({ primitiveId, net, layer, fillStatus, fillReadError }) => ({ primitiveId, net, layer, fillStatus, fillReadError }));
			for (const pour of report.checks.pours) {
				if (pour.fillStatus !== 'filled') pending('pour-fill', pour);
			}
		}
		report.checks.copperSections = [];
		for (const { primitiveId, sections } of config.copper ?? []) {
			if (!text(primitiveId) || !sections?.length || sections.some(section => !positive(section.minimumMm)) || new Set(sections.map(s => s.id)).size !== sections.length)
				throw new Error('实铜截面需要覆铜 ID、唯一截面 ID、端点及最小宽度');
			const result = await check('pcb.reviewCopperShape', { primitiveId, crossSections: sections.map(({ id, start, end }) => ({ id, start, end })) });
			if (!result) continue;
			report.checks.copperSections.push({ primitiveId, result });
			for (const { id, minimumMm } of sections) {
				const section = result.crossSections?.find(section => section.id === id);
				const spans = section?.copperSpansMil;
				if (!Array.isArray(spans) || spans.some(value => !positive(value))) pending('copper-section', { primitiveId, id });
				else if (below(Math.max(0, ...spans) * mmPerMil, minimumMm)) finding('copper-section', { primitiveId, id, minimumMm, spans });
				else if (spans.length !== 1) pending('copper-section', { primitiveId, id, reason: '截面包含多个铜段，须核对哪一段属于目标铜路' });
			}
		}
		pending('copper-continuity', '补查关键主干实铜连接、重铺新增断接、孤岛与未指定截面的铜颈');
	}

	if (stage === 'placement' || stage === 'manufacturing' || config.manufacturing?.gerber) {
		const files = config.manufacturing;
		let archive;
		if (stage === 'placement' && files?.exportTemporary === true) {
			const result = await check('pcb.exportGerber', { fileName: 'placement-dfm-temporary' });
			archive = result?.base64;
			if (archive && files.saveTemporaryAs) await writeFile(resolve(root, files.saveTemporaryAs), Buffer.from(archive, 'base64'), { flag: 'wx' });
		}
		else if (files?.gerber && files.revision === report.revision) {
			const value = await readZip(files.gerber);
			if (files.gerberSha256 !== undefined && (!sha256(files.gerberSha256) || digest(Buffer.from(value, 'base64')) !== files.gerberSha256.toLowerCase()))
				finding('gerber-fingerprint', { expected: files.gerberSha256, actual: digest(Buffer.from(value, 'base64')) });
			else archive = value;
		}
		if (!archive) pending('gerber', '缺来自当前修订的 Gerber ZIP');
		else {
			const minimum = confirmedProcess ? processRules.minimumMaskBridgeMm : undefined;
			if (!minimum) pending('mask-bridge', '缺实际开窗桥宽的确认阈值');
			const assembly = files.assembly ? { ...files.assembly,
				bomBase64: await readZip(files.assembly.bom), placementBase64: await readZip(files.assembly.placement),
				...(files.assembly.assignment ? { assignmentBase64: await readZip(files.assembly.assignment) } : {}) } : undefined;
			if (assembly) for (const key of ['bom', 'placement', 'assignment']) delete assembly[key];
			const stencilBase64 = files.stencil ? await readZip(files.stencil) : undefined;
			const artifacts = { gerber: archive, bom: assembly?.bomBase64, placement: assembly?.placementBase64,
				assignment: assembly?.assignmentBase64, stencil: stencilBase64 };
			report.checks.artifactFingerprints = {};
			const unbound = new Set();
			for (const [key, value] of Object.entries(artifacts)) {
				if (!value) continue;
				const actual = digest(Buffer.from(value, 'base64'));
				const expected = key === 'gerber' ? files.gerberSha256 : files.fingerprints?.[key];
				report.checks.artifactFingerprints[key] = actual;
				if (expected !== undefined && (!sha256(expected) || expected.toLowerCase() !== actual)) {
					unbound.add(key);
					finding('artifact-fingerprint', { key, expected, actual });
				}
				else if (stage === 'manufacturing' && !expected) pending('artifact-fingerprint', { key, reason: '未提供该修订的对照指纹' });
			}
			const result = await check('dfm.inspectManufacturingFiles', { gerberBase64: archive, object: files.object ?? 'single-board',
				...(minimum ? { minimumMaskBridgeMm: minimum } : {}),
				...(confirmedProcess && processRules.minimumSilkDrillGapMm ? { minimumSilkDrillGapMm: processRules.minimumSilkDrillGapMm } : {}),
				...(assembly && !['bom', 'placement', 'assignment'].some(key => unbound.has(key)) ? { assembly } : {}),
				...(stencilBase64 && !unbound.has('stencil') ? { stencilBase64 } : {}), ...(files.drillTargets ? { drillTargets: files.drillTargets } : {}) });
			if (result) {
				report.checks.manufacturing = { archiveSha256: digest(Buffer.from(archive, 'base64')), result };
				for (const layer of result.mask?.layers ?? []) {
					for (const pair of layer.findings ?? []) {
						if (minimum && below(pair.upperBoundMil * mmPerMil, minimum)) finding('mask-bridge', { side: layer.side, pair, minimum });
						else pending('mask-bridge', { side: layer.side, pair });
					}
				}
				if (!result.mask?.complete || result.fileIssues?.length) pending('gerber', '制造文件解析或阻焊覆盖有缺项');
				if (stage === 'manufacturing') {
					if (!result.drill?.complete) pending('drill', '钻孔文件覆盖不全');
					if (result.coverage?.machinePlacement !== 'reconciled') pending('assembly-files', '机贴 BOM/CPL 的封装匹配有缺项');
					if (result.coverage?.drillToManufacturingStencil !== 'measured') pending('stencil', '缺随单钢网或钻孔与钢网覆盖不全');
					if (!result.silkDrill?.complete) pending('silkscreen-drill', '缺双面丝印到圆钻孔的完整结果');
					for (const layer of result.silkDrill?.layers ?? []) {
						for (const row of layer.findings ?? []) {
							const detail = { side: layer.side, ...row, minimumGapMm: result.silkDrill.minimumGapMm };
							if (row.status === 'confirmed') finding('silkscreen-drill', detail);
							else pending('silkscreen-drill', detail);
						}
					}
				}
			}
			pending('mask-opening-merges', '检查密脚开窗合并并归属到位号和焊盘，独立开窗间距结果不能覆盖已合并开窗');
			if (stage === 'manufacturing') {
				report.checks.package = await check('pcb.inspectManufacturingPackage', { base64: archive });
				report.checks.silkscreen = await check('pcb.checkSilkscreen', config.silkscreen ?? {});
				pending('silkscreen', '核对实际丝印到开窗、PTH、NPTH 和板边，未覆盖类别须另查');
				pending('manufacturing-review', '核对拼板、机贴名单、孔与实际钢网开口以及板厂工艺条件');
			}
		}
	}
	return finish();
}

async function main(file) {
	if (!file) throw new Error('用法：node check-pcb-stage.mjs stage.json');
	const config = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
	const base = new URL(config.proxyUrl);
	if (base.protocol !== 'http:' || base.hostname !== '127.0.0.1' || base.pathname !== '/' || base.username || base.password)
		throw new Error('proxyUrl 必须是已经核实的本机 HTTP 代理地址');
	const health = await (await fetch(new URL('/health', base), { signal: AbortSignal.timeout(5000) })).json();
	if (health.service !== 'ai-command-proxy' || health.lifecycleProtocol !== 1) throw new Error('目标端口不是兼容的本机指令代理');
	const send = async (cmd, params) => {
		const response = await fetch(new URL('/command', base), { method: 'POST', headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ instanceId: config.instanceId, cmd, params }), signal: AbortSignal.timeout(125000) });
		const result = await response.json();
		if (!response.ok || result.ok !== true) throw new Error(result.error?.message ?? result.message ?? JSON.stringify(result.error) ?? `HTTP ${response.status}`);
		return result.data;
	};
	const report = await checkPcbStage(config, dirname(resolve(file)), send);
	console.log(JSON.stringify(report, null, 2));
	process.exitCode = { pass: 0, fail: 1, incomplete: 2 }[report.status];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	try { await main(process.argv[2]); }
	catch (error) {
		console.error(error.message);
		process.exitCode = 3;
	}
}
