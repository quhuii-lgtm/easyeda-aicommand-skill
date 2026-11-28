# Command Index by Task

Use `__help` in the target window for parameters, defaults, return fields, and examples.

- **Schematic** [Plan and Draw Functional Areas](schematic-01-functional-areas.md#command-index) → [Place and Arrange Components](schematic-02-component-layout.md#command-index) → [Wire and Check Each Area](schematic-03-wiring-and-area-checks.md#command-index) → [Verify and Deliver the Schematic](schematic-04-acceptance-and-delivery.md#command-index)
- **PCB** [Read the Board and Set Rules](pcb-01-read-board-and-rules.md#command-index) → [Group and Place Components](pcb-02-group-and-place.md#command-index) → ([Manual Routing and Tuning](pcb-03-route-and-tune.md#command-index) / [Autoroute and Import Results (optional)](pcb-04-autoroute-and-import.md#command-index)) → [Add Copper and Silkscreen](pcb-05-copper-and-silkscreen.md#command-index) → [Verify and Save](pcb-06-verify-and-save.md#command-index)

| Cross-stage task | Common commands | Reference |
| --- | --- | --- |
| Projects, sheets, and backups | `project.getInfo`, `project.open`, `project.listSchematicPages`, `project.listPcbs`, `project.exportFile` | [Projects and sheets](commands-project.md) |
| Parts and libraries | `library.searchDevice`, `lib.deviceGetByLcscIds`, `lib.symbolSearch`, `lib.footprintSearch` | [Libraries](commands-lib.md) |
| Editor and windows | `editor.listTabs`, `editor.openDocument`, `editor.closeDocument`, `editor.screenshot` | [Connection and setup](setup.md) |
| Process and part-selection guidance | `knowledge.query`, `knowledge.listRules`, `knowledge.widthForCurrent` | [Knowledge and parts](commands-knowledge.md) |
| Task status and recovery | `task.get`, `task.list` | [Troubleshooting](pitfalls.md) |
