# z-frontend-common

> z-opc-foundation 全仓共享前端基座 —— lead 008《前端开发规范》§1-§16 的唯一承载仓。

工作区内 **67** 个 `*-suit` 工程通过同一份 AppLayout / LoginPage 获得一致的
左菜单架子、登录流程与右上角用户组件；**61** 个 `*-component` 工程声明依赖本包
（其中 **60** 个在源码里真的 import）。
消费方更新依赖或使用工作区源码别名后，才能获得本仓的最新改动。

---

## 基本信息

| 字段 | 值 |
|------|-----|
| 仓 | `z-opc-foundation/z-frontend-common`（本仓） |
| npm 包 | `@yuku123/z-frontend-common`（scope 沿用 yuku123，与 0.1.x/0.2.x 旧线连续） |
| 当前版本 | `1.10.0`（`package.json` 现读） —— 1.10.0 `unwrapResponse` 兼容 z-boot-web-starter 的 String code 信封（`"0"` / `"200"` 视为成功）；1.9.1 `unwrapResponse` 兼容 `success===false` 判定并剥掉旧信封「处理失败|」错误前缀，补齐 `test/request.test.mjs`；1.0 语义：§1-§16 规范化起点；1.1.x 在其上追加扁平 ui 组件桶；1.2.0 追加 `./code` 代码编辑器子路径（ZCodeEditor + 自研 g4 语法桥）；1.3.0 追加 §17 统一侧栏件（MenuTree + SidebarShell）；1.3.1 给 SidebarShell 补纯文字 title 槽；1.4.0 追加 §17 对话过程时间线件（ProcessTimeline）；1.5.0 追加 §26「认知范式」块级结构件（`./blocks` 子路径 + `./blocks.css`）；1.6.0 把 design token 整体换成认知范本 token 集（主色 #0052d9 / 圆角阶梯 / 页面级零阴影），并由 `AppLayout` 直接把该主题注入 antd；1.6.1 补齐浮层/输入圆角、贴边主区与无卡片空态；1.7.0 给 SidebarShell 补右缘拖拽调宽（所有用本壳的菜单树都能拖，双击回默认宽度）；1.8.0 追加 §17 侧栏统一装配件 `SidebarMenu`（SidebarShell+MenuTree+notice/footer 槽一件装齐，AppLayout 与各工作台面共用）；1.9.0 移除 `ui/echarts` 子路径与 `EChartsChart`（迁至 `@yuku123/z-frontend-chart/echarts`），externals 去掉 `echarts`。0.1.x 是 pre-§16 形态；0.2.x 内嵌 react-dom 已废弃 |
| 技术栈 | React 19 + antd 6 + react-router-dom 7 + Vite 6（lead 005 §3.0 版本线单一尺子） |
| 产物 | ESM **4 入口**（`formats: ['es']`）：`dist/index.js`（主桶）+ `dist/ui.js`（扁平 ui 桶）+ `dist/code.js`（`./code` 代码编辑器子路径，CodeMirror 6 + 自研 g4 语法桥全量打入）+ `dist/blocks.js`（`./blocks` 块级结构件子路径）。图表封装 `EChartsChart` 已于 1.9.0 迁出本包（归 `@yuku123/z-frontend-chart/echarts`） |
| 打包策略 | external 精确 **8** 个包 + **0** 条前缀规则：react / react-dom / react-dom/client / react/jsx-runtime / react-router-dom / antd / @ant-design/icons / axios（不再有 echarts） |
| axios | 声明在 `dependencies`（由消费方安装，`_shared/` vendoring 时期的决策保留：避免消费方从无 node_modules 的目录解析 axios）；bundle 侧 external，不打进产物 |

## 对外 API（0.1.1 契约完全兼容 + 两处升级 + 一处新增；1.1.x 追加扁平 ui 桶）

