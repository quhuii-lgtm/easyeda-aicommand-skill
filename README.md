# AI Command Engine Skill

[简体中文](README_ZH.md)

## Updated skill guidance

Standalone English/Chinese skill **2026.11.30.1** is a documentation update to 2026.11.28.1. It clarifies the handoff between project management and EDA execution: project management owns requirements, approved scope and parameters, progress, records, and stage acceptance; this skill owns EDA operations, technical checks, reports, save/readback verification, and recovery.

Newly drawn pages and whole-page delivery require a whole-page report for each page. Ordinary local edits follow the existing affected-scope checks and must not be reported as whole-page acceptance. Existing approval, technical acceptance, manufacturing, and physical-validation requirements remain in force. No operational scripts or runtime dependencies changed.

This release contains the complete standalone skill only. The separate project-management skill is not bundled. The optional [portable companion 0.1.1](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/tag/v2026.11.28.1) remains at its previous release and embeds skill 2026.11.28.1; it does not contain this documentation update.

## Install and use

1. Download the [complete English/Chinese skill ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.30.1/ai-command-engine-skill_v2026.11.30.1_en-zh.zip). Extract the complete `ai-command-engine/` folder into your AI client's skills directory. Preserve `references/`, `scripts/`, examples, package files, `VERSION`, and licenses. Back up an existing installation before replacing its skill files; preserve personal instructions and settings.
2. On the EDA computer, use Node.js >=20.17.0 and run `npm ci --omit=dev` in the skill root.
3. Ask the AI to read the entry and connection guide, start the proxy in the background, and use the returned endpoint to verify the instance and intended project with a read-only query before editing. Skill installation does not authorize arbitrary project edits.
4. Install the EDA extension separately from the [plugin repository](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22) and allow external interaction. Updating the skill does not upgrade the EDA extension.

The installed instance's `__help` and actual coverage determine which commands are available. Unsupported or incomplete checks remain incomplete; a successful command does not prove stage, board, manufacturing, or physical acceptance. A compatible running proxy and its user data can be reused; this publication does not restart the shared bridge.

## EDA compatibility notes (reviewed 2026-11-28)

The current public EDA download is [v0.21.22](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22). Local candidate v0.21.23 is not published by this release. Updating AI files does not upgrade the EDA extension or enable candidate-only interfaces in v0.21.22.

The reviewed v0.21.23 candidate adds designator-based BOM/placement-footprint checks and corrected Gerber clear-polarity geometry bounds that are absent from the reviewed v0.21.22 runtime. Other mentioned interfaces/parameters, including drillTargets, minimumSilkDrillGapMm, pcb.lookupDfmCoordinate and pcb.repairViaEndpoint, were not confirmed in either reviewed package. Do not assume installing the candidate provides them. Inspect the installed instance's help and actual response coverage before each dependent step; unsupported or unproven checks remain incomplete, never passing. Continue only independent authorized work.

## Verification

Package integrity, internal links, preserved operation content, and project/operation handoff were checked. This documentation release adds no new EDA host, clean-machine installation, routing, or manufacturing acceptance.
