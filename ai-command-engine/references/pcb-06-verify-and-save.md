# PCB 6 · Verify and Save

Use `__help` in the target window for parameters, defaults, results, and examples.

<a id="pcb-stage-check"></a>
## PCB Stage Check

At each applicable checkpoint, run `node <skill folder>/scripts/check-pcb-stage.mjs <check-config.json>` and keep the JSON report. File paths are relative to the check configuration. Use `__help` for the target window's command parameters.

**Setup check.** After reopening the saved board, set `stage: "setup"`, `proxyUrl`, `instanceId`, `projectUuid`, `docUuid`, `rulesFile`, `stackupFile`, and `process.source`. Provide the approved native rule and stackup files. The script checks enabled copper layers and their roles, the physical stack, rule definitions, and bindings. Start drawing only with a `pass` for the current board and revision.

Put project-specific rule definitions in `rulesFile` and keep one general default each for Safe Spacing and Track. Use `process.expectedRulesFile` with `{name, scope:{configuration,netRules}}` for approved net assignments. For region or other source-level assignments, also supply the approved saved source from the same PCB as `process.expectedRuleBindingsSource`. Verify which nets, layers, and regions the rules cover before recording the approved reference. Investigate unknown assignments or missing references. Matching source records show that those assignments agree with the reference. Check region geometry and effective scope against the project requirements.

| `stage` | When to run and what to provide |
| --- | --- |
| `placement` | After placing or moving parts in each functional area and before routing that area. Set `placementFile` to the placement checker input with the current board digest. Keep all board components in `components` for collision checks. Use only the current area’s reference designators in `moves`, with their readback positions and rotations, to limit the check to that area. Check body, board, and slot clearances, nearby parts, and assembly space. For fine-pitch parts, set `manufacturing.exportTemporary: true` or supply matching Gerber to check mask webs and merged openings. |
| `routing` | After each routing, trace edit, or drilling batch and after finishing each functional area. Set `routing` to a region or nets accepted by `pcb.reviewLocalRouting`. Check trace width, copper clearance, drill size, annular rings, drill spacing, copper to board and cutout edges, and connections at the area boundary. When changes affect nearby vias, exposed pads, or fine-pitch pads, recheck mask and paste openings using current Gerber and drill files. Compare board-wide connectivity and DRC against the pre-edit results. |
| `repour` | After each actual refill. Optionally set `copper` to `[{primitiveId,sections:[{id,start,end,minimumMm}]}]`. Section endpoints use mil and the width limit uses mm. Check key power and ground ties and added disconnections. |
| `manufacturing` | After generating the final Gerber, drill, BOM, and placement files and before release. Set `manufacturing.gerber`, `revision`, and `object`. If available, supply `stencil` and `assembly` with `bom`, `placement`, `assignment`, and actual part dimensions. |

Common configuration fields are `proxyUrl`, `instanceId`, `projectUuid`, `docUuid`, and `stage`. Record the process authority in `process.source`. Supply order material, thickness, and copper weights as `process.pcbDfm` using the current `pcb.runDfm` help. Set `process.minimumViaHoleGapMm` and `process.minimumMaskBridgeMm` to the confirmed hole-edge gap and mask-opening web for this order. To retain a temporary export, set `manufacturing.saveTemporaryAs` to a new file path.

- Use `expectedRevision` to reject an old board capture. For stackup and rule-scope checks, provide `process.profile` with the inputs of `pcb.checkManufacturingProfile` and `process.expectedRulesFile` with the previously verified `{name, scope:{configuration,netRules}}` readback. A profile name alone does not verify bindings. Set `process.minimumViaAnnularRingMm` to the selected ordinary-via design target when applicable.
- For a rule change on an existing board, provide `process.beforeRuleChangeSource` to compare raw pour bindings. An unset binding and an explicit default differ. Use the original and current Gerber to check the manufacturing layers separately.
- In the placement input, set `requireAssemblyEnvelopes: true` for this check. Provide explicit `board.assemblyKeepouts` polygons with `name` and `side` (`top`, `bottom` or `both`). A component's `envelopes.leads` and `envelopes.access` use the same maximum dimensions, part number, source and offsets as its body. Supply offsets in the component's board-facing local axes after any required back-side mirroring. Record an explicit sourced `applicable:false` when appropriate. An empty keepout list means verified absent.
- For final files, use `saveReadbackFile` and register `manufacturing.gerberSha256` and the supplied `manufacturing.fingerprints` (`bom`, `placement`, `assignment`, `stencil`) against the same saved revision. Use `manufacturing.drillTargets` with the fields in `dfm.inspectManufacturingFiles` help. Keep the same revision when comparing DRC, manufacturing results, and live silkscreen checks. Unknown rule execution, missing rows and unreadable manufacturing geometry remain open.
- When installed help lists `minimumSilkDrillGapMm` for `dfm.inspectManufacturingFiles`, set `process.minimumSilkDrillGapMm` for the actual top/bottom Gerber clearance to round plated and non-plated drill holes. Report geometry bounds and leave slots and source assignment open when unsupported.