| 导出 | 说明 |
|------|------|
| `AppLayout` | **升级**：认知风格 `MenuTree` + `SidebarShell`，分组与递归菜单、最长路由前缀选中、独立折叠把手及状态持久化；顶部展示品牌、版本提示及用户菜单；`loginPath` 按菜单内 `/home` 路径推导，可显式覆盖 |
| `LoginPage` | **升级**：`mockAuth` 双模式 —— 传 `{username, password, user}` 走纯前端校验（CTC/SSO 接入前短期形态）；缺省走 `loginApi` 真实端点 |
| `EmptyState` | **已实装**：`src/components/ui/EmptyState.jsx`（44×44 触控目标、默认标题「暂无数据」、可选 action 按钮），由扁平 ui 桶导出 |
| `StatusTag` / `defaultStatusMap` | 0.1.1 契约原样保留 |
| `ErrorBoundary` | 0.1.1 契约原样保留（antd Result 形态重绘） |
| `createRequest(options)` | axios 实例工厂：`{baseURL='/api', timeout=10000, tokenKey='token', userInfoKey='userInfo', unauthorizedRedirect='/login'}`；61 个 `*-component` 工程声明依赖本包 |
| `request` / `authRequest` | 预建实例（`createRequest()` 双份，0.1.1 契约） |
| `setupInterceptors` | 拦截器装配（Bearer token 注入 + 401 清凭跳登录 + 响应解包） |
| `cookieFetch(input, init?)` | §26.5 身份自证 fetch：`credentials:"include"` 强制同源 cookie 通道，Authorization 为空 `Bearer` 头时自动删除（闸门对空 Bearer 直接 401 且不走 cookie 兜底） |
| `unwrapResponse` | **新增显式导出**：`{code, data}` 包装解包 / 裸数据透传（z-opc Spring MVC 统一返回体兼容）；成功码集合 `200` / `'200'` / `'0'`（兼容 z-util 数字码与 z-boot-web-starter String code 信封），`success === false` 或不在成功码集合一律拒绝，错误文案剥掉旧版 `处理失败|` 前缀 |
| `ui` 扁平桶（`export *`） | **1.1.x 追加**：23 个 UI 组件文件导出 **27** 个具名（`TableToolbar` 同时导出 `RefreshButton`；`useListFilter` 同时导出纯函数 `filterRows`）+ **10** 个 design token（`brand` / `palette` / `neutral` / `radius` / `shadow` / `lift` / `space` / `fontSize` / `cssVars` / `antdTheme`）= **37** 个具名导出 |
| `EChartsChart`（1.9.0 迁出） | 已迁至独立图表包 `@yuku123/z-frontend-chart/echarts`（`EChartsChart` / `ChartWidget` / `useChart`）；本包不再提供 `ui/echarts` 子路径，也不再依赖 echarts |
| `blocks`（1.5.0，走子路径 `@yuku123/z-frontend-common/blocks`） | **认知范式**块级结构件（lead 008 §26，范本源 = z-cognition-portal 的 `doc/ui-style-guide.md` + `src/styles/global.css`）：`Panel` / `PanelHead` / `PanelTitle` / `PanelHint` / `PanelActions` / `PanelBody` / `PanelFoot` / `BlockRow` / `Bleed` / `SplitLayout` + `clampSplitWidth`。三条核心口径 = **贴边**（`Bleed` 反向外扩一个 `--zfc-page-x`）/ **共边**（`BlockRow` 零间隙 + 后块叠 1px、直角无阴影）/ **页面级零阴影**（阴影只属浮层）。样式在 `@yuku123/z-frontend-common/blocks.css`（宿主入口 import 一次），`:root` 里是**认知范本 token 集**（`--zfc-primary` #0052d9 / `--zfc-line` #e2e4e8 / `--zfc-radius-sm` 8px / `--zfc-surface-2` #f3f3f3 …），域仓覆写同名 `--zfc-*` 即可换肤 |
| `cssVars`（1.6.0，ui 桶导出） | design token 的 **CSS 镜像**：`{'--zfc-primary': '#0052d9', …}`，与 `blocks.css` 的 `:root` 一一对应（`test/tokens.test.mjs` 双向比对，两份真源不许漂移），供需要把 token 值写进 JS 侧计算的域仓使用 |
| `mergeTheme`（1.6.0，顶层导出） | 宿主把自己的 antd 主题并进基座认知主题：`mergeTheme(override)` —— token 深合并、component 按组件整体替换；`AppLayout` 的 `theme` prop 走的就是它 |
| `ProcessTimeline`（1.4.0） | **对话过程时间线**（Codex 风格，2026-11-24 CEO 截图范本）：`{groups: [{key, label, status?, defaultOpen?, steps: [{key, label, status?, badge?, preview?, detail?, detailOpen?}]}]}`。组头 = 圆角方块 chevron + 灰字标签；展开后是竖线轨道上的步骤链（`✓` 完成 / `○` 进行中 / `✗` 失败）+ 参数徽章 + 流式预览 + 可折叠详情面板。组件只管长相，业务语义（什么归哪组）由宿主解析 |
| `SidebarMenu`（1.8.0，ui 桶导出） | **工作台左侧栏统一装配**（lead 008 §17，2026-12-17 CEO：「这种菜单就是一个规范」）：`{topItems, groups, defaultCollapsed, loading, notice, footer, title, width, minWidth, maxWidth, storageKey, defaultCollapsedSidebar}`。一次装齐 `SidebarShell`（灰底壳 + 折叠把手 + 右缘拖拽调宽）+ `MenuTree`（两段式菜单树）+ 顶部 `notice` 槽 + 贴底 `footer` 槽；`AppLayout` 与各工作台面都用这一件，不再手写三件套。|
| `ZCodeEditor`（1.2.0，走子路径 `@yuku123/z-frontend-common/code`） | 代码编辑器（CodeMirror 6 壳 + 语言注册表 + 自研 ANTLR(g4) 桥）：`{value, onChange, language, height, readOnly, placeholder, dark}` 受控组件；内置 sql/json/xml/yaml/java/javascript/groovy/lua/shell/properties/toml 与 **sql-antlr / json-antlr**（自研 g4 生成物：SQL 词法高亮 + JSON 全量语法探测）；`registerLanguage` / `getLanguage` / `DSL_TYPE_LANGUAGE` / `antlrHighlight` / `antlrLinter` 同路径导出。codemirror 全家 + antlr4 全量打进本子路径产物，不进扁平桶 |
| `default`（桶） | `{AppLayout, StatusTag, defaultStatusMap, LoginPage, ErrorBoundary, request, authRequest, createRequest}` —— 0.1.1 形状原样，**8** 个成员 |

