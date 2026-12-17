import { Spin } from 'antd'
import SidebarShell from './SidebarShell.jsx'
import MenuTree from './MenuTree.jsx'

/**
 * SidebarMenu —— 工作台左侧栏统一装配（lead 008 §17）。
 *
 * 2026-12-17 CEO 裁定：「这种菜单（灰底树 + 拖拽/折叠把手 + 底部账号卡）是一个规范」，
 * 收进基座当通用组件，所有 suit / 工作台面都用这一件，不再各面手写
 * `SidebarShell + MenuTree (+ notice + footer)` 三件套。
 *
 * 三件套的口径不变，只是把「怎么拼」固定在基座：
 *   - SidebarShell：灰底壳、折叠把手、右缘拖拽调宽（宽度/折叠态各自按 storageKey 持久化）
 *   - MenuTree：顶栏项 topItems + 分组 groups
 *   - notice：菜单树上方提示槽（如「权限校验失败」横幅），不传不渲染
 *   - footer：贴底的账号区槽（如 SidebarAccountFooter），不传不渲染
 *
 * 传 `loading` 时菜单区显示加载占位（不渲染树）。
 *
 * @param {Object} props
 * @param {Array}  [props.topItems]        MenuTree 顶部无分组项
 * @param {Array}  [props.groups]          MenuTree 分组列表
 * @param {boolean} [props.defaultCollapsed=false] 分组初始收起（透传 MenuTree）
 * @param {boolean} [props.loading=false]  菜单加载占位
 * @param {React.ReactNode} [props.notice] 菜单树上方提示槽
 * @param {React.ReactNode} [props.footer] 贴底槽（账号卡）
 * @param {string} [props.title]          侧栏顶部标题（透传 SidebarShell）
 * @param {number} [props.width=220]      展开态宽度
 * @param {number} [props.minWidth=176]   拖拽下限
 * @param {number} [props.maxWidth=480]   拖拽上限
 * @param {string} [props.storageKey]     折叠态 / 宽度持久化键（透传 SidebarShell）
 * @param {boolean} [props.defaultCollapsedSidebar=false] 侧栏初始收起（透传 SidebarShell）
 * @param {string} [props.className]      追加到根节点
 * @param {Object} [props.style]          追加到根节点
 */
export default function SidebarMenu({
    topItems = [],
    groups = [],
    defaultCollapsed = false,
    loading = false,
    notice,
    footer,
    title,
    width = 220,
    minWidth = 176,
    maxWidth = 480,
    defaultCollapsedSidebar = false,
    storageKey,
    className,
    style,
}) {
    return (
        <SidebarShell
            title={title}
            width={width}
            minWidth={minWidth}
            maxWidth={maxWidth}
            defaultCollapsed={defaultCollapsedSidebar}
            storageKey={storageKey}
            className={className}
            style={style}
        >
            {notice}
            {loading ? (
                <div role="status" aria-label="正在加载菜单" style={{ padding: 16, textAlign: 'center' }}><Spin size="small" /></div>
            ) : (
                <MenuTree topItems={topItems} groups={groups} defaultCollapsed={defaultCollapsed}/>
            )}
            {footer}
        </SidebarShell>
    )
}
