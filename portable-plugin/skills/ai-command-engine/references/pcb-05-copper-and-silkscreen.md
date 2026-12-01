# PCB 5 · Add Copper and Silkscreen

Use `__help` in the target window for parameters, defaults, results, and examples.

## Vias and Copper Pours

Use [Power and Ground Tie-In](pcb-power-ground-connectivity.md) to verify actual fill, thermals and the main path when working on power, ground or reference copper. Record new regions and refreshed fill separately.

- Check signal, ground, current-carrying, and thermal vias separately.
- `placeVia` reads the via back and requests flyline recalculation. `connectivityVerified:false` means cross-layer connectivity is not yet confirmed. Refresh and use connectivity checks to verify the actual state.
- Schedule global power, ground and pours according to the project plan. Final pours normally follow stable placement and main routing. Generate and execute fanout plans one net at a time, then reload obstacles and available paths.
- Preserve required return and thermal paths while minimizing layer changes. Do not estimate parallel-via capacity by simply multiplying by via count. Via-in-pad requires support from the footprint and selected fabrication process.
- For pours, check net, layer, boundary, clearance, and connection style. Check priorities, island removal, and manufacturing options. Balance thermal relief connections for current, heat dissipation, and soldering.
- When checking copper against updated routing, refresh existing fill within the agreed scope. If automatic rebuild is enabled, read back the actual fill before checking continuity.

## Silkscreen and Interface Markings

- Use `pcb.getSilkscreenColors` and `pcb.setSilkscreenColor` to inspect or change the canvas. Read back the active layer display and check manufacturing and 3D separately.
- Inspect standalone text, component designators, and markings inside footprints separately.
- Check text height, stroke width, and minimum spacing for the actual process.
- After enlarging text, recheck its clearance from pads, solder-mask openings, board edge, and adjacent text.
- Check bottom-side text orientation and pin order in the actual bottom-side view. For reverse text, check the background area and complete characters.
- If the tool cannot change a component property, list the unfinished objects. Passing a dimension check does not replace visual review.

## Place PCB Primitives and Images

Use these commands for non-electrical drawing objects. Use `pcb.routeTrack` for electrical copper routing; `pcb.placeLine` is for non-copper drawing lines and returns a polyline object. Check the target layer with `pcb.listLayers`, create or modify the object, then list it again and verify the returned properties. Save and reopen before treating a placement as persistent.

For supported primitive placements or property changes, use `pcb.runEditBatch`: review its default dry run, confirm the ordered steps and target, then explicitly request execution. Only registered primitive placement/modification commands are accepted; image insertion and electrical routing are excluded. It groups steps as one undo group and does not run DRC. A failure is rolled back only when the failed step is confirmed not to have written and the group rollback is verified; for `partial` or `unknown`, preserve the current state and inspect it before continuing. Undo or redo after a completed batch is done in the EDA interface.

- Use `pcb.placeArc` for copper-layer arcs. For non-copper curved graphics, use `pcb.placePolyline` with an `ARC` path segment. The `pcb.placeLine` two-point line is also represented as a polyline.
- Use `pcb.placeFill` for a fixed solid fill primitive. Grid fill and custom fill line width are not supported. A fixed fill is not a copper pour.
- Use `pcb.placeRegion` for keepout or constraint regions. Keepout regions do not retain a custom name. A name is available only for a region whose `ruleType` includes `9`; this does not prove that external design rules are bound.
- Use `pcb.placeDimension` for length or angle annotations; angle values are in degrees. In this release, do not create or modify radius dimensions. You may read existing radius dimensions with `pcb.listDimensions`.
- `pcb.placePad` does not support a true ellipse: save-and-reopen changes it into a circle. Use a circle or oval instead.
- `pcb.placeImage` accepts PNG data and traces it into monochrome vector contours. It does not preserve a color bitmap. Use `pcb.listImages` or `pcb.modifyImage` to inspect or change an existing image's placement properties.

Read complete parameters and enum values from `__help` in the target PCB window.

## Copper and silkscreen

`pcb.pourCopper` creates a copper boundary. Use `pcb.rebuildPour` and inspect actual fill; use `pcb.getPourFillReadback` if needed. `no-fill` does not mean a completed pour, and a boundary is not interchangeable with fixed copper `fill`.

Use `pcb.pourCopper` or `pcb.modifyPour` for a straight-sided polygon outline. Check the layer, net and vertices, then rebuild the specified pour and read the fill paths. Use EDA's copper-zone controls when you need a direct or thermal connection local to one copper zone. Use `pcb.reviewCopperShape` to inspect supported filled geometry and requested cross-sections; read its coverage before interpreting measurements. Cross-sections are only measured at the requested locations, not searched for the narrowest point over the whole pour. Sharp-corner candidates cover straight-connected corners on the outer contour only.

Do not use `pcb.modifyPour` to change the net or name of an existing pour. If necessary, edit in EDA, then rebuild and verify; do not present automated delete-and-recreate as a lossless edit.

Use `pcb.modifyComponentAttribute` to adjust designator position, angle, font, or visibility. Use `pcb.placeString` and `pcb.modifyString` for ordinary text. Check mirroring and readability for bottom-side text.

`pcb.checkSilkscreen` is read-only and checks text, designators, available package silkscreen, pad openings, and board edge. Judge manufacturing-geometry conflicts separately from source-object candidates. Report unique-source attribution, ambiguous matches, and uncovered primitives as returned; a candidate is not a confirmed conflict. See [PCB special topics](pcb-05-copper-and-silkscreen.md) for parameters and coverage.

