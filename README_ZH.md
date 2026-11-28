# AI Command Engine AI 配套包

[English](README.md)

## 本次 AI 指导与检查更新

本次包含独立中英技能2026.11.28.1和通用AI配套插件0.1.1，内嵌技能版本均为2026.11.28.1。共用文件逐字节一致；便携包的两个技能入口额外加入包内协作规则链接及说明。

同步了按任务读取的顺序和阶段命令索引，补充PCB开画前规则、逐区DFM、把全板器件作为本区摆件碰撞背景，以及可选自动布线。四层外2oz、内1oz是特定工艺的配置示例，不是所有板的默认方案。历史独立空白板验证过主动选择、应用及保存重开；新板仍按实际工艺选方案。

### EDA 兼容边界

当前公开EDA下载是[0.21.22](https://github.com/quhuii-lgtm/easyeda-aicommand/releases/tag/v0.21.22)。本机0.21.23候选不随本次发布。更新AI文件不会升级EDA扩展，也不会使候选接口在公开0.21.22中可用。

对照的0.21.23候选增加了按位号核对BOM／贴片坐标封装，以及Gerber清除极性几何上下界修正；公开0.21.22未包含这两项。资料中提到的drillTargets、minimumSilkDrillGapMm、pcb.lookupDfmCoordinate、pcb.repairViaEndpoint，在本轮对照的两个安装包中均未确认实现，不能承诺安装候选即可使用。每个依赖步骤先核对实际实例帮助和返回覆盖；不支持或未证实的检查保持未完成，不能记为通过，只继续不依赖它的已授权工作。

### 安装与验证范围

先安装现有EDA扩展，再在两个AI包中二选一。独立技能：复制完整ai-command-engine目录到客户端技能位置。便携插件：解压并按客户端支持的本地插件机制导入；只支持技能的客户端可导入包内skills目录。保留既有指令和个人设置。

在EDA所在电脑准备Node.js >=20.17.0；独立包在ai-command-engine/、便携包在skills/ai-command-engine/运行npm ci --omit=dev。让AI先读入口和连接指南，后台启动代理，再只读核对实例与目标工程后绘图。本轮不更改全局设置或正在运行的共享桥接。

原理图／PCB阶段回归、离线核包和本地链接检查与宿主验收分开。便携包未做Codex、Claude、Kimi、OpenCode实机安装验证。本次不代表整板DRC或制造通过，也不发布.eext或改动市场提交。

## Downloads / 下载

- [Standalone ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.28.1/ai-command-engine-skill_v2026.11.28.1_en-zh.zip)
- [Portable ZIP](https://github.com/quhuii-lgtm/easyeda-aicommand-skill/releases/download/v2026.11.28.1/ai-command-engine-companion_v0.1.1_portable.zip)
