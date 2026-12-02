export type AppId = 'GPT' | 'Codex' | '浏览器';
export const resources = [
    { id: 'r1', name: '诺玛 · 产品思考.md', type: '文档', source: '常用文件', time: '今天 14:20', color: 'mint', body: 'NORMA 是桌面的智能中枢。\n\n应用负责专业工作，诺玛负责组织环境。\n\n让信息在恰当的时候出现，让人专注于此刻。' },
    { id: 'r2', name: '空间交互研究.pdf', type: 'PDF', source: '关联文件', time: '昨天 18:42', color: 'rose', body: '空间交互研究 / 示例摘要\n\n渐进呈现、稳定布局、可恢复的情境，以及不会打断思考的全局交互。' },
    { id: 'r3', name: 'A calmer digital space', type: '网页', source: '网页资料', time: '昨天 16:08', color: 'blue', body: '一份关于平静技术的示例网页资料。此处为离线内容，不会连接或抓取真实网页。' },
    { id: 'r4', name: '桌面交互草案 v2.md', type: '产物', source: '历史产物', time: '12 月 1 日', color: 'sand', body: '来源：Codex 演示任务 demo-run-01\n版本：v2\n保存状态：仅模拟资源\n\n浮岛在外围，应用成为焦点。' },
    { id: 'r5', name: '灵感随记.txt', type: '文档', source: '最近文件', time: '今天 09:10', color: 'mint', body: '把零散的灵感放在一起。\n好的工具应该留出呼吸的空间。' }
];
export const appInfo = { GPT: { symbol: '✳', sub: '思考、写作与探索', color: 'mint' }, Codex: { symbol: '⌘', sub: '代码与工程', color: 'sand' }, 浏览器: { symbol: '◎', sub: '浏览与发现', color: 'blue' } };
export const islandNames: Record<string, string> = { resources: '关联资源', music: '此刻的旋律', messages: '消息与建议', calendar: '今日日程', agent: '外部 Agent', system: '系统状态', web: '网页资料', outputs: '最近成果' };
export type Rect = {
    x: number;
    y: number;
    w: number;
    h: number;
    collapsed?: boolean;
    pinned?: boolean;
    hidden?: boolean;
    focus?: boolean;
};
export function initialLayout(): Record<string, Rect> {
    const w = window.innerWidth, h = window.innerHeight;
    const narrow = w < 1200, left = narrow ? 250 : 290, right = narrow ? 0 : 285;
    const mw = Math.max(400, w - left - right - 105);
    return { resources: { x: 32, y: 205, w: left, h: Math.max(215, Math.min(320, h - 530)) }, music: { x: 32, y: 229 + Math.max(215, Math.min(320, h - 530)), w: left, h: 180 }, messages: { x: w - 317, y: 205, w: 285, h: 352, hidden: narrow }, main: { x: left + 58, y: 160, w: mw, h: Math.min(540, h - 280) }, calendar: { x: w - 330, y: 180, w: 298, h: 280, hidden: true }, agent: { x: w - 330, y: 490, w: 298, h: 220, hidden: true }, system: { x: 40, y: 180, w: 280, h: 220, hidden: true }, web: { x: 50, y: 210, w: 320, h: 280, hidden: true }, outputs: { x: 50, y: 250, w: 320, h: 270, hidden: true } };
}