## AppLayout props

```jsx
<AppLayout
    menuItems={menuConfig}        // antd Menu items，每项必须带 icon（§10）
    appTitle="z-vector"           // sider 展开态文字
    appShort="ZV"                 // 无 appIcon 时折叠态缩写
    appVersion="1.0.5"            // §12：展开态渲染 z-vector@1.0.5（不要 "v" 前缀）
    appIcon={{icon, color, label}} // §1：折叠态 36×36 圆角色板 + Tooltip
    appUser={{name, role}}        // §16：右上角 Avatar+name+DownOutlined 下拉
    loginPath="/z-vector/login"   // 可选，缺省按菜单中的 /home 路径推导
    tokenKey="token"             // 与 createRequest 使用同一登录凭据键
    userInfoKey="userInfo"       // 与登录页使用同一用户信息键
    headerExtra={<.../>}          // Header 右侧追加内容（版本号别放这，§12）
    loading={false}               // 菜单区 loading 占位
/>
```

## suit 接入模板（lead 008 §16）

```jsx
import { AppLayout, LoginPage, ErrorBoundary } from '@yuku123/z-frontend-common'
import { menuConfig, routes, appMeta } from '@yuku123/<repo>-component/pages'

const MOCK_AUTH = { username: 'admin', password: '123456', user: { name: 'admin', role: '管理员' } }

// <Route path="/<repo>/login" element={<LoginPage title="<repo> 管理台" mockAuth={MOCK_AUTH} redirectUrl="/<repo>/home" />} />
// <Route element={<ProtectedShell/>}> 内挂 <AppLayout menuItems={menuConfig} appTitle={appMeta.title} appVersion="…" appUser={user} />
```

完整模板见 lead 008 §16；出厂自检清单见 §9。

## 文档目录

本项目文档统一收口在 `_doc/` 下（八类固定编号表，桶按需存在）:

- [`_doc/001_arch/`](_doc/001_arch/) — 架构、接口、DB schema、协议、路线图
- [`_doc/003_script/`](_doc/003_script/) — 脚本与工具

## 历史

