# SJTU Schedule

本地优先的 Windows 日历应用，使用 Tauri 2、React、TypeScript、Rust 和 SQLite。包含个人日程及重复事件、周/月日历、每月 DDL 总览、Canvas 作业缓存、SJTU 课程缓存、桌面 Widget 和系统托盘。

## 应用预览

![SJTU Schedule 周视图，展示课程表和 Canvas 作业](assets/image.png)

![日历下方的 Canvas 作业截止列表](assets/image-canvas-task.png)

## 下载 Windows 版本

从 [GitHub Releases](https://github.com/S1mpleWind/sjtu-calendar/releases/latest) 下载最新的 x64 Windows 安装包。

## Windows 开发环境

- Windows 10/11 x64、Node.js 22、pnpm 10
- Rust stable `x86_64-pc-windows-msvc`
- Visual Studio 2022 Build Tools（Desktop development with C++）和 Windows SDK
- Microsoft Edge WebView2 Runtime

已使用 Windows 10 Pro build 26200、Node `v22.20.0`、pnpm `10.12.1`、Rust `1.98.1`、Visual Studio Build Tools `17.14.37628.2`、Windows SDK `10.0.26100.0`、WebView2 Runtime `155.0.4283.62` 开发。

## 安装与启动

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm tauri dev
```

桌面数据保存在 Tauri `app_data_dir` 的 SQLite 数据库中，并由 Rust 迁移升级。日程、已缓存 Canvas 作业及已缓存课表都可以离线读取。

桌面 Widget 提供紧凑的半透明窗口：启动后 Widget 显示、主窗口留在系统托盘中，可从 Widget 唤醒主程序。两者读取同一份本地缓存；关闭窗口会将应用保留在托盘。此功能包含在 v1.0.0 Windows 版本中。

应用使用单实例启动保护。已有进程在托盘运行时，再次打开会显示并聚焦原有主窗口（最小化时先恢复），不会再创建一个托盘实例。

点击左侧「DDL 总览」可按月查看每天的截止事项：红色表示当天有未完成项目，黄色表示当天全部完成，灰色表示没有 DDL。点击日期展开当天清单并勾选完成，可用顶部箭头切换月份。

「每日清单」下方的「长期清单」支持手动添加不限定日期的事项。勾选完成后自动归档，点击「归档」查看已完成事项和归档日期，取消勾选可恢复。长期清单保存在本地数据库中，切换月份、重启和备份恢复时都会保留。

长期事项支持备注：添加时展开「添加备注」，已有或归档事项点击「添加备注 / 编辑备注」后保存，最多 4000 字。从 DDL 总览新建的个人日程默认纳入总览；保存错误会直接显示在编辑弹窗内，并保留已填写的内容。

总览自动统计 Canvas 作业（本地勾选完成或 Canvas 已提交/已评分均算完成）。自定义日程可在编辑器勾选「纳入 DDL 总览」，按开始日期归类；重复日程每次独立完成。已有的本地「截止事项」会在数据库升级时自动纳入，也可取消勾选。

## 每周 Todo

侧边栏「每周 Todo」按所选显示时区、周一至周日组织任务。本周置顶并默认展开，历史周向下排列且默认折叠，点击日期可展开。每周右侧的「＋」可添加任务，再次点击或按 Esc 收起添加框。单击任务标题展开详情，双击标题原位修改（Enter 或移开焦点保存，Esc 取消）；详情输入区根据文字自动调整高度，输入停止后或移开焦点时自动保存，勾选可标记完成。

进入新一周时，自动复制上周未完成的任务及详情；若几周未打开，会补齐这些周的延续记录。各周任务独立保存，修改历史周不会回写已经延续到本周的任务。页面保持打开时每分钟检查跨周，重新进入或窗口获得焦点时也会更新。任务保存在本地 SQLite 中，随数据库备份和恢复保留。

## 检查与 Windows 打包

```powershell
pnpm lint
pnpm test
pnpm build
Push-Location src-tauri
cargo fmt --check
cargo test
Pop-Location
pnpm tauri build
```

Windows 安装包由 `src-tauri/tauri.conf.json` 的 Tauri bundle targets 配置生成。实际产物路径和本机打包结果记录在 `docs/development-log.md`。

## 连接数据源

- **Canvas**：在“设置 → Canvas 同步”选择交大 Canvas 实例并输入个人访问令牌；应用先安全保存，再用“测试连接”验证。Token 仅保存在 Windows Credential Manager。
- **SJTU 教务**：选择本科或研究生后打开独立交大登录窗口，由用户本人完成 SSO/MFA。回到主窗口保存会话，填写学年、学期、首周周一与教学周数，再刷新课表。Cookie 保存在 Windows Credential Manager。状态说明和手工验证步骤见 [`docs/integration-sjtu.md`](docs/integration-sjtu.md)；当前接口仍是源码审计状态，尚无真实账户验证。

不要把密码、SSO Cookie 或 Canvas Token 发到聊天、提交到 Git 或存入 SQLite。账户验证失败时，应用保留旧缓存并显示错误。

## 数据备份

设置中的“数据备份与恢复”可导出本地 SQLite 数据库备份文件，并从备份恢复日程和同步缓存。备份包含个人数据及远端缓存，不含保存在 Windows Credential Manager 的 Token/Cookie；恢复后需要重新验证外部账户连接。请将备份文件保存在受信任的位置。

## 项目资料

- [`docs/architecture.md`](docs/architecture.md)：模块和数据流
- [`docs/data-model.md`](docs/data-model.md)：SQLite schema 与迁移
- [`docs/known-limitations.md`](docs/known-limitations.md)：尚未验证的行为
- [`docs/operations.md`](docs/operations.md)：登录、备份与恢复指南
- [`docs/acceptance-tests.md`](docs/acceptance-tests.md)：阶段验收清单
- [`docs/development-log.md`](docs/development-log.md)：工具链、测试和 Git SHA
- [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md)：直接依赖许可证清单

`references/` 中的两个克隆仓库只读并由 Git ignore。SJTU-Course-Block 未找到许可证文件，本项目只审计其行为，没有复制其实现。
