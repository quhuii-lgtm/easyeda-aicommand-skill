# PCB 4 · Autoroute and Import Results

Use `__help` in the target window for parameters, defaults, results, and examples.

## Start from the AI Command Engine menu

Verify the board, schematic nets, placement, rules, and routing scope before starting. The menu defaults to EDA-native routing. FreeRouting and KiRouting remain available. Keep status, stop, result, and import actions bound to the original engine, project, board, and tab.

## Autorouting

Select ordinary signal nets explicitly and preserve accepted tracks and copper. Route crystal signals and local branches separately. Start only when they can be excluded. FreeRouting's menu and `pcb.autoRouteStart` lack an exclusion option; choose a path that can constrain the nets when needed. Confirm the expanded target nets for the selected KiRouting mode.

If the start reply is lost, recover the same job and inspect the original board. Retry only after confirming the first request was never submitted. Confirm a terminal state after stopping. Investigate running or uncertain tasks before starting another.

## EDA-native autorouting

Verify selected nets and rules, then run the available preview. Replace existing tracks and vias only when authorized.

### EDA-native background jobs

Keep the returned job identity and binding. Check status, logs, and terminal state in the original session. EDA writes the results to the target board. Verify actual routes, connectivity, rules, and DRC, then save or reopen as required.

## KiRouting menu workflow

Check the runtime in the menu on first use and choose AI-assisted installation or manual setup if needed. Check available modes after installation. Verify inputs, existing copper, and rule conversion before starting. Investigate gaps in obstacle or rule coverage.

Retrieve the original result, preview it, then confirm import. Verify unrouted nets, layers, actual widths, and vias. Dense fanout and complex boards can finish partially. Check remaining connections. Use target-window help for supported fanout packages and via types. Verify differential and length requirements against actual geometry and approved tolerances. Check preserved copper and DRC, then save and reopen.

## DSN/SES autorouting

Use the [official releases](https://github.com/freerouting/freerouting/releases) and [service setup](https://github.com/freerouting/freerouting/blob/master/docs/self-hosting.md) for first-time FreeRouting setup. Verify the local service before starting.

1. Export DSN and verify rule sources and conversion. Keep the submitted DSN, its arc protection record, and the service job ID. Investigate unknown rules.
2. Poll the same job. Retrieve the original SES and verify identity, unrouted nets, and violations. Keep missing statistics open.
3. Verify board identity, source inputs, and drill size before importing. Preserve the original SES. Any arc protection record must match the submitted export. Investigate uncertain origins or matches. Keep original files when short segments or rule checks prevent import.
4. After import, verify actual additions, nets, layers, protected objects, and connectivity. Check DRC and save or reopen as applicable.

## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `pcb.nativeAutoRoute`, `pcb.nativeAutoRouteStart`, `pcb.nativeAutoRouteStatus`, `pcb.nativeAutoRouteLog`, `pcb.nativeAutoRouteStop` | Use EDA-native autorouting | Verify selected nets, final task state, and actual connectivity and DRC. |
| `pcb.exportDsn`, `pcb.autoRouteStart`, `pcb.autoRouteStatus`, `pcb.autoRouteGetResult`, `pcb.autoRouteStop`, `pcb.importAutoRouteSes` | Submit, retrieve, and import FreeRouting work | Verify the job, original DSN/SES, rules, protected traces, and import result. |
| `pcb.kiRoutingInfo`, `pcb.kiRoutingInstall`, `pcb.exportKiRouting`, `pcb.kiRoutingList`, `pcb.kiRoutingStart`, `pcb.kiRoutingStatus`, `pcb.kiRoutingStop`, `pcb.kiRoutingGetResult`, `pcb.importKiRoutingResult` | Route or recover a KiRouting job | Verify the same job and board, preflight, unrouted nets, and written result. |
