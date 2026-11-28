/** One native UI action per invocation. Run with an initialized Windows Computer Use session. */

function one(items, label) {
	if (items.length !== 1)
		throw new Error(`无法唯一核对 ${label}`);
	return items[0];
}

function childrenOf(rows, parent) {
	const start = rows.indexOf(parent) + 1;
	const end = rows.findIndex((row, index) => index >= start && row.indent <= parent.indent);
	return rows.slice(start, end < 0 ? undefined : end);
}

function indexPanel(state, target) {
	const rows = String(state?.accessibility?.tree ?? '').split(/\r?\n/).flatMap((line) => {
		const match = /^(\s*)(\d+)\s+(.*)$/.exec(line);
		return match ? [{ indent: match[1].length, index: Number(match[2]), text: match[3] }] : [];
	});
	const root = one(rows.filter(row => row.text.includes('ID: RootWebArea') && row.text.includes(`#id=${target.projectUuid}`)), '目标工程窗口');
	const tabId = `${target.docUuid}@${target.projectUuid}`;
	if (!root.text.includes(tabId))
		throw new Error('目标 PCB 页签不在此窗口');
	const containers = rows.filter(row => /ID: multi-attr$/.test(row.text));
	const panel = childrenOf(rows, one(containers.length ? containers : rows.filter(row => /ID: pcb-attr$/.test(row.text)), '当前焊盘属性面板'));
	const label = (list, name) => one(list.filter(row => row.text.endsWith(`(文本) ${name}`)), name);
	const next = (list, row) => list[list.indexOf(row) + 1];
	const field = (list, name) => {
		const row = next(list, label(list, name));
		const value = row && /(?:^| )Value: (.+)$/.exec(row.text);
		if (!row?.text.startsWith('text field ') || !value)
			throw new Error(`无法读取 ${name} 的输入框`);
		return { value: value[1], index: row.index, disabled: row.text.includes('(disabled)') };
	};
	const padHeader = label(panel, '焊盘');
	const layerStart = panel.indexOf(label(panel, '图层'));
	const numberStart = panel.indexOf(label(panel, '编号'));
	const isTop = panel.slice(layerStart + 1, numberStart).some(row => row.text.endsWith('(文本) 顶层'));
	if (!next(panel, label(panel, '选中数量'))?.text.endsWith('(文本) 1') || !isTop
		|| field(panel, '编号').value !== target.padNumber || field(panel, 'ID').value !== target.padId)
		throw new Error('界面选中的不是指定顶层单焊盘');
	const maskStart = label(panel, '阻焊/助焊扩展');
	const settings = panel.slice(panel.indexOf(maskStart) + 1, panel.indexOf(label(panel, '热焊')));
	const custom = one(settings.filter(row => row.text.startsWith('radio button ') && row.text.endsWith(' 自定义')), '自定义阻焊选项');
	return { custom, padHeader, mask: field(settings, '阻焊扩展'), paste: field(settings, '助焊扩展') };
}

function isZero(value) {
	return /^0(?:\.0+)?\s*(?:mm|mil)?$/.test(value);
}

/** command must send to the caller's explicitly chosen ACE instance and return its command response. */
export function bindPadMaskTarget(command, { projectUuid, docUuid, designator, padNumber }) {
	if (typeof command !== 'function' || [projectUuid, docUuid, designator, padNumber].some(value => typeof value !== 'string' || !value))
		throw new Error('需要已指定实例的指令连接、工程、PCB、位号和脚号');
	const bound = { __projectUuid: projectUuid, __docUuid: docUuid };
	async function call(cmd, params = {}) {
		const result = await command({ cmd, params: { ...params, ...bound } });
		if (result?.ok !== true)
			throw new Error(`${cmd} 未确认，暂停操作`);
		return result.data;
	}
	async function readTarget() {
		const revision = await call('pcb.getRevision');
		if (revision?.target?.parentProjectUuid !== projectUuid || revision.target.uuid !== docUuid)
			throw new Error('插件读到的工程或 PCB 与目标不符');
		const list = await call('pcb.listComponents');
		const component = one(Array.isArray(list) ? list.filter(item => item.designator === designator && item.primitiveId) : [], '器件位号');
		const pads = await call('pcb.getComponentPads', { primitiveId: component.primitiveId });
		const pin = one(Array.isArray(pads) ? pads.filter(item => item.padNumber === padNumber && item.padId && item.layer === 1) : [], '顶层焊盘脚号');
		return { projectUuid, docUuid, designator, padNumber, padId: pin.padId };
	}
	return {
		readTarget,
		async selectTarget() {
			const target = await readTarget();
			const selection = await call('pcb.select', { primitiveIds: [target.padId] });
			if (selection?.selected !== true)
				throw new Error('插件未确认选中指定焊盘');
			return target;
		},
	};
}

