# rainyun-cli PRD

## 1. 背景

rainyun-cli 是雨云服务器与云产品的命令行客户端，面向开发者、服主、站长和自动化运维用户。目标是把雨云控制台中常用的资源查看、实例生命周期、网络、防火墙、续费、对象存储、CDN、域名、SSL 等能力沉淀为可脚本化、可交互、可用于 CI/CD 的 CLI。

本 PRD 依据雨云官网、雨云百科和雨云主站 Apifox 公开 API 能力梳理。雨云官网公开产品包括虚拟主机、云服务器、游戏云、CDN、对象存储、域名服务，并说明主营还包括裸金属物理机。雨云百科进一步列出用户相关、虚拟主机 RVH、云应用 RCA、云服务器 RCS、裸金属物理机、游戏云 RGS、对象存储 ROS、雨盾 CDN、域名服务等文档分类。

## 2. 产品目标

1. 提供覆盖雨云主要产品线的统一 CLI 入口。
2. 支持交互式使用，也支持稳定的自动化脚本输出。
3. 优先覆盖查询、状态、生命周期、网络、安全、续费等高频操作。
4. 对破坏性动作提供确认、预检和可恢复提示。
5. 保持轻量技术栈：Bun 开发工具链，Node 兼容发布产物。

## 3. 非目标

1. 不在 CLI 中重做完整控制台 UI。
2. 不绕过雨云官方 API、权限或风控限制。
3. 不承诺所有官网页面能力都有已公开 API；无公开 API 的能力先做命令占位、文档链接或 `raw` 调用。
4. 不保存用户密码，只保存 API Key 等必要凭据。

## 4. 用户画像

1. 开发者：希望快速查看服务器、重启实例、配置防火墙、绑定域名。
2. Minecraft/游戏服主：需要启动、停止、重启游戏云，管理面板用户和弹性 IP。
3. 站长：管理虚拟主机、对象存储、CDN、域名 DNS 和 SSL。
4. 自动化运维用户：用脚本批量续费、查询状态、导出资源列表。

## 5. 体验原则

1. 默认人类可读，所有数据型命令支持 `--json`。
2. stdout 只输出业务数据；日志、进度、错误输出到 stderr。
3. TTY 下缺少必要输入时可交互询问；非 TTY 下快速失败并返回退出码 2。
4. 预计超过 500ms 的网络请求显示 spinner；`--json`、`--quiet`、非 TTY 自动禁用。
5. 破坏性操作必须要求 `--yes` 或交互确认。
6. 配置走 XDG 路径，环境变量优先于本地配置。

## 6. 全局命令与配置

### 6.1 全局参数

| 参数 | 说明 |
| --- | --- |
| `--json` | 输出 JSON，适合脚本 |
| `--verbose` | 输出诊断信息，敏感信息必须脱敏 |
| `--quiet` | 抑制非业务输出 |
| `--profile <name>` | 使用指定账号配置，第二阶段实现 |
| `--base-url <url>` | 临时覆盖 API 地址 |
| `--no-color` | 禁用颜色，也需要尊重 `NO_COLOR` |

### 6.2 认证与配置

| 命令 | 说明 | 优先级 |
| --- | --- | --- |
| `rainyun auth login` | 交互式保存 API Key | P0 |
| `rainyun auth status` | 查看认证来源、配置路径、脱敏 key | P0 |
| `rainyun auth logout` | 清空本地凭据 | P0 |
| `rainyun config get <key>` | 读取配置 | P1 |
| `rainyun config set <key> <value>` | 设置配置 | P1 |
| `rainyun config path` | 输出配置路径 | P1 |
| `rainyun doctor` | 检查 Node/Bun、认证、网络、API 可用性 | P0 |

环境变量：

| 变量 | 说明 |
| --- | --- |
| `RAINYUN_API_KEY` | API Key，最高优先级 |
| `RAINYUN_BASE_URL` | API Base URL |
| `RAINYUN_PROFILE` | 默认 profile |

## 7. 产品能力矩阵

### 7.1 账号与费用

