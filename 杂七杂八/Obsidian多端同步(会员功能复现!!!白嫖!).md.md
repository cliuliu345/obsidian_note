包含Git插件安装以及启用配件设置的完整codex提示词!ctrl c+ctrl v+回车即可食用!!!
### 阶段 0：平台侧准备（从 0 开始只需做一次）

1. 在 **GitHub**（或国内用 **Gitee**）新建一个 **Private（私有）** 仓库（例如 `obsidian_note`），**不要**勾选初始化 README 或 `.gitignore`（保持空仓库）。
    
2. 复制仓库的 HTTPS 地址（例如 `[https://github.com/你的用户名/obsidian_note.git](https://github.com/你的用户名/obsidian_note.git)`）。
    
3. **跨系统提醒**：如果以后要接入 **macOS / Linux**，把提示词里的 `where.exe git` 换成 `which git`，并把 `.obsidian/plugins/obsidian-git/data.json` 加入 `.gitignore`（防止不同系统的 `gitPath` 互相覆盖）。
    
### 阶段 1：第一台电脑（从零初始化主库 + 安装插件）

在第一台已有笔记的电脑上打开 Codex，替换开头的 4 项信息后直接发送：
Plaintext
```
请帮我在当前电脑上，把我的 Obsidian 笔记库初始化为 Git 自动同步仓库，并自动下载、安装、配置好 Obsidian Git 插件（实现每 5 分钟自动拉取、提交并推送）。请直接执行命令行操作，不要使用任何 UI 自动化或尝试控制 Obsidian 窗口。

【基础信息】
- 操作系统：Windows（如是 macOS/Linux 请改这里）
- 笔记库路径：C:\你的\笔记库\路径
- 远程仓库地址：https://github.com/你的用户名/仓库名.git
- Git 用户名与邮箱：你的用户名 / 你的邮箱@users.noreply.github.com

请按顺序执行：
1. 检查 Git 环境：
   - 运行 `where.exe git`（macOS/Linux 用 `which git`）获取 `git.exe` 完整路径和版本。
   - 检查 `git config --global user.name` 和 `user.email`，未设置则填入上述信息。
   - 执行 `git config --global core.quotepath false` 确保中文路径正常，并确认系统凭证管理器（credential.helper）已启用。
2. 初始化仓库与 `.gitignore`：
   - 进入笔记库根目录，执行 `git init -b main`。
   - 创建 `.gitignore`，仅忽略：
     .obsidian/workspace.json
     .obsidian/workspace-mobile.json
     .trash/
     .DS_Store
     Thumbs.db
     desktop.ini
   - 确保不要忽略 `.obsidian/plugins/` 和 `.obsidian/community-plugins.json`。
3. 自动下载、安装并启用 Obsidian Git 插件：
   - 确保 `.obsidian/plugins/obsidian-git/` 目录存在。
   - 从 GitHub 仓库 `Vinzent03/obsidian-git` 的最新 Release 下载 `main.js`、`manifest.json`、`styles.css`，放入 `.obsidian/plugins/obsidian-git/`。
   - 检查 `.obsidian/community-plugins.json`（不存在则创建为 `[]`），将 `"obsidian-git"` 加入数组以启用该插件。
4. 写入插件配置 `.obsidian/plugins/obsidian-git/data.json`（所有字段必须位于 JSON 根对象下，禁止嵌套在 settings 中）：
   - `"gitPath"`：填入第 1 步查到的本机完整 git 路径
   - `"autoSaveInterval": 5`
   - `"autoPullInterval": 5`
   - `"autoPullOnBoot": true`
   - `"pullBeforePush": true`
   - `"disablePopups": false`
   - `"differentIntervalCommitAndPush": false`
5. 关联远程并首次推送：
   - 关联 `origin` 为上述远程仓库地址。
   - 执行 `git add -A`、`git commit -m "Initial Obsidian vault with Git plugin"` 和 `git push -u origin main`。
   - 如果需要 GitHub 登录授权，请暂停并提示我完成登录。
6. 完成后汇报：Git 路径、插件版本号、远程仓库地址、最新 commit hash、以及是否需要我手动彻底重启 Obsidian。不要删除任何笔记，不要修改系统全局代理。
```
### 阶段 2：第 2 台 / 新增任意一台新电脑（克隆仓库 + 自动装插件）

