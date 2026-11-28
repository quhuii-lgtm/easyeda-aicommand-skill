# AI Command Engine AI Packages

[简体中文](README_ZH.md)

## Updated AI guidance and checks

This release contains standalone English/Chinese skill 2026.11.28.1 and portable AI companion plugin 0.1.1. Both embed skill version 2026.11.28.1. Shared files match byte-for-byte except the two portable entry points, which add links and explanations for the packaged collaboration policy.

Updated reading order and stage command indexes cover PCB rules before drawing, per-area DFM, using all board components as collision context for local placement, and optional autorouting. The four-layer outer-2-oz/inner-1-oz profile is a manufacturing-specific configuration example, not a universal board default. Historical independent blank-board evidence covers choosing, applying and save/reopen verification of that example; select profiles for the actual process.

### EDA compatibility boundary

The current public EDA download is [v0.21.22](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22). Local candidate v0.21.23 is not published by this release. Updating AI files does not upgrade the EDA extension or enable candidate-only interfaces in v0.21.22.

The reviewed v0.21.23 candidate adds designator-based BOM/placement-footprint checks and corrected Gerber clear-polarity geometry bounds that are absent from the reviewed v0.21.22 runtime. Other mentioned interfaces/parameters, including drillTargets, minimumSilkDrillGapMm, pcb.lookupDfmCoordinate and pcb.repairViaEndpoint, were not confirmed in either reviewed package. Do not assume installing the candidate provides them. Inspect the installed instance's help and actual response coverage before each dependent step; unsupported or unproven checks remain incomplete, never passing. Continue only independent authorized work.

### Installation and verification scope

Install the existing EDA extension first. Choose either the standalone skill or portable plugin, not both. Standalone: copy the complete ai-command-engine folder to your client's skill location. Portable: extract and use the client's supported local plugin mechanism, or its skill import for the packaged skills directories. Preserve existing instructions and personal settings.

Use Node.js >=20.17.0 on the EDA computer. Run npm ci --omit=dev in standalone ai-command-engine/ or portable skills/ai-command-engine/. Ask AI to read the entry/setup guide, start the proxy in the background, then verify the actual instance/project with a read-only query before drawing. No global settings or running shared bridge are changed by this publication.

Schematic and PCB stage regressions and local package/link checks are recorded separately from host acceptance. Installation in Codex, Claude, Kimi and OpenCode has not been tested. This release does not establish whole-board DRC or manufacturing acceptance, publish an .eext, or change a marketplace submission.

## Downloads / 下载

- [Standalone ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.28.1/ai-command-engine-skill_v2026.11.28.1_en-zh.zip)
- [Portable ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.28.1/ai-command-engine-companion_v0.1.1_portable.zip)
