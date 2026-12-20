/**
 * ProcessTimeline（Codex 风格对话过程时间线）行为测试。
 *
 * 断言的是 CEO 2026-11-24 截图范本的几条口径：
 *   - 组头 = 圆角方块 chevron 按钮 + 灰字标签，默认收起，点开是真交互
 *   - status=running 的组自动展开（流式推进要看得见），结束后保持手动选择
 *   - 展开后是竖线轨道上的步骤链：状态标记 / 参数徽章 / 流式预览 / 详情面板
 *   - 详情默认收起，点「详情」开关真开合；宿主可对重点步显式 detailOpen
 *
 * 运行：npm test（= vitest run）
 */
import { test, expect } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProcessTimeline from '../src/components/ui/ProcessTimeline.jsx';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = () => fs.readFileSync(path.join(REPO_ROOT, 'src/components/ui/ProcessTimeline.jsx'), 'utf8');

test('组头：圆角方块 caret + 灰字标签，默认收起', () => {
    const { container } = render(
        <ProcessTimeline groups={[{ key: 'g1', label: '执行工具 3 次', steps: [{ key: 's1', label: '读取文件' }] }]} />
    );
    expect(container.querySelector('.zfc-pt')).toBeInTheDocument();
    expect(container.querySelector('.zfc-pt-caret')).toBeInTheDocument();
    expect(container.querySelector('.zfc-pt-label').textContent).toBe('执行工具 3 次');
    expect(container.querySelector('.zfc-pt-head')).toHaveAttribute('aria-expanded', 'false');
    // 默认收起 ⇒ 步骤链不渲染
    expect(container.querySelector('.zfc-pt-steps')).toBeNull();
    expect(container.textContent).not.toContain('读取文件');
});

test('交互：点组头真展开，步骤链带轨道 / 状态标记 / 徽章 / 流式预览', async () => {
    const user = userEvent.setup();
    const { container } = render(
        <ProcessTimeline groups={[{
            key: 'g1',
            label: '正在执行中 · 5分59秒',
            steps: [
                { key: 's1', label: '读取文件', status: 'done', badge: 'ctx.txt' },
                { key: 's2', label: '思考中', status: 'thinking', preview: 'Let me continue reading' },
            ],
        }]} />
    );
    await user.click(container.querySelector('.zfc-pt-head'));
    expect(container.querySelector('.zfc-pt-head')).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('.zfc-pt-chevron').className).toContain('is-open');
    expect(container.querySelector('.zfc-pt-steps')).toBeInTheDocument();
    expect(container.querySelector('.zfc-pt-mark.is-done')).toBeInTheDocument();
    expect(container.querySelector('.zfc-pt-mark.is-done').textContent).toBe('✓');
    expect(container.querySelector('.zfc-pt-badge').textContent).toBe('ctx.txt');
    expect(container.querySelector('.zfc-pt-preview').textContent).toBe('Let me continue reading');
    expect(container.querySelector('.zfc-pt-mark.is-thinking')).toBeInTheDocument();
});

test('再点组头收回；defaultOpen 组初始即展开', async () => {
    const user = userEvent.setup();
    const { container } = render(
        <ProcessTimeline groups={[
            { key: 'g1', label: '工具调用', defaultOpen: true, steps: [{ key: 's1', label: '读取文件' }] },
            { key: 'g2', label: '另一组', steps: [{ key: 's1', label: '别的步骤' }] },
        ]} />
    );
    expect(container.querySelectorAll('.zfc-pt-steps').length).toBe(1);
    expect(container.textContent).toContain('读取文件');
    expect(container.textContent).not.toContain('别的步骤');

    await user.click(container.querySelectorAll('.zfc-pt-head')[0]);
    expect(container.querySelector('.zfc-pt-steps')).toBeNull();
});