Identify each functional area by name, board region, and relevant references or nets. Include its boundary and nearby objects that can affect it. For checks that run on the whole board, locate the relevant findings in the area and record the coverage. Several areas can share one board readback. Keep separate placement and routing results for each area with their PCB revisions.

Use the extension to read back the area and its boundary, then run the stage script. Reuse extension results already included in the report. Record the stage, PCB revision, location, evidence, and final decision for each area.

- **Pass.** Every applicable required check has supporting evidence. For gaps in the script's coverage, use the actual Gerber, drill output, visual inspection, or readback from the same revision. Record the method and result. Explain why any check does not apply.
- **Rework.** Evidence confirms a violation of the approved requirements. Fix it within the approved scope and rerun affected checks on the new revision.
- **Pending.** Evidence is missing or conflicts, or a process choice is unresolved. Investigate first. Ask the requester to decide exceptions or approve changes outside the agreed scope. Resolve items that affect further routing or delivery before accepting the area.

Supplement gaps for assembly interference, merged openings, special holes, hole-to-copper spacing across layers, minimum copper necks, islands, and actual connectivity. Check current, temperature rise, impedance, and return paths against project requirements.

## Before-and-After Comparison

1. Before each batch affecting nets, traces, vias or copper, retain board-wide ratlines, connection and DRC details, and relevant objects and rules. Complete paginated reads and record revision and coverage.
2. Reread under the same rules and scope. Compare target connectivity, added or changed findings across all nets, power and reference copper, non-target parts and routing, and rules. Match by net, layer, location and geometry. A lower DRC count can still contain a new disconnection.
3. Check obstacles on every actual via layer. Check drill-to-pad spacing, including same-net objects where applicable. Where 45° routing is required, also check reversals and acute joints. Local checks establish only their stated coverage.
4. Use [Write Reconciliation](write-reconciliation-and-recovery.md) to separate IDs from actual copper. Follow [Power and Ground Tie-In](pcb-power-ground-connectivity.md) for affected power, ground and reference copper. Apply the save/reopen scope below.
5. Generate reports from matching readback. Separate component displacement, trace-length change, net via change, planned paths, actual segments and ID changes. Record inspected layers, save/reopen state and outstanding checks. Keep current results separate from historical batches.

<a id="pcb-completion-checks"></a>
## Completion Checks

First state PCB, sheet/board number, objects in scope, and acceptance stage. A local task checks only its target and affected interfaces. Use confirmed schematic connectivity, mechanical conditions, critical-net requirements, and manufacturing process.

Use `pcb.zoomToBoardOutline` to fit the board outline with the native PCB view command. It does not move primitives or fall back to zooming all. A successful response confirms SDK success and a consistent target before and after the command; `visualVerified:false` means the visible view still needs visual inspection.

### Acceptance Items, Methods, and Pass Conditions

