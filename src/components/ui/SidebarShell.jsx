import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * SidebarShell —— 工作台左侧栏外壳（lead 008 §17 侧栏统一）
 *
 * 范本 = z-cognition-portal 侧栏（2026-11-23 CEO 裁定）：
 *   - 顶部不设品牌图标区（logo 由主壳顶栏承担，侧栏只放菜单）
 *   - 收起/展开把手贴在「左侧菜单与右侧面板之间的那条分隔带」上：
 *     展开态把手压在侧栏右缘、跨过分隔线；收起态把手贴在内容面板左缘
 *
 * 几何沿用 z-team 协作面已有的 edge handle 规格（18×36 竖条、
 * 左侧圆角、hover 变主色），保证同一壳内两种侧栏手感一致。
 *
 * 折叠态由组件自管（可传 storageKey 持久化），宿主无需感知。
 *
 * 拖拽调宽（2026-12-17 CEO「所有菜单树都可以拖动」）：
 *   右缘整条都是拖拽把手（cursor: col-resize），按住左右拖动改宽度，
 *   双击恢复传入的默认宽度；宽度按 storageKey 持久化（键 = storageKey + '__w'）。
 *   ⇒ 所有用本壳的面（生活/培训/认知/系统/运维/开发/产研）自动获得同一手感，
 *   不必每个面各写一套拖拽实现。
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.children] 菜单内容（通常是 MenuTree）
 * @param {string}  [props.title]              侧栏顶部标题（纯文字，无图标）
 * @param {number} [props.width=220]          展开态侧栏宽度（拖拽/未持久化时的默认值）
 * @param {number} [props.minWidth=176]       拖拽下限
 * @param {number} [props.maxWidth=480]       拖拽上限（再受半屏约束）
 * @param {boolean} [props.defaultCollapsed=false] 初始是否收起
 * @param {string}  [props.storageKey]        折叠态持久化键（'1'/'0'）
 * @param {string}  [props.className]         追加到根节点
 * @param {Object}  [props.style]             追加到根节点（可覆盖 --zfc-sbs-* 变量）
 */

const STYLE_ID = 'zfc-sidebarshell-style'

const SIDEBAR_SHELL_CSS = `
.zfc-sbs{position:relative;flex:0 0 auto;display:flex;flex-direction:column;overflow:visible;
  background:var(--zfc-sbs-bg,#f3f3f3);border-right:1px solid var(--zfc-sbs-line,#e2e4e8);
  transition:width .18s ease,min-width .18s ease}
.zfc-sbs.is-collapsed{border-right:none}
.zfc-sbs.is-resizing{transition:none}
.zfc-sbs-title{padding:14px 12px 4px;font-size:13px;font-weight:600;letter-spacing:.01em;
  color:var(--zfc-sbs-ink,rgba(0,0,0,.9));overflow-wrap:anywhere}
.zfc-sbs-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.zfc-sbs.is-collapsed .zfc-sbs-body{display:none}
.zfc-sbs-handle{position:absolute;top:50%;right:-9px;transform:translateY(-50%);z-index:30;
  width:18px;height:36px;border:1px solid var(--zfc-sbs-line,#e2e4e8);border-right:none;
  border-radius:6px 0 0 6px;background:#fff;color:var(--zfc-sbs-ink,rgba(0,0,0,.6));
  cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:11px;line-height:1;
  padding:0;box-shadow:none;
  transition:background .15s ease,color .15s ease}
.zfc-sbs-handle:hover{background:var(--zfc-sbs-primary,#0052d9);color:#fff;
  border-color:var(--zfc-sbs-primary,#0052d9)}
.zfc-sbs-handle:focus-visible{outline:2px solid var(--zfc-sbs-primary,#0052d9);outline-offset:2px}
.zfc-sbs.is-collapsed .zfc-sbs-handle{right:auto;left:0;border-right:1px solid var(--zfc-sbs-line,#e2e4e8);
  border-left:none;border-radius:0 6px 6px 0}
/* 拖拽把手：整条右缘都可按住拖动（把手按钮 z-index 更高，压在它上面） */
.zfc-sbs-resize{position:absolute;top:0;bottom:0;right:-4px;width:8px;z-index:20;
  cursor:col-resize;touch-action:none}
.zfc-sbs-resize::after{content:"";position:absolute;top:0;bottom:0;left:3px;width:2px;
  background:transparent;transition:background .15s ease}
.zfc-sbs-resize:hover::after,.zfc-sbs.is-resizing .zfc-sbs-resize::after{
  background:var(--zfc-sbs-primary,#0052d9)}
.zfc-sbs.is-collapsed .zfc-sbs-resize{display:none}
@media (prefers-reduced-motion:reduce){.zfc-sbs,.zfc-sbs-handle{transition:none}}
`

function ensureStyles() {
    if (typeof document === 'undefined') return
    if (document.getElementById(STYLE_ID)) return
    const el = document.createElement('style')
    el.id = STYLE_ID
    el.textContent = SIDEBAR_SHELL_CSS
    document.head.appendChild(el)
}

