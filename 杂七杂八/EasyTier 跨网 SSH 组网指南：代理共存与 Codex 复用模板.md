### 一、 6 条核心经验

- **跨校区优先选国内中继组网，别死磕 Tailscale：** 高校内网普遍拦截 UDP 打洞，Tailscale 打洞失败只能绕道香港等海外 DERP（延迟飙到近 1000ms 且频断）；换成 EasyTier 走国内公共中继，延迟直接压到 50ms 左右且 0 丢包，SSH 和 VS Code 都很稳。
    
- **系统代理不冲突，服务端 TUN 必须加排除路由：** 客户端只开「系统代理（未开 TUN）」时，与 EasyTier 天然共存，不影响用国外 AI；但服务端如果开了 Mihomo/Clash 的 TUN 模式，必须把 EasyTier 虚拟网段（如 `10.144.144.0/24`）和中继节点 IP 加进 `route-exclude-address` 直连放行，否则流量会被劫持。
    
- **官方示例域名可能失效，必须实测双节点容灾：** `public.easytier.top` 这类文档示例域名可能出现 `NXDomain`，以后配服务端必须让 Codex 用公共 DNS 校验，并实测挑出 **2 个在线、低延迟、0 丢包的国内 TCP 公共节点**互为备份。
    
- **先查清真实 SSH 端口和端口占用，不要盲填 22：** 实验室服务器经常改过默认 SSH 端口（比如这次是 `50122`），配置前先用 `ss -tlnp | grep sshd` 查清真实端口；同时排查服务器上有没有残留的旧服务占端口，且全程保留 Tailscale 和 SSH 当兜底通道。
    
- **免密密钥别乱抄其他节点：** 千万别把不相关 SSH 配置里的 `IdentityFile` 和 `IdentitiesOnly yes` 直接复制过来，否则会锁死错误私钥导致反复要密码；测试免密务必加 `-o BatchMode=yes` 防止 Codex 卡死。
    
- **先服务端、后客户端，客户端配开机自启：** 必须等服务端拿到可用中继节点和真实 SSH 端口后再配客户端；客户端测通后顺手装成系统后台服务，重启电脑也能自动连好。
    

### 二、以后复用给 Codex 的完整提示词模板

> **使用说明：**
> 
>   
> 
> - **如果只是给现有服务器再加一台新电脑：** 跳过模板一，直接用**模板二**，把客户端 IP 顺延改掉即可（如 `10.144.144.3`、`10.144.144.4`，不要和已有设备重复）。
>     
> - **如果是配一台全新服务器：** 先跑**模板一**，拿到 Codex 输出的真实中继 `-p` 参数和 SSH 端口后，再填进**模板二**。
>     

#### 模板一：服务端配置（发给本机连着服务器的 Codex，或直接发给服务器 Codex）

复制前只需替换尖括号 `<...>` 里的 4 处信息：

  

Plaintext

```
请通过 SSH 远程登录我的 Linux 服务器（目标：<用户名>@<服务器当前IP或SSH别名>），帮我部署 EasyTier 组网用于跨网稳定 SSH 连接。

硬性约束：
- 不要修改我本机的任何网络或代理设置。
- 绝对不要停止或卸载服务器现有的 SSH 和 Tailscale 服务（保留作兜底通道）。
- 所有 SSH/sudo 自动化测试先加 -o BatchMode=yes，如果需要输入密码请立即暂停并提示我，不要卡死。

请按以下步骤执行：
1. 环境与端口预检：
   - 检查服务器架构（uname -m）、发行版，以及是否已有旧的 easytier 服务或端口（11010/11011）冲突；如有旧残留实例，停用但保留原文件，确保新服务监听独立端口（默认 11010）。
   - 运行 sudo ss -tlnp | grep sshd（或 sshd -T），查出服务器真实的 SSH 监听端口和监听地址（确认已覆盖 0.0.0.0 或虚拟网卡网段）。
2. 安装 EasyTier：
   - 从 GitHub EasyTier/EasyTier Releases 下载对应架构最新版本的 easytier-core 和 easytier-cli，安装到 /usr/local/bin/ 并赋权。
3. 筛选 2 个实测可用的国内公共中继节点（不要盲目信任文档里的示例域名）：
   - 先测试 public.easytier.top 能否通过阿里 DNS（223.5.5.5）正常解析出有效 A 记录；若返回 NXDomain，则查询当前 EasyTier 社区公开的在线国内节点列表。
   - 在服务器上通过物理出口直连测试，挑出 2 个位于中国大陆、支持 TCP、延迟低且 0 丢包的节点作为双节点备份。
4. 处理服务端代理 TUN 冲突：
   - 检查服务器是否运行了代理软件的 TUN 模式（如 Mihomo/Clash/sing-box，检查 ip route 与 ip link）。
   - 如果开启了 TUN，在代理配置中将虚拟网段 10.144.144.0/24 以及上述 2 个中继节点 IP/域名加入 TUN 排除路由（route-exclude-address）和直连规则并重载代理，确保不中断当前 SSH。
5. 配置并启动 systemd 服务：
   - 创建并启用 easytier.service（开机自启、异常自动重启），启动参数：
     /usr/local/bin/easytier-core -i 10.144.144.1 --network-name <自定义英文数字房间名> --network-secret <高强度随机密码> -p tcp://<节点1:端口> -p tcp://<节点2:端口>
   - 如防火墙（ufw/firewalld）已开启，放行 11010 的 TCP/UDP 端口。
6. 验收并汇总输出给我：
   - 确认 systemctl status easytier 为 active、虚拟网卡已拿到 10.144.144.1、ip route get 确认中继和虚拟网段未走代理 TUN、easytier-cli peer 已连上 2 个中继节点且无报错。
   - 最后单独列出以下信息，方便我直接填进客户端模板：
     1) 服务器真实 SSH 端口
     2) 完整可用的 -p 参数（-p tcp://... -p tcp://...）
```