| Item | How to check | Pass condition |
| --- | --- | --- |
| Design correspondence and nets | Read back with `listComponents`, `getComponentPads`, `listNets`, and applicable netlist/net primitives; compare components, footprints, pin order, and all required pads. Check every repeated channel. | No missing parts, wrong footprints/polarity, or unintended net changes. Unnetted pads are classified by purpose; do not force-ground them to clear warnings. |
| Outline, holes/slots, and mechanics | Compare mechanical drawings with outline, holes/slots, component locations/body outlines; inspect top/bottom and applicable 3D/assembly data for height, insertion, mounting, and probe access. | Dimensions, location, and orientation meet confirmed conditions with no body or assembly interference. Pad non-overlap alone is insufficient; report missing required evidence. |
| Stackup and rules | Read available layers, rules, and physical stackup; compare signal/reference layers, copper/dielectric thickness, and net/layer/region rules. Where unsupported, inspect applicable sources or EDA UI. | Design conditions and affected objects are clear. Layer count/name does not prove physical stackup; unknown values are not replaced with defaults. |
| Placement and routability | Use actual pads, `checkPlacement`, and current local geometry for functional groups, critical support parts, and exits. Check constrained corridors for the whole trace group, widths, clearances, vias, and all-layer obstacles. | Required local circuits and return paths are reasonably placed with feasible space for affected trace groups. Recheck collision candidates; skipped objects or pad-box approximations are not a complete pass. |
| Traces, vias, and connectivity | Use `pcb.reviewLocalRouting` with `listLines`, `listVias`, `getNetInfo`, `getNetPrimitives`, and applicable DRC to check local trace/arc contacts and known same-layer clearances to supported pad shapes and vias. Inspect its coverage and read status. For fanout, `coverage.geometryReview.readCounts` are SDK getter read counts; assess `coverage.geometryReview.warnings`, `coverage.geometryReview.unknown`, and `coverage.geometryReview.status` for local completeness. | The report covers only readable supported shapes. Distances to objects with unassigned nets are reported separately and are not treated as confirmed inter-net clearance violations. Unknown pad shapes, via spans, cross-layer contacts, and copper pours remain unverified. Full electrical connectivity and copper-island proof are not implemented; this is a tool scope limit, not an EDA defect. It does not replace DRC. |
| Critical electrical paths | Check power paths, sensing, reference plane, returns, layer changes, differential pairs, and length against project/manufacturer requirements; use actual geometry and selected parameters. | Required ampacity/drop/temperature, impedance/timing, and return conditions meet their stated basis. Mark not-applicable items; supplement tool gaps; missing data cannot pass. |
| Copper and silkscreen | Use `pcb.reviewCopperShape` for a selected pour's supported outline, open copper strokes, and requested cross-sections. Use `listPours`, `getPourFillReadback`, `checkSilkscreen`, and current top/bottom views for fill, connection, text, polarity, edge, and pin order. | Reported widths apply only to the requested sections and stated coverage, not the narrowest point over the whole pour. Sharp-corner candidates cover only straight-connected corners on the outer contour. This check does not prove electrical connectivity or islands; those checks are not implemented, rather than known EDA defects. Boundary-only, `no-fill`, source candidates, or `complete:false` do not prove completion. |
| DRC and manufacturing | Run `runDrcDetailed` with complete coverage on the final whole-board revision. For manufacturing delivery, use applicable `runDfm`, `runSmtDfm`, and `checkManufacturingProfile`; check manufacturing files and order conditions. | No unresolved errors; remaining warnings are handled per confirmed project decisions. Unsupported, skipped, approximate, and unknown items are checked separately or listed incomplete; do not mask issues by changing rules/default process. |
| Board view and persistence | Inspect updated top/bottom, critical regions, and applicable layers; verify object and current PCB state. Apply the save/reopen scope below and compare target and non-target content. | View and persisted state match checked scope. Old screenshots, local DRC, or command success alone do not prove whole-board acceptance. |

Report placement, routing, electrical, mechanical, and manufacturing separately. For local work, mark unperformed whole-board/production checks out of scope, not passed. If required evidence for manufacturing is missing, list it incomplete. Realtime/custom DRC is not a complete check; clearing a marker is not a repair.

### Screenshot-Assisted Inspection

After placement, local routing or copper work, inspect the affected scope in this order: find visual candidates, measure with commands, then confirm with applicable DRC and saved-data readback. Screenshots do not replace precise geometry or electrical checks.