export default function SidebarShell({
    children,
    title,
    width = 220,
    minWidth = 176,
    maxWidth = 480,
    defaultCollapsed = false,
    storageKey,
    className = '',
    style,
}) {
    ensureStyles()

    const [collapsed, setCollapsed] = useState(() => {
        if (!storageKey) return defaultCollapsed
        try {
            if (typeof localStorage === 'undefined') return defaultCollapsed
            const saved = localStorage.getItem(storageKey)
            return saved === '1' ? true : saved === '0' ? false : defaultCollapsed
        } catch (e) {
            return defaultCollapsed
        }
    })

    useEffect(() => {
        if (!storageKey) return
        try {
            if (typeof localStorage === 'undefined') return
            localStorage.setItem(storageKey, collapsed ? '1' : '0')
        } catch (e) {
            /* Safari 无痕模式禁写 localStorage —— 折叠态退化为不持久化 */
        }
    }, [collapsed, storageKey])

    /* ── 拖拽调宽 ─────────────────────────────────────────────
     * 宽度优先级：拖拽/持久化值 > width prop（默认宽度）。
     * 拖拽过程直接写 DOM（不触发 React 重渲染，60fps），松手才同步 state。 */
    const widthKey = storageKey ? `${storageKey}__w` : null
    const clamp = useCallback(
        (w) => {
            // innerWidth=0（隐藏 iframe/预渲染）时别把上界钳成 min，手把就拖不动了
            const half = typeof window !== 'undefined' && window.innerWidth > 0
                ? Math.floor(window.innerWidth / 2)
                : maxWidth
            const upper = Math.max(minWidth, Math.min(maxWidth, half))
            return Math.min(Math.max(minWidth, Math.round(w)), upper)
        },
        [minWidth, maxWidth]
    )

    const [dragWidth, setDragWidth] = useState(() => {
        if (!widthKey) return null
        try {
            if (typeof localStorage === 'undefined') return null
            const raw = localStorage.getItem(widthKey)
            const n = Number(raw)
            if (Number.isFinite(n) && n > 0) return n
        } catch (e) {
            /* 隐私模式等存不了就算了 */
        }
        return null
    })

    const rootRef = useRef(null)
    const dragRef = useRef(null)
    const currentWidth = dragWidth ?? width

    const onResizePointerDown = useCallback(
        (e) => {
            if (e.button !== undefined && e.button !== 0) return
            e.preventDefault()
            e.stopPropagation()
            dragRef.current = { startX: e.clientX, startW: currentWidth }
            rootRef.current?.classList.add('is-resizing')
            document.body.style.cursor = 'col-resize'
            document.body.style.userSelect = 'none'
        },
        [currentWidth]
    )

    useEffect(() => {
        const onMove = (e) => {
            const d = dragRef.current
            if (!d) return
            const next = clamp(d.startW + (e.clientX - d.startX))
            const el = rootRef.current
            if (el) {
                el.style.width = `${next}px`
                el.style.minWidth = `${next}px`
            }
        }
        const finish = () => {
            const d = dragRef.current
            if (!d) return
            dragRef.current = null
            const el = rootRef.current
            const final = el ? el.offsetWidth : d.startW
            el?.classList.remove('is-resizing')
            document.body.style.cursor = ''
            document.body.style.userSelect = ''
            setDragWidth(final)
            if (widthKey) {
                try {
                    if (typeof localStorage !== 'undefined') {
                        localStorage.setItem(widthKey, String(final))
                    }
                } catch (e) {
                    /* ignore */
                }
            }
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', finish)
        window.addEventListener('pointercancel', finish)
        return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', finish)
            window.removeEventListener('pointercancel', finish)
        }
    }, [clamp, widthKey])

    const onResizeDoubleClick = useCallback(() => {
        setDragWidth(null)
        if (widthKey) {
            try {
                if (typeof localStorage !== 'undefined') {
                    localStorage.removeItem(widthKey)
                }
            } catch (e) {
                /* ignore */
            }
        }
    }, [widthKey])

    const label = collapsed ? '展开侧栏' : '收起侧栏'

    return (
        <div
            ref={rootRef}
            className={`zfc-sbs${collapsed ? ' is-collapsed' : ''}${className ? ' ' + className : ''}`}
            style={{ width: collapsed ? 0 : currentWidth, minWidth: collapsed ? 0 : currentWidth, ...style }}
        >
            {title && !collapsed ? <div className="zfc-sbs-title">{title}</div> : null}
            <div className="zfc-sbs-body" hidden={collapsed}>{children}</div>
            <div
                className="zfc-sbs-resize"
                role="separator"
                aria-orientation="vertical"
                title="拖动调整菜单宽度，双击恢复默认"
                onPointerDown={onResizePointerDown}
                onDoubleClick={onResizeDoubleClick}
            />
            <button
                type="button"
                className="zfc-sbs-handle"
                title={label}
                aria-label={label}
                aria-expanded={!collapsed}
                onClick={() => setCollapsed((prev) => !prev)}
            >
                {collapsed ? '›' : '‹'}
            </button>
        </div>
    )
}
