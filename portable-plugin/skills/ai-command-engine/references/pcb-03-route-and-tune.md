# PCB 3 · Route and Tune

Use `__help` in the target window for parameters, defaults, results, and examples.

## Plan Routing Paths

### Routing order

1. Start with critical loops and constrained pin exits. Use actual pads to select exit directions and provide or reserve the required power, ground and return paths.
2. Plan related nets together. Arrange nearby passives and local branches before distant and remaining signal routes. Keep distant routes out of local corridors. Change layers or reroute locally when needed.
3. After the signal stage, complete remaining power and ground work in the order set by the project. Connect local groups before verifying their tie-in to an identified main path. Handle or reserve critical supply, decoupling and return connections with their own circuits.

### Shared corridors
- Before routing, trial-route or inspect real geometry for constrained exits and shared corridors. Use actual pads, layers, widths, clearances, vias, and obstacles on all layers.
- No component overlap does not prove the board is routable. A trial covers only the checked scope; record predicted paths separately from completed routes.
- Shared corridors must fit all related traces at once; do not count the same space repeatedly as each individual trace passes.
- Plan exits from both ends, main corridors, branches, layer changes, and returns. Reserve exits for unrouted pins, power, and ground too.
- Do not change IC pin assignment or connector pin order solely to make routing look orderly.
- For a simple straight corridor, estimate width from trace widths, clearances, and side margins. Calculate additional space separately for bends, branches, vias, and returns.
- Do not require horizontal routing on the top layer or vertical routing on the bottom layer.

## Crystal oscillator routing

- Route and check each crystal oscillator circuit as a dedicated local task before general routing. Keep the two signal paths short and direct, on the component layer, with no signal vias or added test branches. Avoid serpentine compensation.
- Connect the load capacitor returns and any grounded crystal pads to the local reference ground. Where the design calls for a ground guard, leave an opening toward the MCU, connect the guard with ground vias, and verify the real copper return. Apply the project's guidance for the area below the crystal.
- Read back both signal paths, branches and return connections. Check actual lengths, clearances and adjacent-layer routing. Recheck the protected circuit after surrounding routing or repour.

## Power, Signals, and Sensing

- Trace each current path from supply to load and back. Check components, connectors, pads, narrow copper, via groups, and planes.
- Check current, voltage drop, loss, and temperature rise under actual operating conditions. Identify loops with rapidly changing current by switching state.
- Follow IC requirements for switch nodes, gates, and bootstrap loops. A large copper area does not replace path analysis.
- Evaluate communication traces against transceiver, edge rate, load, protocol, and cable. Determine differential impedance and timing from the actual interface and stackup.
- Measure paths from source to each receiver. Total net copper length does not replace endpoint path or timing-skew checks.
- Check every required pin on multi-pin same-net connectors. Check bidirectional buses for their actual driver states and choose branch topology for the interface and load.
- Do not add serpentine length to ordinary control or PWM traces when there is no length-matching requirement.
- Route sense positive and negative from the actual sense locations. Do not include a power-drop segment that must not be shared in a sense path.

## Record High-Current Paths by Segment

- Record each connector, trace or plane, component pad, via group, and return path in connection order.
- For every segment, state continuous current, peak current, and the duration of each.
- Record the narrowest location, actual dimensions, and copper thickness for each segment.
- For via groups, record drill diameter, via count, plated barrel thickness, and connection method. Distinguish drill diameter from finished-hole diameter.
- Mark missing parameters pending; do not fill them with tool defaults.
- Record the basis and pending checks for ampacity, voltage drop, and temperature rise per segment.
- Outer-layer copper thickness does not specify via barrel plating. Via count alone does not prove via-group current capacity or temperature rise.
- A large copper pour or zero DRC errors alone does not prove current capacity. Part-specific thermal-via guidance is maintained in `component-pcb-profiles`.

## Rerouting and Comparison