export function createPadMaskUiSession({ sky, window, target, readTarget, allowConvertingInheritedExpansions = false }) {
	if (!sky || !window || typeof readTarget !== 'function' || !target ||
		['projectUuid', 'docUuid', 'designator', 'padNumber', 'padId'].some(key => typeof target[key] !== 'string' || !target[key]))
		throw new Error('需要独立绑定工程、PCB、位号、脚号和焊盘 ID');
	let phase = 'initial';
	let oldPaste;
	let convertedInheritedExpansions = false;
	let offered;
	let capturedWindow = window;

	async function capture() {
		if (phase === 'uncertain')
			throw new Error('前一步的结果不确定，请先核对焊盘和面板现状');
		const identity = await readTarget();
		for (const key of ['projectUuid', 'docUuid', 'designator', 'padNumber', 'padId']) {
			if (identity?.[key] !== target[key])
				throw new Error(`目标 ${key} 与实时读回不符`);
		}
		const state = await sky.get_window_state({ window: capturedWindow, include_screenshot: false, include_text: true });
		if (state.window.id !== window.id || state.window.app !== window.app)
			throw new Error('EDA 窗口身份变化');
		capturedWindow = state.window;
		const ui = indexPanel(state, target);
		let next;
		if (phase === 'initial') {
			oldPaste = ui.paste.value;
			next = ui.mask.disabled
				? allowConvertingInheritedExpansions === true ? 'custom' : 'handoff'
				: isZero(ui.mask.value) ? 'done' : 'focus';
		}
		else if (phase === 'customized') {
			if (ui.mask.disabled)
				throw new Error('未进入自定义阻焊，暂停检查界面');
			next = isZero(ui.mask.value) ? 'done' : 'focus';
			oldPaste = ui.paste.value;
		}
		else {
			if (ui.paste.value !== oldPaste || ui.mask.disabled)
				throw new Error('助焊扩展或阻焊模式发生意外变化，暂不保存');
			next = phase === 'focused' ? 'zero' : phase === 'entered' ? 'commit'
				: identity.topSolderMask === undefined ? 'gerber' : identity.topSolderMask === 0 ? 'done' : 'verify';
			if (['commit', 'gerber', 'verify', 'done'].includes(next) && !isZero(ui.mask.value))
				throw new Error('界面尚未读回阻焊扩展 0，暂不保存');
		}
		if (next === 'done' && identity.topSolderMask !== undefined && identity.topSolderMask !== 0)
			throw new Error('宿主尚未读回顶层阻焊扩展 0，暂不保存');
		return { ui, next };
	}

	async function inspect() {
		const { ui, next } = await capture();
		offered = { next, mask: ui.mask.value, paste: ui.paste.value, disabled: ui.mask.disabled };
		return { phase, next, target, solderMask: ui.mask.value, pasteMask: ui.paste.value, convertedInheritedExpansions,
			...(next === 'handoff' && { reason: '通用切换为自定义会将其他扩展的继承值固定为当前值，需明确允许后才继续。' }) };
	}

	async function advance(expectedAction) {
		if (!['custom', 'focus', 'zero', 'commit'].includes(offered?.next) || offered.next !== expectedAction)
			throw new Error('请先观察当前面板，再执行该步');
		const observed = offered;
		offered = undefined;
		const { ui, next } = await capture();
		if (next !== expectedAction || ui.mask.value !== observed.mask || ui.paste.value !== observed.paste || ui.mask.disabled !== observed.disabled)
			throw new Error('待执行的界面步骤已变化，请重新观察');
		const byIndex = index => ({ window: capturedWindow, element_index: index });
		const actions = {
			custom: [() => sky.click(byIndex(ui.custom.index)), 'customized'],
			focus: [() => sky.click(byIndex(ui.mask.index)), 'focused'],
			zero: [() => sky.set_value({ ...byIndex(ui.mask.index), value: '0' }), 'entered'],
			commit: [() => sky.click(byIndex(ui.padHeader.index)), 'committed'],
		};
		const [act, reached] = actions[next];
		try {
			await act();
		}
		catch (cause) {
			phase = 'uncertain';
			throw new Error('界面动作结果不确定，暂停并保留现场', { cause });
		}
		phase = reached;
		if (next === 'custom')
			convertedInheritedExpansions = true;
		return inspect();
	}

	return { inspect, advance };
}
