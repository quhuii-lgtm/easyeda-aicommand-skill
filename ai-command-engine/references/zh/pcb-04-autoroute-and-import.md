# PCB 4 · 自动布线与结果导入

具体参数、默认值、回包和示例以目标窗口的 `__help` 为准。

## 从 AI 指令引擎菜单启动

启动自动布线前确认目标板、原理图网络、布局、规则和布线范围。菜单默认选 EDA 原生，也可按任务选 FreeRouting 或 KiRouting。任务状态、停止、取回和导入沿用启动时的引擎、工程、板和页签。

## 自动布线

明确选择普通信号网，保留已验收线路和铜皮。晶振信号及局部分支由人工完成；仅在能明确排除时启动。FreeRouting 菜单和 `pcb.autoRouteStart` 没有排除网络的选项，需要排除时选用能明确限网的方式。KiRouting 按实际模式核对展开后的网络。

启动回包丢失时先在原板找回同一任务并读回板面。只有确认请求未提交才重试。停止后核对已取消或其他明确终态。任务仍运行或结果未知时继续取证。

## EDA 原生自动布线

先确认选网与规则，按当前支持的方式预检。只有明确获准才替换既有线孔。

### EDA 原生后台任务指令

启动后保留任务号与绑定，在原会话查状态、日志和终态。任务由 EDA 写回目标板。核对实际新增线路、连通、规则和 DRC，按范围保存或重开。

## KiRouting 菜单流程

初次使用从菜单检查环境，可选 AI 协助安装或手动配置。安装完成后再查可用模式。提交前核对输入、已有铜皮及规则转换。障碍或规则覆盖不全时先确认影响。

完成后取回原结果并预检，再确认导入。逐项核对未通网络、目标层、真实线宽和过孔。密脚扇出和复杂板可能部分完成；检查剩余连接。当前通孔能力和密脚封装支持范围查目标窗口帮助。差分与等长按实际路径、间距和已确认的容差验收。导入后核对未受影响的实铜及 DRC，再保存重开。

## DSN/SES 自动布线流程

FreeRouting 首次安装按[官方发布页](https://github.com/freerouting/freerouting/releases)和[官方服务说明](https://github.com/freerouting/freerouting/blob/master/docs/self-hosting.md)操作。启动后先核对本机服务。

1. 导出 DSN，核对规则来源与转换。保留实际提交的 DSN、对应的圆弧保护记录和服务任务号。规则无法确认时先补查。
2. 启动后按同一任务查询状态。取回原始 SES，核对任务身份、未通网络和违规统计。缺失统计列为待核。
3. 导入前核对板卡、输入来源和过孔孔径。保持原始 SES。已有圆弧保护记录必须来自本次实际导出和提交；来源不明或匹配不可靠时先核对。短段或规则检查拒绝后保留原文件。
4. 导入后按实际新增几何、网络、图层、原有保护对象和连通性验收。核对 DRC 并按范围保存重开。

## 命令索引

| 指令 | 什么时候用 | 做完检查什么 |
| --- | --- | --- |
| `pcb.nativeAutoRoute`、`pcb.nativeAutoRouteStart`、`pcb.nativeAutoRouteStatus`、`pcb.nativeAutoRouteLog`、`pcb.nativeAutoRouteStop` | 选用 EDA 原生布线 | 核对选网、任务终态及实际写回的连通性和 DRC。 |
| `pcb.exportDsn`、`pcb.autoRouteStart`、`pcb.autoRouteStatus`、`pcb.autoRouteGetResult`、`pcb.autoRouteStop`、`pcb.importAutoRouteSes` | 用 FreeRouting 提交、取回和导入 | 核对任务、原始 DSN/SES、规则、保护线路及导入结果。 |
| `pcb.kiRoutingInfo`、`pcb.kiRoutingInstall`、`pcb.exportKiRouting`、`pcb.kiRoutingList`、`pcb.kiRoutingStart`、`pcb.kiRoutingStatus`、`pcb.kiRoutingStop`、`pcb.kiRoutingGetResult`、`pcb.importKiRoutingResult` | 用 KiRouting 布线或恢复任务 | 核对同一任务和板卡，检查预检、未通网络及写后结果。 |
