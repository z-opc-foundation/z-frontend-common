/**
 * ListPage —— 普通列表页版式规范（lead 008 §26，2026-12-21 CEO 拍板）的唯一承载件。
 *
 * 版式四条铁律：
 *   §26.1 工具条一排 —— 筛选控件在左（窄屏 flexWrap 兜底）、动作按钮在右；
 *         禁止「标题行 + 查询行」两排堆叠，禁止各页自己决定放哪。
 *   §26.2 贴边 —— 根容器 padding 0，直接吃宿主划的定高格子；组件与容器之间
 *         不留额外空隙；旧页包在 Card 里的工具条一律清退。
 *   §26.3 分页右下 + 条数可选 —— ProTable 页展开 listPageTableProps 预设
 *         （small / search off / options off / showSizeChanger + showTotal）。
 *   §26.4 浮层不出格 —— 本组件根节点带 data-zfc-portal-root；包内一切
 *         Modal/Drawer/Toast 用 portalHost() 取容器渲染，禁止 document.body。
 *
 * 用法（ProTable 服务端分页页）：
 *   <ListPage filters={<Form …>…</Form>} actions={<Button>新增</Button>}>
 *     <ProTable {...listPageTableProps} columns={…} request={…} />
 *   </ListPage>
 */
export const listPageTableProps = {
    size: 'small',
    search: false,
    options: false,
    toolBarRender: false,
    pagination: {
        defaultPageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50', '100'],
        showTotal: (total) => `共 ${total} 条`,
    },
}

export default function ListPage({title, filters, actions, children, style, bodyStyle}) {
    return (
        <div
            data-zfc-portal-root=""
            style={{
                height: '100%',
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                background: 'transparent',
                ...style,
            }}
        >
            {(filters || actions) && (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                        padding: '8px 12px',
                        borderBottom: '1px solid rgba(5,8,26,0.06)',
                        flexShrink: 0,
                    }}
                >
                    {title ? (
                        <span style={{fontWeight: 600, fontSize: 14, flexShrink: 0}}>{title}</span>
                    ) : null}
                    <div style={{display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, flex: 1, minWidth: 0}}>
                        {filters}
                    </div>
                    {actions ? (
                        <div style={{display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0}}>
                            {actions}
                        </div>
                    ) : null}
                </div>
            )}
            <div
                style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'auto',
                    ...bodyStyle,
                }}
            >
                {children}
            </div>
        </div>
    )
}
