---
name: ai-command-engine
description: 通过本地 HTTP 指令查询、绘制、修改和检查嘉立创 EDA 专业版的原理图、PCB、工程与物料库。插件开发和调试另用 extension-dev-skill。
---

# AI Command Engine

使用本技能时，先读取并遵守[包内通用协作规则](references/agent-workflow.md)。

通过本机指令代理操作嘉立创 EDA 专业版。发送结构化命令，不临时编写 `eda.*` 脚本。

## 开始操作

1. 按[连接与环境](references/zh/setup.md)检查服务。代理未运行时，Windows 使用技能自带的 `scripts/start-proxy.ps1` 在后台启动，并使用返回的 `baseUrl` 查询实例和当前工程。代理默认选择 `49720–49729` 中的可用端口，插件会自动发现兼容服务。
2. 按本轮任务打开下方指南。只读查询时，直接看对应指令索引。绘制或修改时，先看必做要求，再读本轮操作和验收小节。
3. 从对应阶段选指令。找不到时再查[指令分类](references/zh/commands-frequency.md)。向目标窗口查询 `__help`，核对参数、默认值、回包和示例。

## 与项目管理技能配合

本技能维护EDA具体操作、技术检查、报告生成、保存读回和故障恢复。
项目管理使用 hw-project（适用时）或项目已有流程，负责需求、方案、审批、进度、资料和阶段验收。
执行前接收目标工程与文档、当前版本、批准参数、允许修改范围、预期结果、验收要求和需保留对象。
项目约定的检查要求作为输入，不能用插件默认值替代；不在本技能复制项目审批流程。
完成后交回实际改动、目标及保存版本、检查范围与逐项结论、报告路径、保存和重开状态、未覆盖项及影响。
新绘图页或整页交付时逐页交回整页验收报告；普通局部修改按对应指南交回受影响范围的检查结果，不扩大为整页通过。PCB按本轮阶段交回建板、布局、逐区布线及最终制造检查报告。
技术检查通过不代替项目阶段验收、人工批准、下单授权或实物验证。
独立局部操作不强制建立完整项目流程；发现方案、接口或批准参数需改变时，暂停受影响操作并交回项目处理，保留有效批准。

## 执行要求

- 每条请求明确指定 `instanceId`，核对工程和目标文档。同一文档只由一个执行者写入。
- `__docUuid` 是可选的目标页检查，不会自动切换页面。目标页未激活时先打开它。
- 写入后按返回的对象与属性核对结果。需要确认持久性时，保存、关闭重开并读回。
- 超时不表示 SDK 已取消。结果未知时停止依赖操作，先查任务和实际内容，不盲目重发。
- 只读报告中的 `unknown`、`incomplete`、未覆盖对象和候选不能当作检查通过。
- DRC、几何读回和制造参数核对分别判断；命令成功不等于整板或生产合格。
- 安装版本、接口能力和已知问题以当前连接及对应帮助为准，不把本机源码当作已安装能力。

## 原理图绘制必须执行

首次原理图写入前，按下列顺序读完四份阶段指南，再执行本轮涉及的步骤。

1. [功能区规划与绘制](references/zh/schematic-01-functional-areas.md)
2. [器件放置与布局](references/zh/schematic-02-component-layout.md)
3. [接线与逐区检查](references/zh/schematic-03-wiring-and-area-checks.md)
4. [整页验收与交付](references/zh/schematic-04-acceptance-and-delivery.md)

