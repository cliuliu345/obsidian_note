请直接在这台 Windows 电脑上完成 Obsidian Copilot 使用 Codex ACP 的配置和登录修复，不要只给我步骤。请自动识别实际路径并完成操作。

目标：

让 Obsidian 的 Copilot 插件使用官方
@agentclientprotocol/codex-acp Windows x64 适配器，
通过 v2rayN/Xray 的 HTTP 代理：

http://127.0.0.1:7897

所有修改必须限制在 Obsidian Copilot 的设备级配置、专用 Codex 文件夹和专用 Obsidian 启动快捷方式内。

严格要求：

- 不修改 Windows 全局代理。
- 不修改系统环境变量。
- 不修改 v2rayN 或 Xray 配置。
- 不修改其他软件。
- 不删除原配置。
- 不输出 auth.json、token、cookie、API key、邮箱或账号 ID。
- 修改任何配置前必须先备份。
- 如果遇到路径不同，自动识别并继续。
- 如果需要网页授权，打开登录页面后等待我完成授权；我回复“已完成”后再自动重新检查。
- 直接执行操作，不要只告诉我应该怎么做。

执行顺序：

一、定位环境

1. 找到 Obsidian.exe 的实际安装路径。
2. 找到当前打开的 Obsidian Vault 路径。
3. 找到当前 Vault 中的：

   .obsidian/plugins/copilot/data.json

4. 找到 Copilot 当前使用的设备 ID。
5. 检查 data.json 中是否存在：

   - agentMode
   - deviceProfiles
   - codex backend
   - providers 中的 Codex provider
   - custom model_provider 或 custom provider
   - 旧的 Codex binaryPath
   - 旧的 envOverrides

二、完全退出和备份

1. 完全退出 Obsidian。
2. 确认所有 Obsidian.exe 进程已经退出。
3. 为 data.json 创建带时间戳的备份，例如：

   data.json.backup-YYYYMMDD-HHMMSS-before-codex-fix

4. 不覆盖旧备份。

三、检查或安装 Codex ACP

1. 读取 Copilot 当前版本要求的 Codex ACP 版本。
2. 优先通过：

   http://127.0.0.1:7897

   下载官方或 Copilot 要求的：

   @agentclientprotocol/codex-acp

   Windows x64 适配器。

3. 如果本机已有正确版本，优先复用。
4. 不要下载来历不明的第三方修改版。
5. 将适配器放在专用目录，例如：

   %USERPROFILE%\.obsidian-copilot\codex\<version>\

6. 确认实际文件路径类似：

   codex-acp-v<version>-win32-x64\codex-acp.exe

7. 运行版本检查，记录真实版本号。
8. 不要把认证信息写入日志或最终报告。

四、创建独立 CODEX_HOME

1. 创建专用目录：

   %USERPROFILE%\.obsidian-copilot\codex-home

2. 如果系统已有 Codex 登录信息或自定义 model_provider：

   - 找到已有的 Codex auth.json；
   - 将 auth.json 复制到专用 CODEX_HOME；
   - 只复制认证文件和必要的 Codex 配置；
   - 不要删除原来的 Codex 配置；
   - 不要输出 auth.json 内容；
   - 不要把认证文件复制到 Vault 或 Git 仓库。

3. 确认专用 CODEX_HOME 下存在 auth.json，或者准备进行网页登录授权。

五、写入 Copilot 配置

在 data.json 中修改当前设备 ID 对应的 Codex profile。

如果当前设备 ID 不存在，创建它。
如果旧设备 ID 已存在，保留旧 profile，不要删除。

当前设备的 Codex 配置必须包含：

{
  "binaryPath": "<实际 codex-acp.exe 的绝对路径>",
  "binaryVersion": "<实际版本>",
  "binarySource": "custom",
  "envOverrides": {
    "HTTP_PROXY": "http://127.0.0.1:7897",
    "HTTPS_PROXY": "http://127.0.0.1:7897",
    "NO_PROXY": "localhost,127.0.0.1,::1",
    "CODEX_HOME": "<专用 CODEX_HOME 的绝对路径>"
  }
}

要求：

- binaryPath 必须是实际存在的 codex-acp.exe。
- binaryVersion 必须和适配器实际版本一致。
- binarySource 必须是 custom。
- 不能只改 binaryPath 而遗漏 envOverrides。
- 保留其他 Copilot 配置。
- 保留原有 providers、models、聊天记录和插件设置。

