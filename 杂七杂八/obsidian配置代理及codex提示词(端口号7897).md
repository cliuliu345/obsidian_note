请直接在这台 Windows 电脑上完成配置，不要只给步骤。  
  
目标：让 Obsidian 的 Copilot 插件安装并使用 Codex，代理使用 v2rayN Xray 的 HTTP 代理 127.0.0.1:7897。  
  
要求：  
1. 找到 Obsidian 安装路径和当前 Vault 路径。  
2. 找到 `.obsidian/plugins/copilot/data.json`。  
3. 先完全退出 Obsidian，并备份 data.json。  
4. 安装或下载官方 ``@agentclientprotocol/codex-acp`` Windows x64 适配器，版本使用 Copilot 当前要求的版本。优先通过 `http://127.0.0.1:7897` 下载。  
5. 配置 Copilot 的 Codex 后端，设置：  
- binaryPath 为实际的 codex-acp.exe  
- binarySource 为 custom  
- binaryVersion 为实际版本  
- HTTP_PROXY=http://127.0.0.1:7897  
- HTTPS_PROXY=http://127.0.0.1:7897  
- NO_PROXY=localhost,127.0.0.1,::1  
6. 如果系统已有 Codex 自定义 model_provider 或 custom provider，创建独立的 CODEX_HOME，复制已有 auth.json 到该目录，避免 Copilot 登录检查返回 account:null。  
7. 只修改 Copilot 的设备级配置，不修改 Windows 全局代理、系统环境变量、v2rayN 配置或其他程序端口。  
8. 通过 Obsidian 启动参数或专用快捷方式确保 Obsidian 使用 127.0.0.1:7897。  
9. 重启 Obsidian。  
10. 启动 Codex ACP，执行 account/read 检查登录状态，并确认 Codex 进程连接 127.0.0.1:7897。  
11. 如果需要网页授权，打开登录页面并等待我完成授权，然后自动重新检查。  
12. 最后报告：  
- Obsidian 路径  
- Copilot 配置路径  
- codex-acp.exe 路径和版本  
- CODEX_HOME 路径  
- 登录状态  
- 代理连接验证结果  
- 配置备份路径  
  
遇到路径不同请自动识别并继续。不要删除原配置，不要修改其他软件。