For local copper or pad expansion, preview the original plan and check the outline, net, and obstacles. Pad expansion creates exclusion or mask regions and preserves the pad copper size. Verify mask openings against manufacturing output.

The API changes the active layer color; the inactive color keeps its existing EDA setting.

## Silkscreen spacing

For a manufacturing finding on one footprint instance, bind the project and PCB and read the current revision. Use `pcb.getInstancePadMaskPlan` to identify the pad and preview its mask setting on one side. Keep explicit zero (1:1 opening), inherited rules, and unverified settings distinct. Use `pcb.getInstanceSilkscreenPlan` to locate a footprint outline segment by reference and preview its movement, shortening, or removal. Both commands are read-only. Use current help for their inputs. After editing the instance in EDA, save and reopen, compare the affected manufacturing layer, and check that the other layers and instances kept their original geometry.

When the extension cannot edit one top-side SMD pad directly, verify the project, PCB, designator, pin, and primitive ID. On Windows, use the [UI script](../scripts/set-pad-mask-ui.mjs) with a computer-use interface that supports the script's window-state and element actions. Bind the target using `bindPadMaskTarget`, then create a session with `createPadMaskUiSession`. Inspect each action, use `advance(next)` one step at a time, and verify the result. If the current interface is incompatible, use the EDA Properties panel and verify the same fields.

Switching from General to Custom fixes other inherited expansion settings at their current values. The script pauses unless the user accepts this effect and the caller passes `allowConvertingInheritedExpansions: true`. If both expansions originally followed rules, switching back to General can restore the opening. A board-local footprint reference may remain.

Back up the PCB and export Gerber before and after editing. Run the [Gerber checker](../scripts/check-pad-mask-gerber.mjs) with the exact pad coordinates in millimetres from the original Gerber. Save, close, and reopen after the checker confirms that only the target top mask opening changed and now matches the copper flash. Compare the reopened export as well. Use EDA's per-instance footprint editor for silkscreen when a script cannot identify the individual stroke, then verify the actual manufacturing layers.

`pcb.checkSilkscreen` separately checks readable silkscreen objects in the current PCB and manufacturing output. Use current help for scope, parameters, and response. SDK sources may include lines, arcs, and polylines. Distinguish package-local geometry from board-level objects; do not present a local primitive ID as a board-level SDK ID.

SDK candidates screen same-side text, designators, lines, arcs, polylines, and pads by available geometry. Bounding-box overlap calls for review; it is not exact glyph/ink collision. When source mapping is unclear, enumeration incomplete, or geometry unsupported, inspect `coverage`, `unsupported`, and completeness. Do not report candidates with `confirmed:false` or overall `complete:false` as passing. Copper layers and opposite-side objects are not compared.

Manufacturing analysis parses supported Gerber layers and reports side, category, and geometric conflicts; read those results separately from SDK candidates. Complete output means supported syntax parsed completely, not that every font, macro, arc, package source, or board rule was covered. Region totals may differ from independent collision counts. Auxiliary boxes or nearby sources are candidates, not unique manufacturing-source proof. Neither path modifies the board.

## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `pcb.pourCopper`, `pcb.listPours`, `pcb.modifyPour`, `pcb.rebuildPour`, `pcb.getPourFillReadback` | Create, edit, or rebuild pours | Verify outline, net, layer, actual fill, and trunk connectivity. |
| `pcb.bindRegionCopperRule` | Bind an existing copper rule to a constraint region, including a no-connection rule | Preview and verify the binding. Repour, compare Gerber inside and outside the region, and confirm after save and reopen. |
| `pcb.getAutoCopperPlan`, `pcb.autoCopper`, `pcb.getPadExpansionPlan`, `pcb.expandPads`, `pcb.reviewCopperShape` | Plan local copper or pad expansion, or check cross-sections | Verify geometry and scope, and check mask openings in output. |
| `pcb.getNetSilkscreenPlan`, `pcb.generateNetSilkscreen`, `pcb.listStrings`, `pcb.placeString`, `pcb.modifyString`, `pcb.modifyComponentAttribute`, `pcb.checkSilkscreen` | Create or edit text, designators, and net silkscreen | Check legibility, orientation, and clearance to pads, openings, and board edges. |
| `pcb.getInstancePadMaskPlan`, `pcb.getInstanceSilkscreenPlan` | Locate instance pad-mask and silkscreen geometry | Verify the component, pin, side, and target geometry. |
| `pcb.getSilkscreenColors`, `pcb.setSilkscreenColor` | Adjust canvas silkscreen colors | Read back display settings and check fabrication output separately. |
| `pcb.listArcs`, `pcb.placeArc`, `pcb.modifyArc`, `pcb.listFills`, `pcb.placeFill`, `pcb.modifyFill`, `pcb.listRegions`, `pcb.placeRegion`, `pcb.modifyRegion`, `pcb.listPolylines`, `pcb.placePolyline`, `pcb.modifyPolyline`, `pcb.listDimensions`, `pcb.placeDimension`, `pcb.modifyDimension`, `pcb.placeLine`, `pcb.runEditBatch` | Place or batch-edit primitives and dimensions | Verify objects, layers, geometry, and persistence. |
| `pcb.placeImage`, `pcb.listImages`, `pcb.modifyImage` | Place or adjust images | Verify layer, position, display, and persistence. |
