请直接在这台 Windows 电脑上完成 Obsidian Copilot + Codex ACP 配置，不要只给步骤。遇到路径不同请自动识别并继续。

目标：
- Obsidian Copilot 使用 Codex
- 代理使用 v2rayN Xray HTTP 代理：http://127.0.0.1:7897
- 只修改 Obsidian/Copilot 设备级配置
- 不修改 Windows 全局代理、系统环境变量、v2rayN 配置、其他软件配置或端口

请按以下流程执行：

1. 自动找到：
   - Obsidian.exe 安装路径
   - 当前打开的 Vault 路径
   - Vault 下的 .obsidian/plugins/copilot/data.json
   - Copilot manifest.json 和 main.js
   - 当前 Obsidian 设备 ID。必须读取当前设备 ID，并把配置写入当前设备 ID 对应的 deviceProfiles；不能只修改旧设备 ID。

2. 完全退出 Obsidian：
   - 关闭所有 Obsidian 进程并确认已退出。
   - 在修改前备份 data.json，备份文件名包含时间戳。
   - 不删除原配置。

3. 确定 Copilot 当前要求的 Codex ACP 版本：
   - 从 Copilot 当前插件代码或托管版本信息读取最低兼容版本和当前固定版本。
   - 优先使用 Copilot 当前固定版本。
   - 下载官方 Windows x64 的 @agentclientprotocol/codex-acp 适配器。
   - 优先通过 http://127.0.0.1:7897 下载。
   - 校验发布清单和 SHA-256。
   - 安装到用户级目录，例如：
     %USERPROFILE%\.obsidian-copilot\codex\<version>\
   - 确认 codex-acp.exe --version 输出与配置版本一致。

4. 创建独立 CODEX_HOME：
   - 目录使用：
     %USERPROFILE%\.obsidian-copilot\codex-home
   - 如果系统已有 Codex 自定义 model_provider、custom provider 或 ~/.codex/config.toml：
     - 必须使用独立 CODEX_HOME，不能直接复用系统 CODEX_HOME。
     - 如果存在现有 auth.json，只复制 auth.json 到独立 CODEX_HOME。
     - 不要复制含 custom model_provider 的 config.toml。
   - 如果没有 auth.json，保留独立目录并在后续执行网页登录。

5. 修改 Copilot data.json：
   当前设备对应的 Codex 配置必须设置为：

   binaryPath = 实际的 codex-acp.exe 完整路径
   binarySource = "custom"
   binaryVersion = 实际版本
   envOverrides.HTTP_PROXY = "http://127.0.0.1:7897"
   envOverrides.HTTPS_PROXY = "http://127.0.0.1:7897"
   envOverrides.NO_PROXY = "localhost,127.0.0.1,::1"
   envOverrides.CODEX_HOME = 独立 CODEX_HOME 路径

   同时：
   - activeBackend 设置为 "codex"
   - 保留已有 OpenCode、Claude、模型和其他配置
   - 如果 data.json 中存在旧 deviceProfiles，保留它们；另外把相同 Codex 配置写入当前设备 ID
   - 不要覆盖或删除原配置

6. 创建专用快捷方式，例如：
   桌面\Obsidian (Copilot Proxy).lnk

   快捷方式目标：
   Obsidian.exe

   启动参数：
   --proxy-server=http://127.0.0.1:7897

   不修改原 Obsidian 快捷方式也可以，但必须用专用快捷方式或启动参数启动 Obsidian。

7. 启动 Obsidian 并确认：
   - 当前 Vault 正确打开
   - Copilot 插件已加载
   - Codex 后端显示为已配置
   - 界面不能再显示“Codex isn't set up on this machine yet”

8. 启动 Codex ACP 做协议检查：
   - 使用实际配置的 codex-acp.exe
   - 使用 app-server 模式
   - 设置独立 CODEX_HOME 和上述代理环境
   - 执行 initialize
   - 执行 account/read 检查登录状态
   - 如果该 ACP 版本不支持 account/read，则执行它提供的等价 auth/status，并明确记录结果
   - 确认 Codex 进程或其运行时连接到 127.0.0.1:7897

9. 如果需要网页授权：
   - 自动打开 Codex 登录页面
   - 停下来让我完成授权
   - 我回复“已完成”后，自动重新执行登录检查和代理检查
   - 不要把 token、auth.json 内容或密钥输出到聊天中

10. 最后报告：
   - Obsidian.exe 路径
   - 当前 Vault 路径
   - Copilot data.json 路径
   - 当前设备 ID
   - codex-acp.exe 路径
   - ACP 版本
   - 独立 CODEX_HOME 路径
   - 登录状态
   - account/read 或 auth/status 检查结果
   - 代理 TCP 连接验证结果
   - Obsidian 启动参数
   - data.json 备份路径
   - 是否修改过 Windows 全局代理、系统环境变量、v2rayN 或其他软件；应明确说明没有修改