| 能力 | 命令 | 优先级 | 备注 |
| --- | --- | --- | --- |
| 查看账号概览 | `rainyun account show` | P0 | 包含用户 ID、余额、积分、会员状态等，按公开 API 调整字段 |
| 查看费用/余额 | `rainyun billing balance` | P0 | 若 API 未公开，先接入 `raw` 示例 |
| 查看优惠券 | `rainyun billing coupons list` | P1 | 用于购买/续费选择 |
| 积分续费 | `rainyun renew points <type> <id> --days 7|30` | P0 | Apifox 暴露 `/product/point_renew`，类型含 `rvh/rcs/rgs/rbm/ros/rcdn` |
| 自动续费开关 | `rainyun <product> renew set <id> --auto true|false` | P1 | RCS 已见公开接口，其它产品按 API 补齐 |

### 7.2 云服务器 RCS

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 获取实例列表 | `rainyun rcs list` | P0 |
| 查看实例详情 | `rainyun rcs detail <id>` | P0 |
| 创建云服务器 | `rainyun rcs create --plan <id> --os <id> --node <uuid> --zone <zone> --duration <n>` | P1 |
| 获取套餐列表 | `rainyun rcs plans` | P0 |
| 获取系统镜像 | `rainyun rcs os list` | P0 |
| 开机 | `rainyun rcs poweron <id>` | P0 |
| 关机 | `rainyun rcs poweroff <id>` | P0 |
| 重启 | `rainyun rcs reboot <id>` | P0 |
| 释放实例 | `rainyun rcs free <id> --yes` | P1 |
| 续费 | `rainyun rcs renew <id> --duration <n>` | P1 |
| 自动续费 | `rainyun rcs renew option <id> --auto true|false` | P1 |
| 防火墙列表 | `rainyun rcs firewall list <id>` | P0 |
| 创建/更新防火墙规则 | `rainyun rcs firewall set <id> --rule-id <id> --protocol tcp|udp --dest-port <port> --action ACCEPT|DROP` | P0 |
| 删除防火墙规则 | `rainyun rcs firewall delete <id> <rule-id> --yes` | P0 |

### 7.3 游戏云 RGS

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 获取实例列表 | `rainyun rgs list` | P0 |
| 查看实例详情 | `rainyun rgs detail <id>` | P0 |
| 启动 | `rainyun rgs start <id>` | P0 |
| 停止 | `rainyun rgs stop <id>` | P0 |
| 重启 | `rainyun rgs restart <id>` | P0 |
| 创建并绑定弹性 IP | `rainyun rgs eip create <id>` | P1 |
| 面板用户列表 | `rainyun rgs panel users` | P1 |
| 创建面板用户 | `rainyun rgs panel user create --name <name>` | P1 |
| 绑定/调整面板用户产品 | `rainyun rgs panel user bind <user-id> <product-id>` | P2 |
| 积分续费 | `rainyun renew points rgs <id> --days 7|30` | P0 |

### 7.4 虚拟主机 RVH

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 获取主机列表 | `rainyun rvh list` | P0 |
| 查看主机详情 | `rainyun rvh detail <id>` | P0 |
| 创建/购买 | `rainyun rvh create --plan <id> --duration <n>` | P2 |
| 续费 | `rainyun rvh renew <id> --duration <n>` | P1 |
| 积分续费 | `rainyun renew points rvh <id> --days 7|30` | P0 |
| 控制面板信息 | `rainyun rvh panel <id>` | P1 |
| 域名绑定 | `rainyun rvh domain add <id> <domain>` | P1 |

### 7.5 云应用 RCA

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 开通云应用产品 | `rainyun rca activate --region <id>` | P1 |
| 项目列表 | `rainyun rca projects list` | P1 |
| 项目详情 | `rainyun rca projects detail <id>` | P1 |
| 部署/重启/停止项目 | `rainyun rca projects deploy|restart|stop <id>` | P2 |
| 查看日志 | `rainyun rca projects logs <id>` | P2 |

