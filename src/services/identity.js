/**
 * cookieFetch —— 身份自证约定（lead 008 §26.5）：组件包在任何宿主里用
 * 同源 cookie 说话，不读宿主的 localStorage 键、不依赖宿主的启动时序。
 *
 * token 存在时才允许带 Authorization；空「Bearer 」头必须删掉 ——
 * 闸门认 Bearer 失败就直接 401，连 cookie 兜底都不走
 * （2026-12-21 系统面菜单空白事故的根因之一）。
 */
export async function cookieFetch(input, init = {}) {
    const headers = new Headers(init.headers || undefined)
    const auth = headers.get('Authorization')
    if (auth === 'Bearer' || auth === 'Bearer ') headers.delete('Authorization')
    return fetch(input, {credentials: 'include', ...init, headers})
}