test('status=running 的组自动展开（useEffect），非 running 不抢开', () => {
    const { container } = render(
        <ProcessTimeline groups={[
            { key: 'g1', label: '流式进行中', status: 'running', steps: [{ key: 's1', label: '执行中步骤' }] },
            { key: 'g2', label: '待命组', steps: [{ key: 's1', label: '不该出现的步骤' }] },
        ]} />
    );
    expect(container.textContent).toContain('执行中步骤');
    expect(container.textContent).not.toContain('不该出现的步骤');
});

test('失败步渲染红色叉号标记', () => {
    const { container } = render(
        <ProcessTimeline groups={[{
            key: 'g1', label: '执行工具 1 次', defaultOpen: true,
            steps: [{ key: 's1', label: 'grep_logs', status: 'failed' }],
        }]} />
    );
    expect(container.querySelector('.zfc-pt-mark.is-failed')).toBeInTheDocument();
    expect(container.querySelector('.zfc-pt-mark.is-failed').textContent).toBe('✕');
});

test('详情面板：默认收起；点「详情」真开合；detailOpen 显式展开；has-open 类随动', async () => {
    const user = userEvent.setup();
    const { container } = render(
        <ProcessTimeline groups={[{
            key: 'g1', label: '正在执行中', defaultOpen: true,
            steps: [
                { key: 's1', label: 'grep_logs', status: 'done', detail: '3 条命中' },
                { key: 's2', label: '思考', status: 'thinking', detail: '推理正文', detailOpen: true },
            ],
        }]} />
    );
    const toggles = container.querySelectorAll('.zfc-pt-detail-toggle');
    expect(toggles.length).toBe(2);
    expect(toggles[0]).toHaveAttribute('aria-expanded', 'false');
    expect(toggles[0].textContent).toBe('详情');
    // s1 详情收起 ⇒ 唯一开着的面板是 detailOpen=true 的 s2
    expect(container.querySelectorAll('.zfc-pt-detail').length).toBe(1);
    expect(container.querySelector('.zfc-pt-detail').textContent).toBe('推理正文');
    expect(container.querySelector('.zfc-pt-step.has-open')).not.toBeNull();

    // 点开 s1 的详情
    await user.click(toggles[0]);
    expect(toggles[0]).toHaveAttribute('aria-expanded', 'true');
    expect(toggles[0].textContent).toBe('收起');
    const details = container.querySelectorAll('.zfc-pt-detail');
    expect(details.length).toBe(2);
    expect(details[0].textContent).toBe('3 条命中');

    // 再点收回
    await user.click(toggles[0]);
    expect(container.querySelectorAll('.zfc-pt-detail').length).toBe(1);
});

test('组标签与步骤名按数据渲染（宿主拼文案，组件不写死业务词）', () => {
    const { container } = render(
        <ProcessTimeline groups={[{
            key: 'g1', label: '执行工具 1 次', defaultOpen: true,
            steps: [{ key: 's1', label: '读取文件', status: 'done' }],
        }]} />
    );
    expect(container.textContent).toContain('执行工具 1 次');
    expect(container.textContent).toContain('读取文件');
    expect(container.textContent).not.toMatch(/工具调用|调用工具/);
});

test('样式一次性注入（document 在场即注入，幂等）', () => {
    render(<ProcessTimeline groups={[{ key: 'g1', label: 'x' }]} />);
    render(<ProcessTimeline groups={[{ key: 'g2', label: 'y' }]} />);
    const styles = document.querySelectorAll('#zfc-processtimeline-style');
    expect(styles.length).toBe(1);
    expect(styles[0].textContent).toContain('.zfc-pt-steps');
});

test('几何尺子：轨道左缩进竖线、标记绝对定位、chevron 基态显式 rotate(0deg)', () => {
    const src = SRC();
    assert.match(src, /\.zfc-pt-steps\{[^}]*border-left:1px solid var\(--zfc-pt-line\)/);
    assert.match(src, /\.zfc-pt-mark\{[^}]*position:absolute/);
    // WebKit 过渡到 none 会冻结（2026-11-23 真机钉死）
    assert.match(src, /\.zfc-pt-chevron\{[^}]*transform:rotate\(0deg\)/);
});
