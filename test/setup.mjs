import '@testing-library/jest-dom/vitest'

// jsdom 没有这几样, antd 组件挂载即报错, 全部补成最小可用实现
class ResizeObserverStub {
    constructor(_callback) {}
    observe() {}
    unobserve() {}
    disconnect() {}
}

class MatchMediaStub {
    matches = false
    media
    onchange = null
    constructor(media) {
        this.media = media
    }
    addListener(cb) {
        this.onchange = cb
    }
    removeListener() {
        this.onchange = null
    }
    addEventListener() {}
    removeEventListener() {}
    dispatchEvent() {
        return false
    }
}

globalThis.ResizeObserver ??= ResizeObserverStub
globalThis.matchMedia ??= (query) => new MatchMediaStub(query)
// ComponentDoc 用 IntersectionObserver 做目录高亮，jsdom 没有这个构造器
globalThis.IntersectionObserver ??= class IntersectionObserverStub {
    constructor(_callback) {}
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
        return []
    }
}
// @vitest-environment node 的文件没有 window/Element，跳过浏览器侧桩
if (typeof window !== 'undefined') {
    window.matchMedia ??= (query) => new MatchMediaStub(query)
    window.scrollTo ??= () => {}
}
if (typeof Element !== 'undefined') {
    Element.prototype.scrollIntoView ??= () => {}
}

// vitest 4 的 jsdom 环境没有把 localStorage 搬进全局（裸 jsdom 里有，环境层剥掉了），
// 而基座组件（AppLayout/LoginPage/SidebarShell）在运行时直接读写 localStorage，
// 补一个 Map 后端的等价实现
if (typeof globalThis.localStorage === 'undefined') {
    class MemoryStorage {
        #map = new Map()
        getItem(k) { k = String(k); return this.#map.has(k) ? this.#map.get(k) : null }
        setItem(k, v) { this.#map.set(String(k), String(v)) }
        removeItem(k) { this.#map.delete(String(k)) }
        clear() { this.#map.clear() }
        key(i) { return [...this.#map.keys()][i] ?? null }
        get length() { return this.#map.size }
    }
    const storage = new MemoryStorage()
    globalThis.localStorage = storage
    if (typeof globalThis.window !== 'undefined') {
        globalThis.window.localStorage = storage
    }
}