- Define each batch's goal, allowed movements and routing edits, and connections to preserve. Back up before changing existing tracks and keep edits within the necessary scope.
- Address an isolated pin-exit problem locally. Where authorized, adjust component position or orientation. Compare routing, vias, clearance, supply, returns and neighboring effects for the whole group.
- Preserve approved decoupling, crystal circuits, direct connections, power paths, reference planes and accepted routing. Before a necessary change, explain its reason and impact and follow existing authorization.
- If routing repeatedly detours around the same obstacle, inspect the placement cause first.
- After deletion or shove routing, inspect segments, clipping, neighboring traces, and endpoints outside the edited area.
- Compare alternatives with identical endpoints, operating conditions and scope. Prefer short direct paths with fewer unnecessary reversals and transitions when electrical, clearance and manufacturing requirements are met. Use [Before-and-After Comparison](pcb-06-verify-and-save.md#before-and-after-comparison) to check actual joints and changes across nets.
- Failing to find a better route does not prove a layer change is necessary. Shorter routing or fewer vias do not offset electrical, mechanical, or manufacturing problems.

## Routing and vias

Use `pcb.repairViaEndpoint` to preview moving one through via with the endpoints of one or two same-net straight tracks. Select at most one track per copper layer, with an endpoint at the old via location. Confirm the PCB, tracks, and new location, then apply the preview revision. The updated command checks contact with solid rectangular pads using their rotation and corner geometry. The command backs up the PCB and reads back each step. Inspect actual primitives after a partial result. Check pads, clearance to other nets, and actual copper connections, then run DRC, save, and reopen.

Use `pcb.routeTrack` for a verified path on an existing net and enabled layer. Read back endpoints, width, and connections.

Check layer names and numbers in current help and read back the actual layer status.

For `pcb.placeVia`, specify net, coordinates, copper diameter, and drill; drill must be smaller than copper diameter. A via is not an NPTH mounting hole. Use `pcb.placePad` or `pcb.placeHole` for standalone pads and mounting holes; specify hole type, copper, and solder mask according to current help.

A creation receipt or ID alone does not prove success. Read back net, layer, endpoints, width, drill, and preservation of original objects. `connectivityVerified:false` means connectivity was not confirmed. Acceptance of a ratsnest calculation request is not a substitute for target DRC.

Before and after local routing, use `pcb.listRatlines` to inspect remaining connection hints. It returns one page only; when `hasMore` is true, continue with the returned cursor. Ratlines do not prove electrical connectivity or a DRC result. Check routed objects and applicable connectivity separately.

If segmented routing returns `partial`, inspect written segments before proceeding; do not replay the full path. Do not delete routes, rebuild, or save/reopen merely to clear a connectivity report; those operations need a clear purpose and authorization.

## Fanout, differential pairs, and length tuning

Use `pcb.getFanoutPlan`, inspect target, dimensions, obstacles, and `executable`, then pass the complete plan to `pcb.fanout`. If a plan is stale, generate a new one; do not modify its proof fields.

Use `pcb.routeDiffPair` for a specified differential path, `pcb.tuneLength` for tuning, and `pcb.routePadBranches` for repeated-pad branches. These commands do not perform arbitrary whole-board avoidance or impedance design. See [PCB special topics](pcb-03-route-and-tune.md) for supported inputs and results.

## Plan-based geometry

Use a read-only plan, execute that exact plan, then read back for fanout, local copper, pad expansion, and net-label silkscreen. Read actual primitive IDs from the active PCB; designators, pad numbers, and net names are not primitive IDs. Check plan `executable`, targets, nets, layers, geometry, `coverage`, and `warnings`. Do not write an unexecutable plan; assess whether missing coverage affects the target before proceeding.

Pass the original plan using the execute command's help. Verify written nets, layers, and geometry. After a partial result, inspect existing work before proceeding.

For fanout plans, `coverage.geometryReview.readCounts` reports SDK getter read counts, not complete source coverage. Review `coverage.geometryReview.warnings`, `coverage.geometryReview.unknown`, and `coverage.geometryReview.status` for local completeness; plan coverage does not replace DRC. PAD geometry in plans reflects SDK getter precision and does not establish source precision. After fanout, read back each created line and via by its individual ID.

Use [copper and silkscreen](pcb-05-copper-and-silkscreen.md) for local copper, pad expansion, and net labels.

### Fanout and local copper

Fanout targets may be selected by component, pad, or net, but IDs must come from the current PCB. Explicitly provide trace width, via copper diameter, drill, escape length, and spacing in mil; drill must be smaller than via copper diameter. Select top or bottom escape for multilayer or through-hole pads. Current fanout creates through vias, not blind or buried vias. It supports rectangles and explicitly closed straight `POLY` outlines, including concave outlines; curved, open, or otherwise unsupported outlines must remain unexecutable. If obstacles, pad shape, or rules cannot be parsed safely, the plan must be unexecutable. Completed fanout only covers planned pad escapes; it does not prove net connectivity, DRC, or manufacturability.

The plugin matches actual child fills to their source and accounts for the copper edge; a parent boundary alone is not copper. Read `coverage.geometryReview.pouredNormalization` after planning. Missing fill caches or unsupported geometry are unknown/incomplete, never empty obstacles. Check supported shapes, conversion, and field meanings in `__help`.

## Net rules, differential routing, and length tuning

Configure net classes and assignments in [board rules](pcb-01-read-board-and-rules.md). Verify effective rules before routing.

`pcb.routeDiffPair` routes a differential pair along a center path. Verify two distinct nets and an enabled signal layer. Check copper-edge spacing separately from centerline spacing. Use help for parameters.

The plugin cannot persist a non-empty differential maximum-spacing rule and rejects that request. Other differential rule fields remain separate and are not disabled by this limitation.

Preview a differential path first. Reversing it changes the spatial sides while keeping the input net names. Check reversals, self-contact, and copper-edge clearance. Read back each segment and verify endpoints, actual lengths, rules, and connectivity. Inspect partial writes before continuing.

Use `pcb.tuneLength` to lengthen an open chain within the target region. Select an unlocked chain on the same net, layer, and width. Measure the selected centerline path and confirm which segment and area may change.

Preview and confirm available space. For arc tuning, confirm the design's centerline radius, length tolerance, and spacing between nonadjacent segments.

If already within tolerance, response is `changed:false` and no write occurs. A target shorter than current length beyond tolerance errors. Non-zero segments must be at least 1 mil. If the old route has a branch, pad, or via mid-segment, confirm it remains connected after replacement or do not write. After success, compare planned and source-readback lengths for the selected chain. On partial/unknown failure, stop; do not retry, rollback, or save automatically. Geometric success does not prove board-wide spacing, connectivity, impedance, or manufacturability.

## Repeated-pad branches

`pcb.routePadBranches` routes branches to repeated pads on two distinct nets. Verify actual pads and trunk endpoints. Check copper-edge clearance and avoid contact between different nets. Use help for parameters.

Locate starts using actual pads and check supported pad shapes in help. If a plated-through connection starts within the hole, verify contact to the annular ring. Check eccentric, holed, or complex shapes separately.

Branches may join at one point or share the route after joining. When connecting to existing tracks or arcs, verify the actual endpoint, net, and layer. Keep an arc with missing or inconsistent evidence open. After host splits or merges, verify final geometry. Inspect partial results before continuing.

`pcb.connectComponentPadDirect` is a retained but disabled compatibility entry. On EDA 4.1.78, it rejects before accessing the project or SDK with `disabled:true`, `retryable:false`, and `writeAttempted:false`. Read-only per-pad inspection remains available through `pcb.getComponentPads`; configuration readback does not prove the host used that connection rule.

Official references: [90-degree arc equal-length style](https://prodocs.easyeda.com/en/pcb/route-differential-pair-equal-length-tuning/index.html), [ARC API](https://prodocs.easyeda.com/en/api/reference/pro-api.pcb_primitivearc.create.html), and [PCB ARC format](https://github.com/easyeda/easyeda-format-skill/blob/main/primitives/PCB/arc.md). Documentation does not replace testing in the active host.


## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `pcb.placeHole`, `pcb.placePad`, `pcb.placeVia` | Place a standalone hole, pad, or via | Verify type, dimensions, layers, and connections. Check test-pad output. |
| `pcb.routeTrack`, `pcb.listLines`, `pcb.modifyLine`, `pcb.listVias`, `pcb.modifyVia`, `pcb.repairViaEndpoint` | Route or make a local trace/via edit | Verify actual endpoints, dimensions, clearance, and connections. |
| `pcb.getFanoutPlan`, `pcb.fanout`, `pcb.routePadBranches` | Fan out constrained pads or route branches | Verify actual pad exits, obstacles on each affected layer, and trunk contact. |
| `pcb.routeDiffPair`, `pcb.tuneLength`, `pcb.inspectCurveReadback` | Route a differential pair or tune length | Verify actual endpoint paths, spacing, rules, and lengths. |
| `pcb.getEqualLengthCheck` | Supplement DRC for equal-length net groups | Check the effective tolerance and routed total for each net. Totals include branches and arcs. Via barrels are excluded. Check endpoint lengths and delay separately when required. |
| `pcb.getNetLength`, `pcb.getNetPrimitives`, `pcb.highlightNet`, `pcb.setNetLock`, `pcb.listRatlines` | Inspect paths and remaining connections or protect accepted nets | Verify net identity, complete pagination, and affected objects. |

Confirm the project, PCB and tab when modifying a track. If the host splits or merges tracks, inspect the added, removed and changed objects in the receipt and read back the current tracks. Verify candidate IDs before any follow-up operation.