六、处理 Copilot UI 覆盖配置的问题

Copilot 的 UI Apply 操作可能会清空 envOverrides。

因此：

1. 如果需要在 Obsidian UI 中选择 “My own installation”，可以先完成 UI 选择。
2. 退出 Obsidian。
3. 再次备份 data.json。
4. 重新读取当前设备 profile。
5. 确认以下值仍然存在：

   - HTTP_PROXY
   - HTTPS_PROXY
   - NO_PROXY
   - CODEX_HOME
   - binaryPath
   - binaryVersion
   - binarySource

6. 如果 UI 清空了 envOverrides，重新写回。
7. 只有确认配置完整后才重启 Obsidian。

七、创建专用 Obsidian 启动方式

创建一个专用快捷方式，不修改系统全局代理。

快捷方式参数必须包含：

--proxy-server=http://127.0.0.1:7897

快捷方式可以放在：

%USERPROFILE%\Desktop\Obsidian (Copilot Proxy).lnk

不要修改原 Obsidian 快捷方式，除非必须，并且要先备份原快捷方式。

八、启动和验证

1. 通过专用快捷方式启动 Obsidian。
2. 确认 Obsidian 主进程参数包含：

   --proxy-server=http://127.0.0.1:7897

3. 在 Copilot 中确认 Codex 模型列表可以加载。
4. 确认不再显示：

   - Codex isn’t set up
   - Sign in required
   - Setup error

5. 如果显示需要登录，打开登录页面。
6. 等待我完成网页登录授权。
7. 我回复“已完成”后，自动继续检查。

九、底层登录验证

在专用环境下执行：

CODEX_HOME=<专用 CODEX_HOME>
HTTP_PROXY=http://127.0.0.1:7897
HTTPS_PROXY=http://127.0.0.1:7897
NO_PROXY=localhost,127.0.0.1,::1

运行：

codex.exe login status

确认输出类似：

Logged in using ChatGPT

然后启动：

codex.exe app-server --stdio

完成初始化后执行：

account/read

确认返回存在 account 对象，并且 account type 是 chatgpt。

注意：

如果直接对 codex-acp.exe 发送 account/read 返回 Method not found，不要立即判断登录失败。ACP 适配器可能不直接暴露 account/read，此时继续使用 codex app-server 的 account/read 验证。

同时完成：

1. ACP initialize 验证。
2. Codex login status 验证。
3. app-server account/read 验证。
4. 真实 Codex 请求验证。

十、代理连接验证

执行：

Test-NetConnection 127.0.0.1 -Port 7897

确认 TcpTestSucceeded 为 True。

然后启动一次真实的 Codex 请求，例如让 Codex 只回复：

OK

在请求运行期间检查 Codex 进程的 TCP 连接，确认存在：

RemoteAddress = 127.0.0.1
RemotePort = 7897

如果连接失败，检查：

- v2rayN 是否正在运行；
- 7897 是否是 HTTP 代理端口；
- Obsidian 配置中的 HTTP_PROXY 和 HTTPS_PROXY 是否完整；
- CODEX_HOME 是否传递给 ACP；
- 当前设备 ID 是否正确；
- Copilot UI 是否重新清空了 envOverrides。

十一、最终检查

再次确认：

- data.json 是合法 JSON；
- binaryPath 文件存在；
- binaryVersion 正确；
- binarySource 为 custom；
- 当前设备 profile 有完整 envOverrides；
- CODEX_HOME 存在；
- auth.json 存在或网页登录已完成；
- Obsidian 正在运行；
- Copilot 能加载 Codex 模型；
- 代理端口可连接；
- 真实 Codex 请求成功；
- 没有修改系统全局代理；
- 没有修改系统环境变量；
- 没有修改 v2rayN；
- 没有修改其他软件；
- 没有删除原配置。

最终只报告以下信息，不要输出任何认证内容：

1. Obsidian 安装路径。
2. 当前 Vault 路径。
3. Copilot data.json 路径。
4. codex-acp.exe 路径和版本。
5. CODEX_HOME 路径。
6. 登录状态。
7. app-server account/read 验证结果。
8. 代理连接验证结果。
9. 专用 Obsidian 快捷方式路径。
10. 最新 data.json 备份路径。
11. 是否发现并修复了设备 ID 或 envOverrides 被清空的问题。