/**
 * Fill —— 组件根容器约定（lead 008 §26.2）：宿主只划一个定高格子，
 * 组件用它撑满（height:100% + flex 列 + minHeight:0）。
 * 组件内部禁止写 100vh / 100vw —— 高度只吃格子，吃到多少算多少。
 */
export default function Fill({children, style, ...rest}) {
    return (
        <div
            style={{
                height: '100%',
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                ...style,
            }}
            {...rest}
        >
            {children}
        </div>
    )
}
