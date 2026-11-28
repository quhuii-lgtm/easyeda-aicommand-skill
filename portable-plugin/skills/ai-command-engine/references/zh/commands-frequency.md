# 指令索引

参数、默认值、回包和调用示例查目标窗口的 `__help`。

- **原理图** [功能区规划与绘制](schematic-01-functional-areas.md#命令索引) → [器件放置与布局](schematic-02-component-layout.md#命令索引) → [接线与逐区检查](schematic-03-wiring-and-area-checks.md#命令索引) → [整页验收与交付](schematic-04-acceptance-and-delivery.md#命令索引)
- **PCB** [读板与设计规则](pcb-01-read-board-and-rules.md#命令索引) → [器件分组与布局](pcb-02-group-and-place.md#命令索引) →（[手动布线与调谐](pcb-03-route-and-tune.md#命令索引) / [自动布线与结果导入（可选）](pcb-04-autoroute-and-import.md#命令索引)）→ [覆铜与丝印](pcb-05-copper-and-silkscreen.md#命令索引) → [检查与保存](pcb-06-verify-and-save.md#命令索引)

| 跨阶段任务 | 常用指令 | 查看 |
| --- | --- | --- |
| 工程、图页与备份 | `project.getInfo`、`project.open`、`project.listSchematicPages`、`project.listPcbs`、`project.exportFile` | [工程与图页](commands-project.md) |
| 器件与库 | `library.searchDevice`、`lib.deviceGetByLcscIds`、`lib.symbolSearch`、`lib.footprintSearch` | [器件库](commands-lib.md) |
| 编辑器与窗口 | `editor.listTabs`、`editor.openDocument`、`editor.closeDocument`、`editor.screenshot` | [连接与环境](setup.md) |
| 工艺和选型知识 | `knowledge.query`、`knowledge.listRules`、`knowledge.widthForCurrent` | [知识与物料](commands-knowledge.md) |
| 查任务或恢复操作 | `task.get`、`task.list` | [问题排查](pitfalls.md) |
