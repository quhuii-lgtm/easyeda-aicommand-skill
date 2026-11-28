# Schematic 2 · Place and Arrange Components

Verify the window, project, and page using [Connection and Environment](setup.md). Use `__help` in the target window for parameters, defaults, results, and examples.

## Components and Footprints

- Check pin numbers and names, electrical types, and hidden pins.
- Units in a multi-unit symbol must represent the same physical component.
- For components transferred to PCB, map every symbol pin to a footprint pad.
- Footprints may contain extra pads; determine their purpose.
- Symbol pin count does not have to equal pad count.
- Check non-board symbols, such as net identifiers, according to their purpose.
- Verify model, parameters, part number, and footprint.
- Check BOM inclusion, PCB transfer, and assembly status.
- A 3D model does not prove pin mapping is correct.

## Components and Branches

- Place components by connection group. Read actual pins, then orient and position parts so pins intended for a direct wire face each other on the same axis.
- Align related parts in rows or columns where practical. Adjust by actual pin positions and clearances when alignment would cause detours, symbol crossings, or crowded text.
- Before wiring, place parallel parts and feedback branches close together. Align them where practical and choose orientations using the actual pin exits.
- Record the chosen alignments, pin pairs intended for straight wires, path-length targets, and area size targets for this block.
- After rework or resizing, read back component anchors, pins, and the area box. Check the latest close-up for space around titles, net names, designators, values, and NC marks.
- Orient resistors and capacitors to the pins they connect to, reducing detours. Input or output bypass capacitors may be placed vertically beside the corresponding IC side.
- Connect capacitor power ends to a short bus and join ground ends nearby. Keep upper and lower buses near the components while allowing room for text.
- Check actual pins and polarity; do not add long wires for visual symmetry.
- If a component cannot fit between two pins, prioritize a direct connection to the positive or signal pin. A negative or ground pin may use a label with a short wire. If space and routing allow, connect both ends directly nearby.
- Put termination resistors and similar branches by their interface and verify each pin's original net. Do not detour or cross other pins just to connect both ends directly.

## Decoupling Capacitors

- Place each decoupling capacitor near its corresponding power pin and connect it directly to that pin and a nearby ground return when possible.
- Minimize the high-frequency loop formed by power pin, capacitor, and ground return; straight-line distance to the IC is not enough.
- Parallel different decoupling values on the supply net and verify the power and ground side of every capacitor.
- Keep capacitor, designator, and net-label text clear so the connections remain readable.

## Place, inspect, and adjust

- `schematic.placeDevice` places one component. When placing by part number for PCB transfer, the plugin checks same-number matches for a footprint association if the first match lacks one. An explicit library limits the search. An explicit device UUID selects that exact device. Before transfer, inspect the selected device, library, `footprintVerified`, and `pcbReady`. A symbol without a footprint can be placed with a warning. If creation or readback is abnormal, inspect the current project before proceeding. Use `schematic.getPlacementResourcesDiagnostic` for read-only checks of existing instances.

- Read project attributes before editing. Preserve existing custom values and verify target attributes and connectivity afterward.

- `schematic.setAttribute` changes an existing attribute using current help. A target or parameter lookup failure is rejected before writing. Exceptions after invocation, waits, or unconfirmed readback must be treated as `partial:true`, `retryable:false`. Check the attribute and call state; do not replay directly.

- Check existing wires after moving parts. Preview and save before automatic placement. Verify affected pins and nets, and inspect skipped or partial results.

## Command index

| Commands | When to use | What to verify |
| --- | --- | --- |
| `schematic.getPlacementResourcesDiagnostic`, `schematic.placeDevice` | Check resources and place components | Verify designators, pins, footprints, and assembly attributes. |
| `schematic.moveComponent`, `schematic.autoLayout` | Move components or arrange a layout | Read back position, orientation, and affected wires and nets. |
| `schematic.getAttributes`, `schematic.modifyComponent`, `schematic.setAttribute` | Read or edit component attributes | Compare target attributes, existing custom attributes, and connections. |
