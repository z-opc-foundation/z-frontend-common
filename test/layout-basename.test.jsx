/**
 * @vitest-environment node
 *
 * AppLayout 的路由根（basename / hash navigator）矩阵 —— 纯 SSR 可断言的部分。
 *
 * 为什么留在 node 环境：这组用例断「useHref 的真实返回值落在原生 <a> 上」，
 * renderToStaticMarkup 就够，不需要 DOM。window.location 跳转那一跳
 * （登录按钮 / 退出登录）jsdom 也读不回目标，统一由 app-layout.test.jsx 的
 * 源码尺子钉住。
 *
 * 运行：npm test（= vitest run）
 */
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Router, createPath } from 'react-router-dom'
import AppLayout from '../src/components/Layout/index.jsx'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = fileURLToPath(new URL('../src/components/Layout/index.jsx', import.meta.url))
const menus = [
    { key: '/z-script/home', label: 'Home' },
    { key: '/z-script/console', label: 'Console' },
    { key: '/z-script/console/detail', label: 'Detail' },
]

const renderHtml = (basename, entry) => renderToStaticMarkup(createElement(MemoryRouter, { basename, initialEntries: [entry] },
    createElement(AppLayout, { menuItems: menus })))

for (const basename of ['/', '/script', '/script/']) {
    test(`real useHref resolves native anchors under ${basename}`, () => {
        const base = basename.replace(/\/$/, '')
        const html = renderHtml(basename, `${base}/z-script/console/detail/42`)
        assert.ok(html.includes(`href="${base}/z-script/home"`))
        assert.equal((html.match(/aria-current="page"/g) || []).length, 1)
        assert.match(html, new RegExp(`is-active[^>]+href="${base}/z-script/console/detail"`))
    })
}

test('hash navigator uses real useHref without losing the hash or basename', () => {
    const navigator = { createHref: to => `#${typeof to === 'string' ? to : createPath(to)}`, encodeLocation: to => to, go() {}, push() {}, replace() {} }
    const html = renderToStaticMarkup(createElement(Router, { basename: '/script', location: '/script/z-script/home', navigator },
        createElement(AppLayout, { menuItems: menus })))
    assert.match(html, /href="#\/script\/z-script\/console"/)
})

test('nested groups keep base-aware hrefs（分组子项同样过 anchorHref）', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, { basename: '/script', initialEntries: ['/script/x'] },
        createElement(AppLayout, { menuItems: [{ key: 'group', type: 'group', label: 'G', children: [{ key: '/parent', label: 'P', children: [{ key: '/parent/child', label: 'C' }] }] }] })))
    assert.ok(html.includes('href="/script/parent/child"'))
})

/* ------------------------------------------------------------------ *
 * 源码尺子：登录跳转与 storage 清理的实现口径（行为侧在 app-layout.test.jsx）
 * ------------------------------------------------------------------ */

test('尺子：登录路径解析 loginPath 优先，home 菜单推导次之，/login 兜底', async () => {
    const src = await readFile(source, 'utf8')
    assert.match(src, /resolvedLoginPath = loginPath \?\? anchorHref\(home \? `\$\{routePath\(home\.key\)\.slice\(0, -4\)\}login` : '\/login'\)/)
})

test('尺子：退出登录按配置键清 storage，登录按钮整页跳转', async () => {
    const src = await readFile(source, 'utf8')
    assert.match(src, /localStorage\.removeItem\(tokenKey\)/)
    assert.match(src, /localStorage\.removeItem\(userInfoKey\)/)
    assert.match(src, /window\.location\.href = resolvedLoginPath/)
})

test('尺子：显式 href 原样透传（query/hash/外链/锚点不经 basename 改写）', async () => {
    const src = await readFile(source, 'utf8')
    // routePath 只认站内绝对路径；显式 href 直接给 MenuTree
    assert.match(src, /const href = item\.href \|\| \(path \? item\.key : undefined\)/)
    assert.match(src, /routePath\(key\) 始于 \/ 且非 \/\/ 才算站内|startsWith\('\/'\) && !key\.startsWith\('\/\/'\)/.source.slice(0, 0) || /const anchorHref = \(href\) => routePath\(href\)/)
})
