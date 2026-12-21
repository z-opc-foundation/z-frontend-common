/**
 * UI 通用组件库 - 借鉴 wenming7/marketplace 视觉语言 + GitHub/awesome-copilot 交互原则
 *
 * 视觉类 (借鉴 wenming7/marketplace):
 *   - GradientStatCard    渐变数据卡 (替代 antd Statistic)
 *   - CategoryDot         分类圆点
 *   - SectionHeader       段落标题 (圆点 + 标题 + 全部>)
 *   - FeatureCard         功能卡 (16:9 封面 + 多 chip + 元信息)
 *   - DarkBanner          深色 CTA 横幅
 *
 * 交互类 (借鉴 ui-ux-pro-max + frontend-ui-engineering):
 *   - EmptyState          统一空状态 (图标 + 文案 + 行动)
 *   - ErrorState          错误状态 (原因 + 重试)
 *   - LoadingState        骨架屏 (cards/table/list/detail)
 *   - SearchInput         Debounced 搜索 (300ms, Enter 立即, Esc 清空)
 *   - PageHeader          页面标题 (面包屑 + 返回 + 操作区)
 */

export {default as GradientStatCard} from './GradientStatCard'
export {default as CategoryDot} from './CategoryDot'
export {default as SectionHeader} from './SectionHeader'
export {default as FeatureCard} from './FeatureCard'
export {default as DarkBanner} from './DarkBanner'

export {default as EmptyState} from './EmptyState'
export {default as ErrorState} from './ErrorState'
export {default as LoadingState} from './LoadingState'
export {default as SearchInput} from './SearchInput'
// useListFilter —— §2 强制规则 3 的客户端过滤（各仓只声明按哪几个字段过滤，口径统一收在基座）
export {default as useListFilter, filterRows} from './useListFilter'
// ListTable —— §2 强制规则 2/3/4 的成品件（分页 + 过滤 + EmptyState 三件套一次到位）
export {default as ListTable, DEFAULT_PAGINATION} from './ListTable'
export {default as PageHeader} from './PageHeader'
export {default as TableToolbar, RefreshButton} from './TableToolbar'
export {default as StatusBadge} from './StatusBadge'
export {default as PagedTable} from './PagedTable'
// ComponentDoc - 组件文档页（§7）：左侧 240px TOC + 右侧正文，各仓只提供 DOC.md
export {default as ComponentDoc} from './ComponentDoc'
// MenuTree - 统一左侧菜单树（§17，范本=z-cognition-portal nav，2026-11-23 CEO 裁定全 fleet 统一）
export {default as MenuTree} from './MenuTree'
// SidebarShell - 统一左侧栏外壳（§17）：收起把手贴在左菜单与右面板之间的分隔带上，顶部不设品牌图标
export {default as SidebarShell} from './SidebarShell'
// SidebarMenu - 左侧栏统一装配（§17）：SidebarShell + MenuTree + notice/footer 槽一次到位（2026-12-17 CEO：这种菜单就是一个规范）
export {default as SidebarMenu} from './SidebarMenu'
// ProcessTimeline - 对话过程时间线（§17，Codex 风格）：组头 + 步骤链，宿主喂 group/step 结构
export {default as ProcessTimeline} from './ProcessTimeline'

// §26 列表页版式规范三件套（2026-12-21 CEO 拍板）：ListPage 版式唯一承载件 +
// Fill 根容器约定 + portalHost 浮层宿主解析；cookieFetch 在根桶 services
export {default as ListPage, listPageTableProps} from './ListPage'
export {default as Fill} from './Fill'
export {portalHost} from './portalHost'

export {brand, palette, neutral, radius, shadow, lift, space, fontSize, cssVars, antdTheme} from './tokens'