以后每增加一台新电脑（第 2 台、第 3 台、重装系统后的电脑，哪怕 Obsidian 里还没装任何插件），直接在新电脑的 Codex 发这段：
Plaintext
```
请帮我在这台新电脑上接入我已有的 Obsidian Git 笔记库，自动安装并启用 Obsidian Git 插件，确保具备“每 5 分钟自动拉取、提交并推送”的能力。请直接执行命令行操作，不要使用任何 UI 自动化或尝试控制 Obsidian 窗口。

【基础信息】
- 操作系统：Windows（如是 macOS/Linux 请改这里）
- 计划存放路径：C:\新电脑\笔记存放\路径
- 远程仓库地址：https://github.com/你的用户名/仓库名.git
- Git 用户名与邮箱：你的用户名 / 你的邮箱@users.noreply.github.com

请按顺序执行：
1. 检查本机 Git 环境：
   - 运行 `where.exe git`（macOS/Linux 用 `which git`）获取本机 git 完整路径和版本。
   - 配置全局 `user.name`、`user.email`、`core.quotepath false`，并确认凭证管理器（credential.helper）已启用。
2. 克隆仓库：
   - 如果目标路径不存在或为空，执行 `git clone <远程仓库地址> "<计划存放路径>"`。
   - 如果目标路径已有文件，请先暂停并列出文件，禁止覆盖。
   - 如弹出 GitHub 登录认证，请提示我完成登录。
3. 检查并自动安装/补全 Obsidian Git 插件：
   - 检查 `.obsidian/plugins/obsidian-git/` 下是否完整存在 `main.js`、`manifest.json`、`styles.css`。
   - 如果目录不存在或任意文件缺失，自动从 GitHub 仓库 `Vinzent03/obsidian-git` 的最新 Release 下载这三个文件并放入 `.obsidian/plugins/obsidian-git/`。
   - 检查 `.obsidian/community-plugins.json`（不存在则创建为 `[]`），确保数组中包含 `"obsidian-git"`。
4. 修正本机插件配置 `.obsidian/plugins/obsidian-git/data.json`：
   - 修改前先对原 `data.json` 做带时间戳的备份（如原文件存在）。
   - 确保所有配置字段位于 JSON 根对象下（禁止嵌套在 settings 中），并写入/修正以下字段：
     - `"gitPath"`：更新为本机实际的 git 完整路径
     - `"autoSaveInterval": 5`
     - `"autoPullInterval": 5`
     - `"autoPullOnBoot": true`
     - `"pullBeforePush": true`
     - `"disablePopups": false`
     - `"differentIntervalCommitAndPush": false`
5. 连通性验证：
   - 执行 `git fetch origin`、`git status --short --branch` 和 `git push --dry-run origin main`，确认读写权限均正常。
6. 完成后报告：笔记库完整路径、本机 git 路径、Obsidian Git 插件版本、最新提交 hash、以及验证结果。我会直接用 Obsidian 打开该文件夹。不要删除任何笔记，不要修改系统全局代理。
```
### 阶段 3：日常体检 / 同步失灵时的排错提示词（含插件缺失自动补装）

以后如果发现某台电脑没同步、右下角显示 `Uninitialized`、或者插件被误删/配置被改坏，直接把下面这段发给那台电脑的 Codex：
Plaintext
```
请检查并修复当前电脑上 Obsidian Vault 的 Obsidian Git 自动同步能力（目标：每 5 分钟自动拉取、提交并推送）。请直接执行命令行操作，不要使用任何 UI 自动化或尝试控制 Obsidian 窗口。

1. 定位当前 Obsidian Vault 根目录，确认 `.git` 就在根目录下，且远程 `origin` 指向正确的 GitHub/Gitee 仓库。
2. 运行 `where.exe git`（macOS/Linux 用 `which git`）确认 git 完整路径，检查 `credential.helper` 是否正常。
3. 检查并补全 Obsidian Git 插件：
   - 检查 `.obsidian/plugins/obsidian-git/` 下 `main.js`、`manifest.json`、`styles.css` 是否齐全；如有缺失，自动从 GitHub `Vinzent03/obsidian-git` 最新 Release 下载补全。
   - 检查 `.obsidian/community-plugins.json`（无则创建），确保包含 `"obsidian-git"`，并确认 `.gitignore` 没有误忽略 `.obsidian/plugins/`。
4. 检查并修复 `.obsidian/plugins/obsidian-git/data.json`（修改前先带时间戳备份）：
   - 确认所有配置位于 JSON 根对象（无 settings 嵌套）。
   - 确认 `gitPath` 为本机有效路径，且 `autoSaveInterval: 5`、`autoPullInterval: 5`、`autoPullOnBoot: true`、`pullBeforePush: true`、`differentIntervalCommitAndPush: false`、`disablePopups: false`。
5. 执行 `git fetch origin`、`git status --short --branch`、`git push --dry-run origin main` 验证网络、分支与认证状态；如有合并冲突或认证报错，直接输出完整报错信息。
6. 汇总报告：Vault 路径、git 路径、插件版本、插件配置是否合规、远程同步状态、以及是否需要我手动彻底退出并重启 Obsidian。不要删除笔记，不要修改系统全局代理。
```
### 新电脑首次打开 Obsidian 必做的一步（唯一需要手动点一下）

刚装好的 Obsidian 默认开启了**安全模式（Restricted mode）**，会拦截所有第三方插件运行。

等 Codex 跑完阶段 2 后，你用 Obsidian 打开克隆下来的文件夹时：

- 如果弹出提示问是否信任作者并启用社区插件，直接点 **信任并启用**；
    
- 或者手动进入左下角 **设置 → 第三方插件 → 关闭安全模式**，确认 **Git** 开关已打开，然后彻底关闭并重启一次 Obsidian 即可。