### 7.6 裸金属物理机 RBM

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 获取实例列表 | `rainyun rbm list` | P1 |
| 查看实例详情 | `rainyun rbm detail <id>` | P1 |
| 开机/关机/重启 | `rainyun rbm poweron|poweroff|reboot <id>` | P1 |
| 续费 | `rainyun rbm renew <id> --duration <n>` | P1 |
| 积分续费 | `rainyun renew points rbm <id> --days 7|30` | P0 |

### 7.7 对象存储 ROS

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 实例列表 | `rainyun ros instances list` | P0 |
| 创建实例 | `rainyun ros instances create --plan <id> --node <uuid> --duration <n>` | P1 |
| Bucket 列表 | `rainyun ros buckets list --instance <id>` | P0 |
| 创建 Bucket | `rainyun ros buckets create <name> --instance <id>` | P0 |
| 删除 Bucket | `rainyun ros buckets delete <id> --yes` | P1 |
| 访问密钥查看/轮换 | `rainyun ros keys show|rotate <instance-id>` | P1 |
| 公共访问开关 | `rainyun ros buckets public <bucket-id> --enabled true|false` | P1 |
| IP/Referer 限制 | `rainyun ros buckets restrict <bucket-id> ...` | P2 |
| WAF/QPS 配置 | `rainyun ros buckets waf <bucket-id> ...` | P2 |
| 积分续费 | `rainyun renew points ros <id> --days 7|30` | P0 |

### 7.8 雨盾 CDN / RCDN

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| CDN 实例/站点列表 | `rainyun cdn list` | P0 |
| 查看站点详情 | `rainyun cdn detail <id>` | P0 |
| 创建站点 | `rainyun cdn create --domain <domain> --origin <origin>` | P1 |
| 源站配置 | `rainyun cdn origin set <id> --origin <origin>` | P1 |
| 缓存刷新 | `rainyun cdn purge <id> --url <url>` | P1 |
| SSL 绑定 | `rainyun cdn ssl bind <id> --cert <cert-id>` | P1 |
| 防护配置 | `rainyun cdn waf set <id> ...` | P2 |
| 积分续费 | `rainyun renew points rcdn <id> --days 7|30` | P0 |

### 7.9 域名与 DNS

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 域名列表 | `rainyun domain list` | P0 |
| 域名详情 | `rainyun domain detail <id>` | P0 |
| DNS 记录列表 | `rainyun domain dns list <id>` | P0 |
| 添加 DNS 记录 | `rainyun domain dns add <id> --host @ --type A --value <ip> --ttl 600` | P0 |
| 修改 DNS 记录 | `rainyun domain dns set <id> <record-id> ...` | P0 |
| 删除 DNS 记录 | `rainyun domain dns delete <id> <record-id> --yes` | P0 |
| 绑定雨云产品解析 | `rainyun domain dns bind <id> --product-type rcs --product-id <id>` | P1 |
| 域名购买/续费 | `rainyun domain buy|renew ...` | P2 |

### 7.10 SSL 证书中心

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| SSL 列表 | `rainyun ssl list` | P0 |
| 查看 SSL | `rainyun ssl detail <id>` | P0 |
| 上传证书 | `rainyun ssl upload --cert <path> --key <path>` | P0 |
| 替换证书 | `rainyun ssl replace <id> --cert <path> --key <path>` | P1 |
| 删除证书 | `rainyun ssl delete <id> --yes` | P1 |

### 7.11 平台状态与工具

| 能力 | 命令 | 优先级 |
| --- | --- | --- |
| 节点网络状态 | `rainyun status` | P0 |
| API 原始调用 | `rainyun raw <method> <path> --body <json>` | P0 |
| Shell completion | `rainyun completion <bash|zsh|fish>` | P1 |

## 8. MVP 范围

MVP 需要覆盖已经在当前项目中出现或公开 API 明确可用的高频能力：

1. `auth login/status/logout`
2. `doctor`
3. `status`
4. `rcs list/detail/plans/os/poweron/poweroff/reboot`
5. `rcs firewall list/set/delete`
6. `rgs list/detail/start/stop/restart`
7. `ros instances list`、`ros buckets list/create`
8. `domain list`、`domain dns list/add/set/delete`
9. `ssl list/upload/detail/delete`
10. `renew points <type> <id> --days 7|30`
11. `raw`

