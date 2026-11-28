# PCB 1 · Read the Board and Set Rules

Use `__help` in the target window for parameters, defaults, results, and examples.

<a id="pcb-rules-before-drawing"></a>
## Confirm rules before drawing

1. Confirm the target PCB, manufacturer process, board thickness, layer order, copper weights, and acceptance requirements from project records. Ask the requester about missing or conflicting requirements that affect settings. Save a named profile per layer order and copper weight combination, with one general default each for Safe Spacing and Track. Keep only the general rules for the selected process. Keep approved project-specific rules as non-default definitions and verify their assignments. For a different layer structure, start with matching EDA exports.
2. Apply the stackup in **Layer Manager → Physical Stack → Import**, then apply the rules in **Design → Design Rules → Import Configuration**. Apply project-specific net, layer, or region assignments when required. Retain the board's configuration files with the project.
3. Save, close, and reopen the target PCB. Verify its identity and project-specific assignments. Run the [setup check](pcb-06-verify-and-save.md#pcb-stage-check) to read back the copper layers, physical stack, rule values, and net references. Start placement, routing, and pours only after it passes. Verified approved settings on an existing board can be reused. Back up before a rules migration and check the scope of changes.

To generate a project copy, run node [generate-pcb-config.mjs](../scripts/generate-pcb-config.mjs) with a new output directory and an optional reviewed changes JSON. The JSON groups replacements under rules or stackup, each with a path array of existing keys and a value of the same type. A generated variant still needs the import and readback above.

<a id="jlc-four-layer-dfm"></a>
## JLCPCB four-layer manufacturing checks

Use these design targets for new FR-4 boards with a confirmed 2/1/1/2 oz order. Check the actual board thickness, finish, mask color, assembly, and separation method. Apply stricter safety, current, impedance, or component requirements where applicable.

| Board setup | Design target and check |
| --- | --- |
| Trace width, copper gap, and board edge | At least 0.20 mm trace width and different-net copper gap on all four layers. Keep copper at least 0.30 mm from routed edges and slots. Check V-scores against the selected process. Verify effective rules for layers, nets, and regions. |
| Vias and drill clearances | A standard via uses a 0.30 mm hole and 0.60 mm outer diameter. Use 0.30 mm hole-edge spacing between normal vias and 0.45 mm between through-hole component holes. Use 0.25 mm NPTH-to-copper and 0.20 mm via-hole-to-unrelated inner-layer copper targets. Check these in actual geometry where EDA cannot separate the cases. |
| Solder mask | Use zero expansion on both sides for ordinary pads. Keep test points, tented vias, and special openings controlled separately. Screen 2 oz pads for the 0.20 mm copper-spacing condition for individual dams, then measure actual opening-to-opening distances. |
| Silkscreen and placement | Use 0.15 mm stroke width, 1.00 mm text height, and aim for 0.20 mm to mask openings and holes. Aim for 0.30 mm between maximum component bodies and screen SMT bodies against a greater-than-0.50 mm routed-edge clearance. |

- **Apply the profile.** Import the [physical stack](../examples/jlc-4layer-2-1-1-2oz-stackup.json), then select “嘉立创四层外2内1 DFM” in Design Rules. On first use, import the [rule file](../examples/jlc-4layer-2-1-1-2oz-rules.json) into a blank board. Make the 2 oz rules the sole general defaults for Safe Spacing and Track, then save a named profile. Keep the application-wide default.
- **Read back the applied settings.** Run the setup check above. Verify numeric copper thicknesses of 0.070 / 0.035 / 0.035 / 0.070 mm, both default rules, and ordinary-pad mask expansion on both sides. Before changing mask rules on an existing board, compare both mask layers, other manufacturing layers, and pour bindings.
- **Process checks.** Use temporary Gerber to check fine-pitch mask dams and merged openings. Keep ordinary drills clear of pads and openings. Record intentional via-in-pad use and check fill, capping, and the actual stencil. Follow the [stage checks](pcb-06-verify-and-save.md#pcb-stage-check) and [manufacturing file requirements](manufacturing-file-requirements.md).

[JLCPCB process capabilities](https://www.jlc.com/portal/vtechnology.html) · [JLC SMT process](https://www.jlc.com/portal/q7i64042.html) · [JLC SMT DFM guide](https://m.jlc.com/portal/server_guide_41516.html)

## Required Operation Order

First identify whether this task covers placement, a local change, whole-board routing, or manufacturing delivery. Work only on this round and affected objects; reuse accepted work. Do not guess missing process, mechanical, or electrical parameters.

1. Read the current project, PCB, schematic association, components, actual pads, and nets. The user initiates schematic-to-PCB updates in EDA. After an update, read it back and use the [optional tools](pcb-01-read-board-and-rules.md#pcb-optional-tools) rules to ask whether functional-region marks or component-moving groups are wanted; treat them as separate choices.
2. Check outline, holes and slots, fixed interfaces, keepouts, layers, applicable physical stackup, and actual net/layer/region rules. State what may move or be rerouted and what must remain.
3. Place fixed interfaces, critical local circuits, the controller, and ordinary components in that order, using actual connectivity, pads, and return paths. Group only if selected.
4. Before routing, check actual pad exits, shared corridors, vias, and space on all affected layers. Trial-route or inspect real geometry where constrained. Resolve conflicts through related placement or path changes; autorouter success cannot hide placement problems.
5. Route critical loops and constrained traces first, then ordinary traces and every required power/ground pad. For selected fanout, differential, length-tuning, or autorouting tools, read back and verify actual paths and connectivity.
6. After required fanout and rerouting, rebuild copper. Check actual fill, islands, and return continuity; then arrange silkscreen and interface markings. If related copper or nets change later, recheck affected pours and connectivity.
7. Check nets, critical loops, mechanical assembly, and board appearance. Run complete DRC on a final whole-board revision. For manufacturing delivery, run applicable DFM/SMT checks and verify output files against the actual process.
8. Complete the [completion checks](pcb-06-verify-and-save.md#pcb-completion-checks), saving and reopening at the applicable scope. Report scope, basis, and missing items. A placement-only or local task must not be called a fully routed board or production-ready.

Local placement and routing may be iterated. Resolve prerequisites before dependent work; do not restart unrelated stages or require step-by-step confirmation.

<a id="pcb-optional-tools"></a>
## Optional Tools and When to Offer Them

Grouping, autorouting, and the automatic arrangement or optimization tools below are optional methods, not mandatory steps for every board. When conditions are met and the user has not already chosen, proactively explain the use and impact and ask. Related choices may be asked together. Reuse an explicit choice without asking again.

| Optional tool | When to offer | What to do if selected |
| --- | --- | --- |
| Schematic functional-region marks and highlighting | Offer after verifying the PCB and schematic association. | Follow [component placement](pcb-02-group-and-place.md) to preview and verify members and unmatched items. |
| Component-moving groups | Only when the user explicitly wants components moved and has reviewed the impact. | `pcb.groupBySchematicRegions` moves components while making groups. This is separate from region marks and highlighting; do not call it by default. |
| Autorouting | Offer when routing is in scope and placement, rules, and constrained corridors have been checked. | Default to EDA-native routing with an explicit net list. For FreeRouting or KiRouting, check that engine's input format, runtime, and net selection using the [autorouting workflow](pcb-04-autoroute-and-import.md). |
| Dense-pin fanout | When dense pads or layer exits need fanout and actual pads, nets, widths, vias, and obstacles are known. | Prepare a plan, verify executable scope, execute and inspect. Not selecting a macro does not waive required escapes or connections. |
| Differential routing / length tuning | When differential or timing requirements are confirmed, nets, reference plane, target, and tolerance are clear, and the geometry tool is useful. | Plan and execute within supported scope. Do not add length to ordinary control traces without cause. Not selecting a tool does not waive confirmed differential or timing requirements. |
| Automatic copper / pad expansion | When local current-carrying or connection needs are explicit and target pad, net, layer, and dimensions can be verified. | Explain which copper geometry will change; plan, execute, and read back. Do not expand unrelated pads. |
| Net-label silkscreen | When nets are verified, additional net labels are needed, and silkscreen space is inspectable. | Explain label scope and impact; preview, generate, then check openings, board edge, and readability. |

- If the user does not reply, do not execute an optional tool; continue reads and checks that do not depend on that choice. If prerequisites are missing, state them; a proposal is not authorization.
- If the user says no, continue the ordinary workflow without adding that tool merely to pass acceptance. Offer again only if conditions or scope materially change, explaining why.
- Ordinary readback, necessary operations already authorized for this task (including required routing or copper rebuild), and acceptance are part of the workflow; do not turn each into a separate approval prompt.
- Confirmed electrical, mechanical, and manufacturing requirements still apply. The tool or organizing method is optional; compliance with the design requirements is not.

## Outline and Manufacturing Rules

- Confirm board outline, holes and slots, fixed interfaces, assembly side, and component height first.
- Set connector positions and orientation from the mechanical drawing, mating plug, and assembly method. Check that a fully inserted plug is not blocked by the board edge, enclosure, or nearby parts. Leave room for cable bend, latch, and insertion/removal tools.
- For board-to-board connectors, check the mating board's position, orientation, and height. Allow space around mounting holes for actual screws, washers, and standoffs.
- Check breakaway edges, process rails, and assembly clearance for the actual production method. Lock only components with confirmed position requirements.
- Set trace width, clearance, copper-to-edge, and hole rules for the actual process. Distinguish drill size from finished-hole size, plated from non-plated holes, and tenting, plugging, or filling requirements.
- Check which objects are affected by net, layer, and region rules; do not check only defaults. Verify the basis separately for insulation, creepage, or impedance requirements.

## Stackup and Current Return

- Document each layer's purpose, material, copper thickness, and dielectric thickness.
- Record drawing copper thickness, thickness used for checks, and ordered thickness separately. Record differences and their status. Mark unconfirmed order processes as pending and confirmed but unsubmitted processes as proposed order parameters.
- Changing check parameters does not change the drawing stackup. The correct copper-layer count does not prove the physical stackup is correct.
- Choose stackup based on routing density, power, and fabrication capability. Few signal transitions do not mean every logic transition is slow.
- For critical signals, identify the layer, reference copper, and return path. Check whether holes, slots, and traces break the reference plane. A layer named GND does not prove its copper is continuous.
- Return current spreads over the plane; it does not flow only along one line in a diagram.

For a four-layer board, compare options against the actual design; there is no universal best stackup. S = signal, G = ground, P = power.

| Top to bottom | Main checks |
| --- | --- |
| S / G / P / S | Is the power reference for bottom traces continuous? How does the return path work when changing reference? |
| S+P / G / G / S+P | Is outer-layer power sufficient? How are the two ground layers connected? |
| S / G / P+some S / G | Which plane actually references inner signals? Do traces fragment the power region? |

- Even with the same layer order, check dielectric thickness and impedance. For two-layer boards, check whether the actual copper provides a return path. A six-layer board is not automatically better because it has more layers.
- Do not call impedance passed without a real manufacturing stackup. Keep fast or sensitive signals away from reference-plane gaps. When a signal changes layers, check how return current changes layers too.
- Use ground vias between same-ground reference planes as needed. Never connect reference planes at different potentials with a ground via.
- When a signal changes from ground to power reference, check the AC return conditions or change the routing layer. Do not add capacitors to every layer-changing signal by default.
- Differential signals also carry common-mode current when both conductors move together; check their return path. Do not split a plane merely because nets are named AGND and DGND. Do not damage isolation slots, antenna clearances, or special sensing structures to add a return path.

## Differential Signals

Use `knowledge.query` with `query: "USB"` to find interface guidance, then determine impedance, spacing, length matching, and reference planes from the actual standard, component documentation, fabricator stackup, and project constraints. Knowledge-base values are for initial planning only; do not treat a single interface's example as a fixed rule for all differential pairs.

After routing, check pair rules, spacing along both traces, length difference, reference-plane continuity, and layer-change locations.

### Match Impedance Design to the Order

Either select a fabricable stackup first and then calculate, or calculate from an existing order's actual parameters. Use the same selected parameters for design and order, and compare them item by item.

- Record fabricator, stackup name or code, source and lookup date, layer count, finished board thickness, material, and inner/outer copper thickness.
- From the official calculator, record impedance model, target, signal and reference layers, differential gap or coplanar ground spacing, and calculated trace width. Record dielectric thickness, Dk, solder mask, and other model parameters from an actual source; do not fill them with guessed defaults.
- Distinguish proposed parameters, parameters used in a calculation, and order-confirmed parameters. At ordering, compare construction, material, thickness, copper, impedance test, and tolerance. Recalculate if they differ; checking layer count alone is insufficient.
- The physical stackup in EDA does not prove the order uses the same construction. An impedance estimate is not a manufacturing guarantee. Automatic parameter linking in the current B4 workflow has not been developed.

Sources: [JLC impedance calculator guide](https://jlcpcb.com/help/article/user-guide-to-the-jlcpcb-impedance-calculator), [standard multilayer stackups](https://jlcpcb.com/help/article/multi-layer-pcb-standard-laminated-structures), and [EDA stackup and ordering](https://prodocs.lceda.cn/en/pcb/tools-layer-manager/).

## Checks After Copying a Multilayer Board

- After copying a four-layer or other multilayer board, verify the target board's schematic association.
- Check target copper order, dielectric layers, total thickness, layer purpose, and copper thickness against the current design requirements.
- If the original board must be preserved, confirm it still exists and its contents have not changed.

## Unnetted Pads

- Check each unnetted pad's pin number, purpose, and confirmed connection individually.
- Distinguish missing connections, unused signal pins, functions allowed to float, and mechanical pads.
- Require part-specific documentation before leaving a functional pin floating. Check mechanical pads for any required ground or other connection.
- A tool's inability to determine a net does not prove the design is wrong. Classifying an alert does not prove the tool fully checked the pad. Record each alert's classification, basis, and unfinished checks.
- Do not force a ground or change a net merely to clear an alert.

## Read the design and current board

The user initiates and confirms schematic-to-PCB updates in EDA. AI does not call `pcb.importChanges` or the official import API. Read components, footprint links, pad nets, and non-target objects before and after an update; a sync request is not proof that sync completed.

Use `pcb.listComponents`, `pcb.getComponentPads`, `pcb.listNets`, and `pcb.listLayers` to inspect the active board. Get object IDs from the current PCB; do not reuse IDs from screenshots or another project. Check pad-array indexes (one-based) separately from runtime IDs.

For standalone pads and mounting holes, follow the [placement guide](pcb-02-group-and-place.md).

## Outline and layers

If the physical stackup interface is unavailable, apply the configuration through EDA Layer Manager and verify it after saving and reopening.

- `pcb.drawOutline` uses lower-left coordinates and dimensions in mil. Before drawing another outline, inspect existing primitive types and IDs.
- `pcb.getCanvasOrigin` reads the canvas-to-data-origin offset in mil; `pcb.setCanvasOrigin` changes that offset without moving design primitives. Manufacturing outputs that use the canvas origin can therefore have different coordinates; check manufacturing coordinates after changing it.
- `pcb.setCopperLayers` sets copper-layer count but does not configure physical stackup. Read back after applying a stackup; a default stackup is not proof it is applied to the current PCB.
- Use layer names and numbers from current help. Do not guess unknown names; confirm inner layers are available on this board.

## Design rule updates

- Read current rules, then preview changes and affected assignments. Class changes may affect members. Keep unreadable rules and unresolved assignments open.
- Apply after reviewing the preview. Read back and follow the [save and reopen scope](pcb-06-verify-and-save.md#save-and-reopen-scope). If the write outcome is unknown, inspect the board before continuing.
- Saving a profile writes the template library. Verify board application and the application-wide default separately. Before deleting a board rule, confirm it is non-default and unreferenced. If a system template cannot be copied directly, preserve the current board.
- If a Track or length-tolerance assignment reopens as a default reference, treat it as following the current default. Accept numeric representation differences only with field-level source evidence. Evaluate applied values and rule execution separately.

## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `pcb.listComponents`, `pcb.getComponentPads`, `pcb.listNets`, `pcb.listLayers`, `pcb.getNetRules` | Inspect the target board | Verify the board, actual pads, nets, active layers, and effective rules. |
| `pcb.getDesignRules`, `pcb.updateDesignRules`, `pcb.deleteTrackRule` | Read or change board rules | Check affected scope, values, assignments, and persistence. |
| `pcb.listRuleConfigurations`, `pcb.getRuleConfiguration`, `pcb.saveRuleConfiguration`, `pcb.renameRuleConfiguration`, `pcb.deleteRuleConfiguration` | Manage named rule profiles | Check profile content, board application, and the new-board default separately. |
| `pcb.createNetClass`, `pcb.listNetClasses`, `pcb.addNetToClass`, `pcb.removeNetFromClass`, `pcb.deleteNetClass`, `pcb.renameNetClass` | Configure net classes | Verify members, effective assignments, and unaffected nets. |
| `pcb.createDiffPair`, `pcb.listDiffPairs`, `pcb.deleteDiffPair`, `pcb.createEqualLengthGroup`, `pcb.listEqualLengthGroups`, `pcb.renameEqualLengthGroup`, `pcb.deleteEqualLengthGroup`, `pcb.addNetToEqualLengthGroup`, `pcb.removeNetFromEqualLengthGroup` | Configure differential pairs or matched-length groups | Verify members, rules, layers, and tolerances. |
| `pcb.listPadPairGroups`, `pcb.createPadPairGroup`, `pcb.renamePadPairGroup`, `pcb.deletePadPairGroup`, `pcb.addPadsToPadPairGroup`, `pcb.removePadsFromPadPairGroup`, `pcb.getPadPairGroupMinWireLengths` | Configure or inspect pad-pair groups | Verify actual pins and membership. Check units before using reported lengths. |
| `pcb.getCurrentLayer`, `pcb.selectLayer`, `pcb.setCopperLayers`, `pcb.setLayerVisible`, `pcb.setLayerLocked`, `pcb.listStackingConfigs`, `pcb.getStackingConfig`, `pcb.applyStackingConfig`, `pcb.saveStackingConfig`, `pcb.renameStackingConfig`, `pcb.deleteStackingConfig`, `pcb.setDefaultStackingConfig`, `pcb.addCustomLayer`, `pcb.removeCustomLayer`, `pcb.modifyLayer`, `pcb.setPcbType` | Set layers and stackup | Verify actual order, roles, thicknesses, and scope. |
| `pcb.getSelection`, `pcb.select`, `pcb.clearSelection`, `pcb.crossProbe`, `pcb.getPrimitivesInRegion`, `pcb.getPrimitiveAtPoint` | Cross-probe or locate objects | Verify project, board, and object identity. |
| `pcb.drawOutline`, `pcb.getCanvasOrigin`, `pcb.setCanvasOrigin` | Create the outline or maintain the origin | Verify outline geometry, dimensions, and fabrication coordinates. |