#### 模板二：客户端配置（发给对方电脑上的 Codex）

把模板一跑完给出的**真实 SSH 端口**和 **`-p` 参数**填进去，并分配一个未占用的客户端 IP（如 `10.144.144.3`）：

  

Plaintext

```
请帮我在这台电脑上配置 EasyTier 组网、SSH 快捷连接及永久免密登录，用于稳定连接远程服务器（虚拟 IP 为 10.144.144.1）。

硬性约束：
- 本机开启了系统代理用于访问国外 AI（未开 TUN 模式），请绝对不要关闭、重启或修改本机现有的代理软件和系统代理设置。
- 保留 ~/.ssh/config 中原有其他节点不动；所有 SSH 测试必须加 -o BatchMode=yes，避免等待密码卡死。

请按以下步骤执行：
1. 安装并启动 EasyTier：
   - 检查当前操作系统（Windows / macOS）和 CPU 架构，下载对应版本的 easytier-core 和 easytier-cli。
   - 使用以下参数启动（并同时生成注册为系统开机自启服务的脚本，需要管理员权限时提示我）：
     easytier-core -i <分配给这台电脑的IP，如10.144.144.3> --network-name <与服务端一致的房间名> --network-secret <与服务端一致的密码> <服务端验收通过的完整 -p 参数>
2. 配置 SSH 节点：
   - 在 ~/.ssh/config 末尾追加以下配置（不要盲目复制其他不相关节点的 IdentityFile 或 IdentitiesOnly）：
     Host <自定义别名，如lab-et>
         HostName 10.144.144.1
         User <服务器用户名>
         Port <服务端查出的真实SSH端口>
         ServerAliveInterval 30
         ServerAliveCountMax 3
         TCPKeepAlive yes
3. 排查并配置永久免密登录：
   - 扫描 ~/.ssh/ 下的现有私钥，逐一用 ssh -o BatchMode=yes -o IdentitiesOnly=yes -i <私钥> <自定义别名> "echo ok" 测试。
   - 如果已有可用私钥，直接将其写入该节点的 IdentityFile 并保留 IdentitiesOnly yes。
   - 如果都无法免密，使用或新建一把无密码短语的 ed25519 密钥写入配置，并生成一条单行终端命令发给我（将 .pub 公钥追加写入服务器 ~/.ssh/authorized_keys 并修正 700/600 权限），让我运行并输入最后一次密码即可。
4. 验收并汇报结果：
   - 运行 easytier-cli peer 查看 10.144.144.1 是否在线、连接方式（p2p/relay）和延迟。
   - 对 10.144.144.1 执行 4 次 ping，汇报平均延迟与丢包率。
   - 测试 10.144.144.1:<真实SSH端口> 的 TCP 连通性，并确认本机系统代理未受影响。
   - 告诉我最终如何用 ssh <自定义别名>（或 VS Code / Antigravity Remote-SSH）连接，以及如何运行开机自启服务脚本。
```

以后只要存好这两段模板，换新机器或带新同学连服务器，基本 10 分钟内就能一次跑通。