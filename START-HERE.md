# 风口接力 · 三关版

解压整个目录，在近期 Edge 或 Chrome 中打开 [index.html](index.html)。无需联网或安装游戏引擎。三关均可直接选择，没有解锁限制。

| 行动 | 目标 | 时间 |
|---|---|---|
| [01 赤石峡谷](reference/index.html) | 双车护送，两塔各驻守 3 秒，再从东侧出口离开 | 90 秒 |
| [02 霜桥双闸](challenge/index.html?mission=ice) | 双车分兵，同时占据 A 和任意一块闸板。两座桥只能开一座 | 75 秒 |
| [03 熔炉回响](challenge/index.html?mission=forge) | 调度电池和护盾，让维修车利用热浪同步两塔 | 80 秒 |

**标准验收**仍从 [README.md](README.md) 和 [brief.md](brief.md) 开始。起始工程、原图、参考成品、规则和原有测试均未改动。在根目录使用 Node.js 22 运行 `node check.cjs` 即可核对原题。

后两关属于额外挑战，新增规则与原题评分分开。解题者无须实现挑战关。另见[挑战玩法、复现路线和来源](challenge/README.md)。执行 `node challenge/check.cjs` 单独复查新关。执行 `node verify-all.cjs` 可核对原版文件并顺序运行两套测试。三条命令均无安装步骤。

如果只想玩，选好一关后即可操作。挑战关默认暂停，可以先布令。开局后可用空格暂停或恢复，用句号逐步检查。点击重看本局会按原有指令重跑，计时与画面刷新率分离。