- 按“画功能框和标题 → 布置器件并读真实引脚 → 逐区接线 → 每区完成后运行脚本验收 → 每页完成后再次运行脚本并整页复验”执行。
- 开画前保存功能区和必连引脚清单。
- 每画完一张原理图，必须用 [check-schematic.mjs](scripts/check-schematic.mjs) 做整页验收并保存该页报告。报告通过后才可交付该页。
- 新绘功能区必须实际画框和标题；已有图纸只在授权范围内补画或调整。
- 区内相近同网引脚按要求就近直连，包括 GND；不能为省事全部改成标签。
- 按[原理图完成检查](references/zh/schematic-04-acceptance-and-delivery.md#原理图完成检查)逐项验收并报告依据；电气与图面分别判断，整图交付保存重开读回，未检查项不能报通过。

## PCB操作必须执行

- 画 PCB 前先确认板厂工艺、叠层和规则方案。有影响规则选择的需求仍不清楚时，先问需求方。将确认的叠层和规则应用到目标板，保存重开，并用插件和脚本完成[建板检查](references/zh/pcb-01-read-board-and-rules.md#pcb-rules-before-drawing)。检查通过后才开始摆件、布线和铺铜。已有板经读回确认使用批准的配置时可沿用。
- 布局跟随真实焊盘、关键回路和返回路径；宏默认摆放不等于布局合格。
- AI 为器件选坐标、朝向或移动位置时，按[布局阶段的制造与装配检查](references/zh/pcb-02-group-and-place.md#布局阶段的制造与装配检查)核对候选位置。每批摆放后读回复核，再开始正式布线。
- 每个功能区在摆放完成后、布线前，以及本区布线完成后，各用插件和脚本做一次[局部 DFM 检查](references/zh/pcb-06-verify-and-save.md#pcb-stage-check)。按区保存报告和 PCB 修订。AI 可按已确认标准判断返工。缺少判断依据或涉及设计取舍时，由需求方决定。返工后用更新后的修订复查。每批改线后、重铺后及制造文件交付前仍须做相应检查。
- 分组、自动布线等按[可选功能与提示时机](references/zh/pcb-01-read-board-and-rules.md#可选功能与提示时机)在条件具备时提出并询问，选用后执行；已有明确选择直接沿用，不反复确认。
- 按[PCB完成检查](references/zh/pcb-06-verify-and-save.md#完成检查)逐项报告方法、结论、依据和缺项；DRC为0、覆铜边框或布线服务完成都不能代替整板验收。
- 局部任务只改授权范围，不强制推进整板制造交付，也不把未检查项目报通过。

### 按本轮任务选读

| 本轮任务 | 顺序 |
| --- | --- |
| 新绘整板或分阶段接续 | [读板与设计规则](references/zh/pcb-01-read-board-and-rules.md) → [器件分组与布局](references/zh/pcb-02-group-and-place.md) → [手动布线与调谐](references/zh/pcb-03-route-and-tune.md) → [覆铜与丝印](references/zh/pcb-05-copper-and-silkscreen.md) → [检查与保存](references/zh/pcb-06-verify-and-save.md)。选用自动布线时，在布线阶段读[自动布线与结果导入](references/zh/pcb-04-autoroute-and-import.md)。接续时，从本轮阶段和它依赖的检查开始。 |
| 局部摆件、改线、覆铜或丝印 | 先核对目标板及受影响规则。读对应操作指南，再读[检查与保存](references/zh/pcb-06-verify-and-save.md)中本轮适用的验收小节。 |
| 只做 DRC、DFM 或出包 | 直接读[检查与保存](references/zh/pcb-06-verify-and-save.md)及本轮适用的制造要求。 |

- 按“现状与设计条件 → 机械/层叠/规则 → 真实焊盘布局 → 可布线检查 → 关键及普通布线 → 实际覆铜和丝印 → DRC及适用制造检查 → 保存交付”执行。

## 按任务查阅

| 任务 | 直接打开 |
| --- | --- |
| 电源地、参考面与实铜 | [电源地接入与实铜连通验收](references/zh/pcb-power-ground-connectivity.md) |
| 写入结果不明、拆并线与恢复 | [写入结果不明与拆并线核对](references/zh/write-reconciliation-and-recovery.md) |
| 连接、选择窗口、单位、超时恢复 | [连接与环境](references/zh/setup.md) |
| 查找指令分类 | [指令分类](references/zh/commands-frequency.md) |
| 原理图绘制与修改 | 按上方四阶段指南执行，命令索引在各阶段内。 |
| PCB 绘制与修改 | 按上方任务选读，命令在对应阶段索引中。 |
| 工程、板子、图页管理和备份 | [工程与图页指令](references/zh/commands-project.md) |
| 查询或维护符号、封装和器件 | [器件库指令](references/zh/commands-lib.md) |
| 提取、恢复或组合可复用模块 | 按[模块复用](references/zh/module-reuse.md)顺序执行；参数先查目标窗口的 `__help`。 |
| 规则知识、线宽估算和物料查询 | [知识与物料指令](references/zh/commands-knowledge.md) |
| 制造文件、BOM和坐标文件 | [生产文件操作要求](references/zh/manufacturing-file-requirements.md) |
| 属性、标签、网表、保存异常 | [问题排查](references/zh/pitfalls.md) |
| 收集和提交插件问题 | [问题上报](references/zh/issue-reporting.md) |
| 开发或审查插件命令 | [插件开发要求](references/zh/extension-development-requirements.md)；SDK资料和调试使用 extension-dev-skill |