## 9. 发布阶段

### Phase 0: 工程底座

1. 切换 Bun 开发工具链，移除 `tsx`。
2. 保持 `tsc` 构建和 Node 兼容 npm 发布。
3. 抽象 command registry、API client、表格输出、错误类型。
4. 补齐 `NO_COLOR`、非 TTY、退出码、SIGINT/SIGTERM 清理。

### Phase 1: 云服务器与通用能力

1. 完成账号、配置、doctor、status。
2. 完成 RCS 列表、详情、生命周期、套餐、系统镜像。
3. 完成 RCS 防火墙规则增删改查。
4. 完成积分续费。

### Phase 2: 游戏云、对象存储、域名、SSL

1. 完成 RGS 生命周期与面板用户基础能力。
2. 完成 ROS 实例与 Bucket 基础管理。
3. 完成域名 DNS 记录管理。
4. 完成 SSL 证书中心基础管理。

### Phase 3: CDN、虚拟主机、云应用、裸金属

1. 完成 CDN 站点、源站、缓存、SSL、防护配置。
2. 完成 RVH 基础管理。
3. 完成 RCA 项目管理。
4. 完成 RBM 生命周期。

### Phase 4: 高级自动化

1. Profile 多账号。
2. 批量操作：`--filter`、`--all`、`--parallel`。
3. Watch/等待能力：`rainyun rcs wait <id> --state running`。
4. 导入导出：`rainyun export inventory --json`。
5. 单文件可执行产物：使用 `bun build --compile` 作为补充分发。

## 10. 数据输出规范

1. 默认人类输出使用表格或简洁 JSON，避免大段原始响应。
2. `--json` 输出原始结构或稳定 schema，不能混入 spinner、颜色、日志。
3. 列表命令支持 `--limit`、`--page`、`--all`，如果 API 支持分页。
4. 所有 ID 字段保持字符串输出，避免大整数精度问题。

## 11. 错误与退出码

| 场景 | 退出码 |
| --- | --- |
| 成功 | 0 |
| 网络、API、权限、系统错误 | 1 |
| 参数错误、缺少确认、非 TTY 缺少必填输入 | 2 |
| 依赖缺失或命令不可执行 | 126/127 |

错误格式：

```text
error <原因>. <下一步建议>
```

示例：

```text
error Missing API key. Run 'rainyun auth login' or set RAINYUN_API_KEY.
```

## 12. 安全要求

1. API Key 仅写入 XDG config，文件权限尽量设置为 `0600`。
2. 日志中所有密钥、证书私钥、token 必须脱敏。
3. `raw` 命令在 `--verbose` 下也不得打印完整 secret header。
4. 删除、释放、重装、证书替换等操作必须二次确认。
5. 证书私钥只从本地文件读取，不回显。

## 13. 验收标准

1. Windows、macOS、Linux 下 `npm install -g` 后可运行。
2. `bun install && bun run dev -- --help` 可用于本地开发。
3. `npm run build && node dist/index.js --help` 构建产物可运行。
4. 所有数据型命令支持 `--json` 且 JSON 可被 `jq` 解析。
5. 非 TTY 下不会进入交互式 prompt。
6. 至少覆盖 MVP 命令的单元测试或集成 smoke 测试。

## 14. 资料来源

1. 雨云官网：首页列出虚拟主机、云服务器、游戏云、CDN、对象存储、域名服务，并说明主营包括云服务器、裸金属物理机、虚拟主机、游戏云、对象存储、CDN。
2. 雨云百科：文档分类包含用户相关、RVH、RCA、RCS、裸金属、RGS、ROS、雨盾 CDN、域名服务。
3. 雨云主站 Apifox：公开可检索到 RCS 列表/创建/套餐/系统镜像/防火墙/释放/自动续费，RGS 停止/弹性 IP/面板用户，ROS 实例/Bucket，域名 DNS，SSL 证书中心，平台 status，积分续费等接口。