1. Read the current project and PCB identity, then match the visible project/page and recognizable components or outline. Do not draw conclusions from a stale image, an unknown source or a mismatched window title and canvas. Capture again or ask for the corresponding user image; independent data checks can continue.
2. Inspect a board or scoped overview, then enlarge critical joints, layer changes, necks and suspected defects. Show top, bottom and relevant inner layers separately as needed. Confirm copper is displayed as actual fill rather than its boundary; read-only inspection does not authorize repouring or changing rules.
3. Record a locatable position, reference or net, layer and image source. When follow-up comparison is needed, keep images in the project's existing evidence location and associate them with the board revision. Avoid unlocatable crops.
4. Verify candidates as below. Mark missing evidence unresolved; visual contact, no visible airwires or matching colors are not proof of connectivity.

| Visual candidate | Follow-up verification |
| --- | --- |
| Broken/missing trace or trace-to-pad contact | Read pad nets and trace endpoints; combine `pcb.reviewLocalRouting`, net readback and applicable DRC. Visible contact does not prove same-net or cross-layer connectivity. |
| Suspected unused routing | Use `pcb.reviewRoutingRemnants` to scan the board or named nets for unused branches, same-net overlaps and vias with limited observed contact. Check the recorded layers, actual copper, pad coverage and protection hints. Review potential stitching, thermal and current-sharing duties before approving any removal. After an approved cleanup, recheck affected connectivity and clearance, run applicable DRC and compare the saved, reopened board. |
| Routing detours | Use `pcb.reviewRoutingDetours` to check actual path length, turns, vias and backtracking. Review same-layer shortcuts against the reported obstacles and rules. A geometry preview still needs verification. The check leaves routing untouched. |
| Separate copper fragment or suspected island | Check actual fill, net, vias and connections on relevant layers. A small fragment may connect through another layer; missing connection evidence cannot establish an island. |
| Narrow copper neck | Use `pcb.reviewCopperShape` with a section approximately perpendicular to the local copper path and extending beyond both edges. Read width and coverage using current help. Do not infer precise dimensions from pixels or a whole-zone minimum from one section. |
| Special pad or blind/buried-via contact | Compare pad shape, drill size, layer span and connections on each layer. A single-layer image cannot establish via span; list unsupported geometry explicitly. |
| Direct or thermal copper connection | Inspect both enlarged actual fill and the relevant zone properties, then read back affected objects and connection settings. Apply the current save-verification scope; a properties screenshot alone does not prove settings were applied. |

After a correction, recapture the affected region and recheck its relevant data. Separate visual observations, data-confirmed findings and unresolved items. Visual candidates are not automatically confirmed violations, and images cannot clear tool unknowns. Full electrical connectivity, island detection and whole-zone minimum-neck checks remain subject to actual capabilities, not enabled merely by this inspection procedure.

### Interpret DRC results

Use `pcb.getRevision` to confirm the board and rule revision. Rerun stale reports or reports with an unconfirmed target. Use `pcb.runDrcDetailed` to inspect individual findings by object, net, rule, and layer. Keep incomplete results and unknown rule coverage open.

Use mil coordinates directly when the report identifies them as data-origin coordinates. Confirm the actual view after coordinate zoom. Select by object ID when useful.

### Save and Reopen Scope

- New whole-board work or formal whole-board delivery: after writes and save confirmation, close and reopen the affected PCB. Verify identity, component attributes, pad nets, traces/vias, rules, actual pours, and current view against the pre-close state.
- Ordinary local changes (position, angle, silkscreen, attributes, added traces, or routine repour): compare the target, affected connections, and non-target content, then save. Do not require reopening the entire project each time.
- If this delivery deletes/replaces components or existing routes, changes nets or stackup, copies a PCB, or explicitly requires persistence verification: save, reopen the affected PCB, and check the relevant content; do not compare only primitive IDs/counts.
- If not reopened, report “saved; reopen not verified.” Report “save and reopen verified” only after readback. If write/save status is unknown, first investigate the original operation; do not force-close, replay, or mask uncertainty with another save.
- For `pcb.save` with reopen verification, report any host changes listed in the response, including display defaults or default stackup fields. Treat remaining source differences as a failed comparison and inspect the reopened board before retrying.

### Restore one PCB from a source backup

Before a multi-object change, use `pcb.sourceCheckpoint` to create and verify the checkpoint location. Check current help for retention.