- `1.10.0`：`unwrapResponse` 兼容 z-boot-web-starter 的 String code 信封（`code: "0"` 成功、`"200"` 亦认），成功码统一收进 `SUCCESS_CODES` 集合；`test/request.test.mjs` 补 2 例（共 9 例）。
- `1.9.1`：`unwrapResponse` 失败判定补 `success === false`（code 仍为 200 的业务失败不再被误当成功），错误消息剥掉 z-util 旧 `Result.fail(String)` 遗留的 `处理失败|` 前缀，上层直接拿干净文案；新增 `test/request.test.mjs`（7 例）。同步工作区消费面实测数（64 suit / 58 component 声明 / 57 真 import）。
- `1.8.0`：新增 **`SidebarMenu`** —— 把 §17 侧栏「壳 + 树 + 提示槽 + 底部账号槽」收成一个通用件（2026-12-17 CEO：「这种菜单是一个规范，写入 frontend 那个组件仓库，所有 repo 的 suit 都用这个组件」）。`AppLayout`（46→60 个 suit 共用）与 z-team 的 7 个工作台面（生活/培训/认知/系统/运维/开发/产研）全部改走这一件，不再各面手写 `SidebarShell + MenuTree + SidebarAccountFooter` 三件套。
- `1.7.0`：`SidebarShell` 补**右缘拖拽调宽** —— 整条右缘都是 `col-resize` 把手（按住左右拖动改宽度，hover 出现主色指示线），双击恢复传入的默认宽度；宽度按 `storageKey` 持久化（键 = `storageKey + '__w'`），拖拽过程直写 DOM 不触发 React 重渲染。⇒ 所有用本壳的菜单树（生活/培训/认知/系统/运维/开发/产研）自动获得同一手感，不必每个面各写一套拖拽实现
- `1.2.0`：新增 `./code` 代码编辑器子路径 —— `ZCodeEditor`（CodeMirror 6 壳）+ 语言注册表 + `defineAntlrLanguage` 式自研 g4 桥（antlr.js：ANTLR4 JavaScript target 生成物直接驱动「token 流高亮」与「parser 语法探测」，不依赖 Monarch/Lezer）。首批自研语法来自 z-util：SQLLexer（z-util-expr-sql，注释改 HIDDEN 通道的包内副本，grammars/ 留源）出 sql-antlr；JsonLexer+JsonParser（z-util-parser-json）出 json-antlr 全量语法探测。codemirror 全家 + antlr4 为本包 dependencies、全量打入本子路径产物，消费方零额外声明
- `0.1.0 – 0.1.6`：早期形态（pre-§16），源码曾位于 `yuku123/z-opc` 仓的 `z-frontend-common/` 子目录
- `0.2.x`：内嵌 react-dom 的失败尝试线，已废弃
- 应急过渡：`z-opc-foundation/_shared/z-frontend-common-local/` vendoring（不入 git，1.0.0 发版后退役）
- `1.0.0`：独立仓首版 —— 源码自 vendoring 迁入，API 契约兼容 0.1.1，AppLayout/LoginPage 升级 §1-§16 规范版
- `1.1.1`：在 1.0.0 之上追加扁平 ui 组件桶（13 个 UI 组件 + design token）与 `ui/echarts` 子路径（1.9.0 起该子路径已迁出至 `@yuku123/z-frontend-chart/echarts`）
- `1.1.2`：ui 桶追加 `ComponentDoc`（§7 组件文档页：240px TOC + 正文两栏、滚动联动、锚点跳转、自带零依赖 markdown 引擎，宿主可注册 react-markdown 三件套升级为 GFM + Prism 高亮）
- `1.1.4`：ui 桶的 `ListTable` 支持 `cardExtra`（Card 动作按钮）与 `searchKeys`（过滤框）**并排**渲染 —— 原实现二选一，会把其中一个静默吞掉（页面同时有「搜索」和「新增」按钮时按钮消失）。
- `1.1.6`：`PageHeader` 补两件基座该有的事 —— ① **面包屑项支持 `onClick`**（原先只支持 `href`，而有些页面的上一级不是一条路由，是「回到列表 / 关抽屉 / 切筛选条件」这类动作，`href` 表达不了；这条能力原先只活在 z-wf 仓内那份 PageHeader 拷贝里，并进基座后那份拷贝就能删）；② **没有 Router 上下文时不再抛异常**（`useNavigate` 在 Router 外会抛 invariant，PageHeader 之前没有像 `ComponentDoc` 那样先探上下文 ⇒ 单独渲染它时报的是一句与真实病因毫不相干的错）。同版新增 `test/page-header.test.mjs`（6 例，含变异必须真红）。
- `1.1.5`：`PagedTable`（**服务端分页**变体）补上 `pageSizeOptions` —— §2 强制规则 2 要求分页凑齐 `pageSize` + `showSizeChanger` + `pageSizeOptions` + `showTotal` 四件套，而 `PagedTable` 的分页参数是内联在组件里的（不走 `DEFAULT_PAGINATION`），此前漏了 `pageSizeOptions` ⇒ 全库 §2 元素级普查把 **8 个仓**的 `PagedTable` 拷贝一起判红（根因是这一处漏项被复制了 8 遍）。同版把 `showTotal` 的两支文案提成纯函数 `PAGED_TOTAL_TEXT` 并加 `test/paged-table.test.mjs`（含变异必须真红）—— antd Table 在空数据时整个分页块不渲染，闭包式文案没法被测到。
- `1.1.3`：ui 桶追加 `useListFilter` / `filterRows`（§2 强制规则 3 的客户端过滤口径统一收在基座：大小写不敏感、多字段「或」匹配、null 字段不参与匹配、空关键字原样返回）与 `ListTable`（§2 规则 2/3/4 的成品件：分页三件套 + Card extra 过滤框 + EmptyState 空态一次到位）

---

<!-- z-opc-foundation-sibling-registry:v1 -->
## 🔗 兄弟仓全景（z-opc-foundation 组织）

