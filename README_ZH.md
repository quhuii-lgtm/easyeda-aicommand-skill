# AI Command Engine 技能

[English](README.md)

## 本次技能说明更新

独立中英文技能 **2026.11.30.1** 在2026.11.28.1基础上更新说明。明确项目管理与EDA执行的交接：项目管理负责需求、批准范围和参数、进度、记录及阶段验收；本技能负责EDA操作、技术检查、报告、保存读回与恢复。

新绘图页或整页交付须逐页提供整页报告；普通局部修改按原指南核对受影响范围，不能据此宣称整页通过。原有审批、技术验收、制造检查和实物验证要求保留。本次未改变操作脚本或运行依赖。

本次只提供完整独立技能，不捆绑项目管理技能。可选的[便携配套插件0.1.1](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/tag/v2026.11.28.1)保留上一版，内嵌技能2026.11.28.1，未包含本轮说明更新。

## 安装与使用

1. 下载[完整中英文技能ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.30.1/ai-command-engine-skill_v2026.11.30.1_en-zh.zip)，将完整 `ai-command-engine/` 目录放入AI客户端的技能目录。保留参考、脚本、示例、依赖文件、版本文件和许可证。升级前备份原目录，保留个人指令和设置。
2. 在EDA所在电脑准备Node.js >=20.17.0，在技能根目录运行 `npm ci --omit=dev`。
3. 让AI先读入口与连接指南，后台启动代理，使用返回的实际地址只读核对实例及目标工程后再操作。安装技能不等于授权任意修改工程。
4. EDA扩展从[插件仓库](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22)单独安装并允许外部交互。更新技能不会升级EDA扩展。

可用命令以实际实例的 `__help` 和返回覆盖为准。不支持或未完成的检查保持未完成；命令成功不代表阶段、整板、制造或实物验收通过。可沿用兼容代理及原用户数据，本次发布不会重启共享桥接。

## EDA兼容说明（2026-11-28核对记录）

当前公开EDA下载是[0.21.22](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22)。本机0.21.23候选不随本次发布。更新AI文件不会升级EDA扩展，也不会使候选接口在公开0.21.22中可用。

对照的0.21.23候选增加了按位号核对BOM／贴片坐标封装，以及Gerber清除极性几何上下界修正；公开0.21.22未包含这两项。资料中提到的drillTargets、minimumSilkDrillGapMm、pcb.lookupDfmCoordinate、pcb.repairViaEndpoint，在本轮对照的两个安装包中均未确认实现，不能承诺安装候选即可使用。每个依赖步骤先核对实际实例帮助和返回覆盖；不支持或未证实的检查保持未完成，不能记为通过，只继续不依赖它的已授权工作。

## 核对范围

已核对包完整性、内部链接、原操作要求保留及项目/操作技能交接。本轮说明发布没有新增EDA宿主、干净机器安装、布线或制造验收。