Use `pcb.sourceRollback` only for an explicitly authorized PCB. Compare the restored source, confirm the save, close and reopen the PCB, then compare the full source again. Inspect the target if the outcome is uncertain. Verify restoration of complex copper fills separately. Project archive merge-import confirms import status only.

### Acceptance Result Format

State the PCB, board number/revision, scope, and stage (placement/routing/manufacturing). Report each applicable item as a row; specify functional group/scope and avoid pasting raw responses.

| Item and scope | Result | Check basis | Unresolved or incomplete items |
| --- | --- | --- | --- |
| Functional group/net/object and acceptance item | Pass / Fail / Incomplete / N/A | Current-object readback, path/rule comparison, inspected image, or DFM result. | Specific issue, missing check, and reason; write “None” when empty and explain N/A. |

State actual save/reopen status. Any applicable failure makes the overall result fail; a required incomplete item prevents an overall pass. Local pass does not imply whole-board, production, or physical-performance acceptance. After changing parameters or rules, recheck affected items and dependent checks only.

## Run DFM After DRC

For manufacturing delivery, confirm complete DRC on the final board. Run PCB DFM and applicable SMT DFM for the confirmed material, board thickness, copper weights, and assembly process. Resolve unclear process choices first. Review item results and coverage. Check required items that the tool skipped, approximated, or lacked data for. Rerun affected checks on the revised board after rework. Use the [stage checks](#pcb-stage-check) for local work.

## Order checks and manufacturing profile

1. Follow the [manufacturing file requirements](manufacturing-file-requirements.md) to check Gerber, drill, BOM, placement, and actual stencil files from the same saved revision. Use the approved machine-placement list and check side, origin, rotation, and footprints. Keep missing or conflicting footprints open.
2. Use `dfm.inspectManufacturingFiles` to check actual mask dams and merged openings, body and edge clearances, silkscreen, drill-to-paste overlap, and mouse-bite candidates. Review suspected gaps. Use manufacturing-file coordinates for specific holes. Check the actual stencil separately from design paste. Treat same-net spacing, layer estimates, and approximate geometry within their stated scope.
3. Keep the original manufacturer finding. Convert its coordinates to the target single-board origin, use `pcb.lookupDfmCoordinate` to find candidates, and verify them in manufacturing output. If the report marks coverage as partial, keep the candidates and use the original coordinates to verify unread objects.
4. Use `pcb.checkManufacturingProfile` to compare the supplier stackup, design rules, and order. Verify the actual order and distinguish nominal from finished thickness. For impedance, include the calculation record and map nets to copper layers. Keep missing evidence open. Upload only within existing authorization and confirm manufacturer parsing before submitting the order.

Record DRC, manufacturing geometry, and order consistency separately. A local DFM pass covers completed checks. If real-time DRC is unavailable, use available whole-board DRC and report its coverage.

[JLC impedance and stackup](https://jlcpcb.com/impedance) · [JLC impedance calculator](https://jlcpcb.com/pcb-impedance-calculator) · [Official rule selector format](https://github.com/easyeda/easyeda-format-skill/blob/main/primitives/PCB/rule_selector.md)

## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `pcb.zoomToBoardOutline`, `pcb.getRevision` | View the outline or confirm the revision | Verify the view, board, and revision. |
| `pcb.runDrcDetailed`, `pcb.runDrc`, `pcb.getNetInfo`, `pcb.reviewLocalRouting`, `pcb.reviewRoutingRemnants`, `pcb.reviewRoutingDetours` | Check geometry, connectivity, and DRC | Review coverage, confirmed failures, and unresolved candidates. |
| `pcb.save`, `pcb.sourceCheckpoint`, `pcb.sourceRollback` | Save, back up, or restore with approval | Verify the board and changes, then reopen within the required scope. |
| `pcb.runDfm`, `pcb.runSmtDfm`, `pcb.checkSameNetPadSpacing`, `pcb.checkManufacturingProfile`, `dfm.inspectManufacturingFiles`, `pcb.lookupDfmCoordinate` | Review manufacturing and assembly | Verify actual output, limits, rules, coverage, and unlocated findings. |
| `pcb.exportGerber`, `pcb.exportPickPlace`, `pcb.exportNetlist` | Export deliverables | Verify saved revision, file format, coordinates, and contents. |