本仓隶属于 [z-opc-foundation](https://github.com/orgs/z-opc-foundation/repositories) 组织——一人公司基座的全部自研件（现存 93 仓，含私有仓；口径 2026-12-30 实读 lead 兄弟仓清单）。
> 产品成线后迁出本组织的仓（z-biz-erp / z-biz-rpa 迁入 [z-biz](https://github.com/orgs/z-biz) 组织）不在本清单内；已退役仓（z-agent-proxy / z-kb / z-ontology）迁至 [z-trash](https://github.com/z-trash) 组织 archived 只读。总清单权威持有处在 [z-opc-foundation-lead](https://github.com/z-opc-foundation/z-opc-foundation-lead) `008_组织规范/005_兄弟仓清单.md`。

| 仓 | 一句话说明 |
|---|---|
| [z-agent](https://github.com/z-opc-foundation/z-agent) | 云端 Agent 平台的库与 starter——ReAct/Plan 实现 + 注册中心 + REST 网关 + 只读控制面 |
| [z-agent-kernel](https://github.com/z-opc-foundation/z-agent-kernel) | Agent 框架基座——消息/工具/记忆/provider/会话 SPI + 轻量默认实现（纯 POJO 无 Spring） |
| [z-arthas](https://github.com/z-opc-foundation/z-arthas) | 纯 z-util 生态的 Java 在线诊断工具（对标 Arthas；原名 arthas，2026-12-24 正名）——attach 运行中 JVM，watch/trace/stack/monitor/tt/jad/dump/redefine/mc/ext；1.5.0 纯反射接入 z-jvm guest VM |
| [z-asset](https://github.com/z-opc-foundation/z-asset) | 企业资产台账——实物设备全生命周期 + 域名/证书/许可到期提醒 |
| [z-beat](https://github.com/z-opc-foundation/z-beat) | 轻量服务端日志采集代理（Z-BEAT）——按 z-observer 帧协议采集上报，配 z-observer / z-olap 消费 |
| [z-biz](https://github.com/z-opc-foundation/z-biz) | 商务外壳域——客户/合同/票据/对账四聚合 |
| [z-boot](https://github.com/z-opc-foundation/z-boot) | Spring Boot Starter 聚合仓 + 版本权威（火车制）——唯一消费入口 z-boot-parent |
| [z-bot](https://github.com/z-opc-foundation/z-bot) | 本地 agent 应用——终端 CLI + HTTP/SSE web 控制台 + 多通道 gateway（飞书/钉钉/webhook） |
| [z-cache](https://github.com/z-opc-foundation/z-cache) | RESP2 协议兼容的分布式内存缓存——Java 8 + Netty，Redis 客户端零修改直连 |
| [z-camuda](https://github.com/z-opc-foundation/z-camuda) | 【已退役·归档】基于 Camunda 的工作流封装层（原 z-wf 改名，与现行 z-wf 无共同历史） |
| [z-chaos](https://github.com/z-opc-foundation/z-chaos) | 纯 z-util 生态的 Java 混沌工程/故障注入工具（对标 ChaosBlade 的 JVM 方法级注入面）——attach 运行中 JVM，不改代码不重启，对指定类/方法注入延迟/异常/返回空值/比例抽样故障，destroy/reset 秒级回滚字节码 |
| [z-cognition](https://github.com/z-opc-foundation/z-cognition) | 业务认知域/认知舱——术语/概念/证据链 + memory/kb/ontology 渐进式模块 |
| [z-community](https://github.com/z-opc-foundation/z-community) | 社区线——技术社区/学习专栏/市场资源（自 z-team-org-community 独立成仓） |
| [z-config](https://github.com/z-opc-foundation/z-config) | 分布式配置中心 + 服务注册中心（类 Nacos）——Netty 长连接推送 + React 控制台 |
| [z-coord](https://github.com/z-opc-foundation/z-coord) | 分布式协调基础层（Raft 共识 + MVCC KV + Lease + Watch + Txn + 选主/锁/服务注册 recipe）——对标 etcd/ZooKeeper 内核，z-opcs/z-rpc 已依赖 |
| [z-crm](https://github.com/z-opc-foundation/z-crm) | 客户关系管理（CRM）——客户/联系人/商机/跟进/线索/合同/回款/任务/工单 9 表 + 总览统计，一个依赖拿到全套 `/api/crm/**` 与 `/z-crm/*` 前端面 |
| [z-ctc](https://github.com/z-opc-foundation/z-ctc) | 4A 中心——认证/授权/账户/审计，多租户 JWT + SSO 跨子域 |
| [z-db](https://github.com/z-opc-foundation/z-db) | 自研 Java 17 嵌入式关系型数据库——SQL/索引/事务/WAL+快照持久化 + JDBC 驱动 |
| [z-depot](https://github.com/z-opc-foundation/z-depot) | 自研制品仓库——Maven/npm/OCI 镜像与通用制品托管，替代外部 Nexus（2026-12-30 建仓并推送骨架） |
| [z-dms](https://github.com/z-opc-foundation/z-dms) | 数据源管控底座——统一登记、统一建池、统一探活、变更统一推送 |
| [z-docdb](https://github.com/z-opc-foundation/z-docdb) | 轻量嵌入式文档数据库（JSON 文档 + 过滤器 + 更新算子 + 二级索引 + 聚合）——存储引擎复用 z-util-kv，零第三方运行时依赖 |
| [z-env](https://github.com/z-opc-foundation/z-env) | 本地中间件与基础设施环境——31 个 docker-compose 场景 + make 一键运维 |
| [z-erp](https://github.com/z-opc-foundation/z-erp) | 进销存（ERP）全栈独立仓——物料/供应商/仓库/库存/采购/销售/退货/调拨/盘点 17 表 + 总览，出入库校验库存走事务回滚（⚠ 2026-11-18 旧 z-erp 迁入 z-biz 更名 z-biz-erp；本仓为 2026-12-19 同名重建新仓，与旧仓无共同历史） |
| [z-etl](https://github.com/z-opc-foundation/z-etl) | ETL 引擎——DataX 式线性作业 + Flink 式 DAG 流管道（键控状态/水位/窗口） |
| [z-ext](https://github.com/z-opc-foundation/z-ext) | Java 扩展点框架——@ExtPoint/@ExtImpl 运行期选实现，五档侵入方式 |
| [z-fms](https://github.com/z-opc-foundation/z-fms) | 新制造财务管理系统（FMS）——总账/凭证/科目/账簿/结账/应收应付/往来/资金/费用/成本/固定资产/工资/预算/发票税务/报表/分析/驾驶舱 16 域 + z-meta 元数据仓，`/api/fms/**` 与 `/z-fms/*` |
| [z-frontend-chart](https://github.com/z-opc-foundation/z-frontend-chart) | 平台共享图表包 @yuku123/z-frontend-chart——自研零依赖 Canvas 2D 引擎（16 类图型）+ ECharts 适配层 + ChartOption 契约（2026-12-19 自 z-frontend-render 隔离；0.3.0 图型大扩展） |
| [z-frontend-common](https://github.com/z-opc-foundation/z-frontend-common) | 全仓共享前端基座——AppLayout/LoginPage 等前端规范的唯一承载 **（本仓）** |
| [z-frontend-markdown](https://github.com/z-opc-foundation/z-frontend-markdown) | Markdown 通用共享组件包（npm）——MarkdownLiveEditor/NoteMarkdown/MermaidBlock 单一真源 |
| [z-frontend-render](https://github.com/z-opc-foundation/z-frontend-render) | 平台共享前端渲染引擎——后端 schema 是唯一事实源，报表与低代码共用 |
| [z-graph](https://github.com/z-opc-foundation/z-graph) | 独立图数据库——MVCC 版本链存储 + OpenCypher 子集 + Bolt 风格协议 + React 控制台 |
| [z-gw](https://github.com/z-opc-foundation/z-gw) | 自研高性能 API 网关——Netty 手写运行时，Route/Predicate/Filter 模型可嵌 Spring Boot |
| [z-indexer](https://github.com/z-opc-foundation/z-indexer) | 【已抛弃·不克隆】代码索引服务——仓库注册表 + 定时重建索引 + 符号/调用链查询（CEO 2026-12-16 口径已抛弃，能力归 z-cognition 承接） |
| [z-introduce](https://github.com/z-opc-foundation/z-introduce) | 组织仓库展示站——全仓实测元数据汇总成可搜索静态站点 |
| [z-jvm](https://github.com/z-opc-foundation/z-jvm) | 用 Java 写的迷你 JVM——自研类加载 + 字节码解释器 + 宿主互操作；1.1.0 带 guest 诊断桥（可被 z-arthas attach 观测与热替换） |
| [z-kv](https://github.com/z-opc-foundation/z-kv) | 自研 Java 17 嵌入式有序 KV 引擎——LSM-Tree/WAL/SSTable/Bloom 过滤/快照/写批/分级压缩，零第三方运行时依赖（2026-12-30 建仓并推送；此前本地无 .git） |
| [z-laya](https://github.com/z-opc-foundation/z-laya) | 本地决策模型服务与语料/训练管理台——Jev 兼容的结构化判定（choice/score/noul 带概率），自养语料与模型（2026-12-30 建仓并推送；此前本地无 .git） |
| [z-lc](https://github.com/z-opc-foundation/z-lc) | 低代码平台——DB 驱动通用 CRUD 引擎 + 报表/模型设计框架 |
| [z-llm-agent](https://github.com/z-opc-foundation/z-llm-agent) | CLI Agent 服务化——把本机 CLI agent（CC/Hermes/Qoder 等）暴露成 OpenAI 兼容对话 API |
| [z-llm-gateway](https://github.com/z-opc-foundation/z-llm-gateway) | LLM 网关——OpenAI/Anthropic 双协议面 + 多 vendor 凭据池、限流与 token 记账 |
| [z-llm-msghub](https://github.com/z-opc-foundation/z-llm-msghub) | msgHub 中心消息路由——WebSocket 中心枢纽 + Agent 侧客户端 SDK |
| [z-mcp](https://github.com/z-opc-foundation/z-mcp) | MCP 服务端 + 上游聚合网关——Java 8 手写协议层，Spring Boot 自动装配 |
| [z-meta](https://github.com/z-opc-foundation/z-meta) | 元数据管理平台——租户/应用/接口清单登记 + @BizModel 业务模型采集 |
| [z-mill](https://github.com/z-opc-foundation/z-mill) | 资料磨坊——全格式文档转 Markdown/JSON/纯文本/HTML（对标 MinerU） |
| [z-mist](https://github.com/z-opc-foundation/z-mist) | KMS 分布式密钥/秘密管理平台——集中加密存储 + Netty 协议 + starter 嵌入 |
| [z-mq](https://github.com/z-opc-foundation/z-mq) | 自研分布式消息队列——NameServer+Broker+Store，形状对标 RocketMQ、自有 Netty 协议 |
| [z-msg](https://github.com/z-opc-foundation/z-msg) | 多通道消息 + WebSocket 实时下发基础设施——短信/邮件/站内信/Webhook/IM 平台 |
| [z-observer](https://github.com/z-opc-foundation/z-observer) | 可观测性域——指标/日志/链路 + 告警引擎 |
| [z-olap](https://github.com/z-opc-foundation/z-olap) | 自研 Java 17 嵌入式列式分析与日志数仓——时间分区/WAL/列式压缩段 + SQL 分析查询 + 保留与压缩 |
| [z-opc](https://github.com/z-opc-foundation/z-opc) | 一人公司统一后端+统一前端——单 JVM all-in-one 承载协作/Agent/RPA/交易/资产等业务域与自研中间件 |
| [z-opc-foundation-lead](https://github.com/z-opc-foundation/z-opc-foundation-lead) | 组织治理大脑——事实表、强制规范、跨仓工具集、新机器恢复钥匙（本清单权威持有处） |
| [z-opcs](https://github.com/z-opc-foundation/z-opcs) | 任务撮合/服务市场——用户付费发布诉求，持有者接单完成，金额自动瓜分 |
| [z-ops](https://github.com/z-opc-foundation/z-ops) | 个人公司运维平台——部署单元/镜像构建/WebShell/K8s 巡检 + Ops Agent 执行器 |
| [z-oss](https://github.com/z-opc-foundation/z-oss) | 对象存储服务——自持 local 后端 + aliyun/s3 对接层，starter 注入 OssTemplate |
| [z-product](https://github.com/z-opc-foundation/z-product) | 产品设计信息汇总仓（开发域 PM 工件） |
| [z-qa](https://github.com/z-opc-foundation/z-qa) | 步骤式 API 链路测试平台——用例/计划/执行/报告/质量看板（对标 TestRail·MeterSphere） |
| [z-rpc](https://github.com/z-opc-foundation/z-rpc) | Java 8 + Netty RPC 框架——微内核 + SPI 插件化，形状参照 Dubbo/gRPC |
| [z-rtc](https://github.com/z-opc-foundation/z-rtc) | 生产级实时音视频基础层（WebRTC 信令 + SDP/ICE 协商 + SFU 房间转发 + 媒体轨道模型）——对标 LiveKit/Janus 传输面，JDK 17 + Netty，与 z-voice-demo（ASR/TTS 对话）分工不重叠 |
| [z-schedule](https://github.com/z-opc-foundation/z-schedule) | 分布式任务调度中枢（对标 XXL-Job）——选主 + 时间环排期，starter 嵌入宿主 |
| [z-script](https://github.com/z-opc-foundation/z-script) | 多 DSL 脚本平台 + Mock 平台——沙箱执行/版本灰度/可注册 MCP Tool，starter 内嵌 |
| [z-search](https://github.com/z-opc-foundation/z-search) | 自研 Java 17 全文检索与分析引擎——ES 风格 REST API + 控制台 |
| [z-security](https://github.com/z-opc-foundation/z-security) | 安全线缝合层（原名 z-biz-security，2026-12-15 正名）——场景化策略注册 + 四段流水线缝合与拦截判定 |
| [z-security-audit](https://github.com/z-opc-foundation/z-security-audit) | 审计与合规留痕（数据安全线留痕段）——事件模型 + 哈希链 + 事件出口 SPI + 留存期策略（原 z-audit，2026-12-21 核实 org 内已更名） |
| [z-security-baseline](https://github.com/z-opc-foundation/z-security-baseline) | 终端基线合规引擎（终端安全线预防面）——规则库 + 只读探针 + 判定 + 评分 + 报告 + CLI |
| [z-security-cloud](https://github.com/z-opc-foundation/z-security-cloud) | 云安全态势与权限治理工作台（安全线云原生面）——CSPM 配置检查 + CIEM 权限治理 + 暴露路径 |
| [z-security-compliance](https://github.com/z-opc-foundation/z-security-compliance) | 安全合规与治理工作台（安全线编排系统）——等保2.0/ISO27001 控制项 → 跨仓证据 → 四态评估 + 差距分析 |
| [z-security-detect](https://github.com/z-opc-foundation/z-security-detect) | 端点检测引擎（终端安全线判别面）——规则库 + 条件求值 + 窗口阈值 + 告警抑制 |
| [z-security-forensics](https://github.com/z-opc-foundation/z-security-forensics) | 终端取证引擎（终端安全线复盘面）——证据链 + 时间线 + 可核验取证包 |
| [z-security-llm](https://github.com/z-opc-foundation/z-security-llm) | LLM 应用安全守卫与评测工作台（安全线 AI 攻击面）——四点位护栏 + 工具分级策略 + 红队评测 |
| [z-security-mask](https://github.com/z-opc-foundation/z-security-mask) | 脱敏与遮蔽引擎（数据安全线脱敏段）——按敏感命中位置遮蔽，策略即数据（原 z-mask，2026-12-21 核实已更名） |
| [z-security-network](https://github.com/z-opc-foundation/z-security-network) | 网络安全策略审计台（安全线网络面）——规则表审计 + 遮蔽/冗余 + 推断暴露面 + 分段合规 |
| [z-security-redteam](https://github.com/z-opc-foundation/z-security-redteam) | 紫队与检测覆盖度工作台（安全线红队侧）——威胁画像 + 假设 + 覆盖度 + 检测工程待办 |
| [z-security-response](https://github.com/z-opc-foundation/z-security-response) | 响应处置引擎（终端安全线动手面）——剧本 + 审批闸 + 执行器 + 回滚 |
| [z-security-secret](https://github.com/z-opc-foundation/z-security-secret) | 凭据泄露检测台（安全线 secret 扫描面）——规则 + 掩码指纹 + 白名单 + 准入闸（不存原文不验活） |
| [z-security-sense](https://github.com/z-opc-foundation/z-security-sense) | 敏感识别与分类分级引擎（数据安全线底座）——规则目录 + 可插拔识别器 + 分类分级（原 z-sense，2026-12-21 核实已更名） |
| [z-security-supplychain](https://github.com/z-opc-foundation/z-security-supplychain) | 软件供应链安全与准入工作台（安全线供应链面）——SBOM + 依赖漏洞 + 许可证 + 制品验签 + 准入闸 |
| [z-security-telemetry](https://github.com/z-opc-foundation/z-security-telemetry) | 终端采集与遥测引擎（终端安全线事实来源）——事件模型 + 5 类探测器 + 编排 + 去重 + NDJSON 导出 |
| [z-security-threatintel](https://github.com/z-opc-foundation/z-security-threatintel) | 威胁情报与狩猎工作台（终端安全线情报面）——IOC 库 + 导入校验 + 指标比对 + 狩猎 |
| [z-security-threatmodel](https://github.com/z-opc-foundation/z-security-threatmodel) | 威胁建模与风险评估工作台（安全线设计期）——DFD + STRIDE + 攻击树 + DREAD + 覆盖矩阵 |
| [z-security-vuln](https://github.com/z-opc-foundation/z-security-vuln) | 脆弱性管理工作台（安全线处置闭环）——漏洞/资产目录 + 状态机 + SLA + 例外到期 + 逾期复测 |
| [z-security-watermark](https://github.com/z-opc-foundation/z-security-watermark) | 水印引擎（数据安全线水印段）——显式文字/图片隐写/盲水印，三种技术成对「打+验」（原 z-watermark，2026-12-21 核实已更名） |
| [z-skill](https://github.com/z-opc-foundation/z-skill) | Skill 平台聚合器——归一化各家 Skill 形状，再按各家 API 形状发回 |
| [z-surl](https://github.com/z-opc-foundation/z-surl) | 短网址服务——短码生成/解析/命中统计，starter 一行集成 |
| [z-task](https://github.com/z-opc-foundation/z-task) | 任务协作平台——项目空间/看板/任务卡片（看板范式，对标 Trello·Teambition） |
| [z-team](https://github.com/z-opc-foundation/z-team) | 数字员工协同域——全栈独立仓，自 z-opc 毕业 |
| [z-trade](https://github.com/z-opc-foundation/z-trade) | 交易域独立仓——自 z-opc reactor 迁出 |
| [z-training](https://github.com/z-opc-foundation/z-training) | 培训线——课程/路径/考试/素材/视频/积分（自 z-team-org-learning 独立成仓并更名 training） |
| [z-tsdb](https://github.com/z-opc-foundation/z-tsdb) | 自研 Java 17 嵌入式时序数据库——标签索引/时间分区/WAL/列式压缩段 + 降采样聚合 |
| [z-util](https://github.com/z-opc-foundation/z-util) | 底层 Java 工具库——89 个模块 POM，Java 8/17 口径，按需引用按需升级 |
| [z-vector](https://github.com/z-opc-foundation/z-vector) | 自研 Java 向量数据库——嵌入式+可独立部署，ANN+Payload 过滤，兼容 Qdrant REST |
| [z-voice-demo](https://github.com/z-opc-foundation/z-voice-demo) | 语音链路 demo——流式识别→kernel LLM→流式 TTS→可打断 的契约验证实现 |
| [z-webide](https://github.com/z-opc-foundation/z-webide) | 企业级 WebIDE 后端——Git 仓/共享目录秒变 code-server 实例，全生命周期管理 |
| [z-wf](https://github.com/z-opc-foundation/z-wf) | 自研流程引擎——不依赖 Camunda/Flowable，定义层与运行时全自研 |
