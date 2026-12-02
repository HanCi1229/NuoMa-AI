import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { Settings, Plus, X, Minus, Maximize2, Minimize2, Pin, Grip, Search, FileText, Globe, Music, Play, Pause, SkipBack, SkipForward, Volume2, Bell, Send, Mic, Paperclip, Check, ChevronRight, ChevronDown, PanelsTopLeft, Layers, Bookmark, RotateCcw, Clock, Sun, Command, MessageCircle, FolderOpen, Shield, Link, Copy, Download, Headphones, MoreHorizontal, Calendar, Code, Activity, ExternalLink, Eye, CheckCheck } from 'lucide-react';
import directory from './directory.json';
import { resources, appInfo, islandNames, initialLayout, type Rect, type AppId } from './data';
import { parseIntent, clamp, reference, validateSnapshot } from './engine.mjs';
import './style.css';
const DesktopContext = createContext<any>(null);
function Frame({ id, title, icon, children, kind = 'island' }: {
    id: string;
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    kind?: string;
}) {
    const { layout, setFront, updateRect, front } = useContext(DesktopContext);
    const r = layout[id];
    const [moving, setMoving] = useState(false);
    if (r.hidden)
        return null;
    function pointer(e: React.PointerEvent, resize = false) { if ((e.target as HTMLElement).closest('button') || r.pinned)
        return; e.preventDefault(); setFront(id); setMoving(true); const el = e.currentTarget as HTMLElement; el.setPointerCapture(e.pointerId); const start = { x: e.clientX, y: e.clientY, r: { ...r } }; function move(ev: PointerEvent) { const dx = ev.clientX - start.x, dy = ev.clientY - start.y; if (resize) {
        updateRect(id, { w: Math.round(clamp(start.r.w + dx, id === 'main' ? 400 : 245, window.innerWidth - start.r.x - 16) / 8) * 8, h: Math.round(clamp(start.r.h + dy, id === 'main' ? 300 : 150, window.innerHeight - start.r.y - 100) / 8) * 8 });
    }
    else
        updateRect(id, { x: Math.round(clamp(start.r.x + dx, 16, window.innerWidth - start.r.w - 16) / 8) * 8, y: Math.round(clamp(start.r.y + dy, 90, window.innerHeight - 155) / 8) * 8 }); } function end() { setMoving(false); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); } el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
    const rr = r.focus ? { x: Math.max(16, (window.innerWidth - 900) / 2), y: 110, w: Math.min(900, window.innerWidth - 32), h: window.innerHeight - 220 } : r;
    return <section data-frame={id} className={`frame glass ${kind} ${r.collapsed ? 'collapsed' : ''} ${moving ? 'moving' : ''} ${front === id ? 'front' : ''}`} style={{ left: rr.x, top: rr.y, width: rr.w, height: r.collapsed ? 52 : rr.h, zIndex: front === id ? 15 : 10 }} onPointerDown={() => setFront(id)}>
   <header className="frame-header" onPointerDown={pointer} tabIndex={0} aria-label={`移动${title}，使用方向键`} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !r.pinned) {
        e.preventDefault();
        updateRect(id, { x: clamp(r.x + (e.key === 'ArrowRight' ? 8 : e.key === 'ArrowLeft' ? -8 : 0), 16, window.innerWidth - r.w - 16), y: clamp(r.y + (e.key === 'ArrowDown' ? 8 : e.key === 'ArrowUp' ? -8 : 0), 90, window.innerHeight - 155) });
    } }}>
    <span className="frame-title">{icon}{title}</span><span className="frame-controls"><IconButton title={r.pinned ? '取消固定' : '固定浮岛'} className={'icon-btn pin ' + (r.pinned ? 'selected' : '')} onClick={() => updateRect(id, { pinned: !r.pinned })}><Pin size={13}/></IconButton><IconButton title={r.collapsed ? '展开' + title : '收起' + title} onClick={() => updateRect(id, { collapsed: !r.collapsed })}>{r.collapsed ? <Plus size={15}/> : <Minus size={15}/>}</IconButton><IconButton title={r.focus ? '退出焦点' : '放大' + title} onClick={() => updateRect(id, { focus: !r.focus, collapsed: false })}>{r.focus ? <Minimize2 size={13}/> : <Maximize2 size={13}/>}</IconButton><IconButton title={'关闭' + title} onClick={() => updateRect(id, { hidden: true })}><X size={14}/></IconButton></span>
   </header>{!r.collapsed && <><div className="frame-content">{children}</div>{!r.pinned && !r.focus && <div className="resize-handle" role="separator" tabIndex={0} aria-label={'缩放' + title} onPointerDown={e => pointer(e, true)} onKeyDown={e => { if (e.key === 'ArrowRight')
        updateRect(id, { w: Math.min(r.w + 16, window.innerWidth - r.x - 16) }); if (e.key === 'ArrowLeft')
        updateRect(id, { w: Math.max(id === 'main' ? 400 : 245, r.w - 16) }); }}><Grip size={12}/></div>}</>}
  </section>;
}
function RefChips({ ids, target }: {
    ids: string[];
    target: string;
}) {
    const { setRefs, setAppRefs } = useContext(DesktopContext);
    return <div className="ref-chips">{ids.map(id => <span key={id}><FileText size={12}/>{resources.find(r => r.id === id)?.name}<IconButton title="移除引用" onClick={() => target === 'norma' ? setRefs(r => r.filter(x => x !== id)) : setAppRefs(r => ({ ...r, [target]: r[target].filter(x => x !== id) }))}><X size={11}/></IconButton></span>)}</div>;
}
function AppSurface({ app }: {
    app: AppId;
}) {
    const { dragOver, setDragOver, drop, addRef, inform, appRefs, appMessages, appInput, setAppInput, setAppMessages, setConfirmation, log, setRun, updateRect } = useContext(DesktopContext);
    const info = appInfo[app];
    return <div className={'app-surface ' + (dragOver === app ? 'drop-active' : '')} onDragOver={e => { e.preventDefault(); setDragOver(app); }} onDragLeave={() => setDragOver('')} onDrop={e => drop(e, app)}>
  <div className="app-toolbar"><b><span className={'app-mini ' + info.color}>{info.symbol}</span>{app === 'GPT' ? 'ChatGPT' : app}</b><span className="tiny">应用模拟 · 未连接</span></div>
  {app === '浏览器' ? <><form className="address-bar" onSubmit={e => { e.preventDefault(); inform('当前为离线浏览器模拟，没有访问外部网址。'); }}><Globe size={14}/><input aria-label="模拟浏览器地址" placeholder="搜索或输入网址（离线演示）"/><button className="icon-btn" aria-label="访问模拟地址"><ChevronRight size={15}/></button></form><div className="browser-page"><span className="eyebrow">FIELD NOTES / DIGITAL LIFE</span><h2>为思考，<br />留一点空间。</h2><p>当工具退到恰当的位置，<br />灵感就有了生长的地方。</p><div className="mini-landscape"/><button className="text-btn" onClick={() => { addRef('r3'); inform('网页示例已加入诺玛上下文。'); }}><Bookmark size={14}/>收藏到资源空间</button></div></> : <div className="app-conversation"><div className="app-welcome"><div className={'app-symbol ' + info.color}>{info.symbol}</div><h2>{app === 'GPT' ? '今天，想探索什么？' : '把想法，写成现实。'}</h2><p>{app === 'GPT' ? '写一段文字，聊一个想法，或从一份资料开始。' : '描述一个工程任务，查看示例执行过程。'}</p></div>{(appMessages[app] || []).map((t, i) => <div key={i} className={'app-bubble ' + (i % 2 ? 'answer' : '')}>{t}</div>)}{!(appMessages[app]?.length) && <div className="app-starters">{(app === 'GPT' ? ['梳理我的产品想法', '从一份资料开始'] : ['检查桌面交互', '查看工程结构']).map(t => <button key={t} onClick={() => setAppInput(v => ({ ...v, [app]: t }))}>{t}<Plus size={13}/></button>)}</div>}</div>}
  <div className="app-compose"><RefChips ids={appRefs[app] || []} target={app}/>{app !== '浏览器' && <textarea aria-label={app + '模拟输入'} placeholder={app === 'GPT' ? '向 ChatGPT 发送消息（模拟）' : '描述任务（模拟）'} value={appInput[app] || ''} onChange={e => setAppInput(v => ({ ...v, [app]: e.target.value }))}/>}<div className="compose-bottom"><span className="tiny"><Paperclip size={13}/>拖入资源建立本地引用</span>{appRefs[app]?.length > 0 && <button className="text-btn" onClick={() => setConfirmation({ title: '模拟交付资源给 ' + app, body: `目标：${app} 演示适配器\n范围：${appRefs[app].map(id => resources.find(r => r.id === id)?.name).join('、')}\n确认后只记录演示回执，不会上传文件或提交应用任务。`, action: () => { log('app.handoffResource · ' + app); inform('模拟交付回执已记录；没有上传真实文件。'); } })}>交付引用</button>}{app !== '浏览器' && <IconButton title={'发送到' + app + '模拟'} disabled={!appInput[app]?.trim()} onClick={() => { const t = appInput[app]; setAppMessages(v => ({ ...v, [app]: [...(v[app] || []), t, '【' + app + ' 固定演示响应】已收到示例输入。真实内容理解与执行需接入该应用；诺玛只负责组织窗口和资源。'] })); setAppInput(v => ({ ...v, [app]: '' })); log('demo.app.input · ' + app); if (app === 'Codex') {
        setRun('running');
        updateRect('agent', { hidden: false });
    } }}><Send size={16}/></IconButton>}</div></div>
 </div>;
}
function SettingContent() {
    const { settings, settingTab, wall, setWall, setSetting, layout, toggleIsland, snapshots, restoreScene, logs, setCategory, setSettingTab, setLayout, arrange, openApp, setDnd, inform } = useContext(DesktopContext);
    const value = settings[settingTab];
    const label = settingTab;
    if (label === '壁纸')
        return <><p className="muted">让桌面随你的节奏呼吸。渐变环境由本地绘制。</p><div className="wall-options">{['晨间山岚', '暮色湖畔', '月下静谧'].map(w => <button key={w} className={wall === w ? 'chosen' : ''} onClick={() => { setWall(w); setSetting('壁纸', w); }}><div className={'wall-swatch ' + (w === '暮色湖畔' ? 'dusk' : w === '月下静谧' ? 'night' : '')}/><span>{w}{wall === w && <Check size={15}/>}</span></button>)}</div></>;
    if (label === '组件库' || label === '已启用组件')
        return <div className="setting-list">{Object.entries(islandNames).filter(([id]) => label !== '已启用组件' || !layout[id].hidden).map(([id, name]) => <div className="setting-row" key={id}><span>{name}</span><button role="switch" aria-checked={!layout[id].hidden} aria-label={'启用' + name} className={'switch ' + (!layout[id].hidden ? 'on' : '')} onClick={() => toggleIsland(id)}/></div>)}</div>;
    if (label === '自定义组件')
        return <div className="empty-state"><Layers /><h3>受控组件，先从组合开始</h3><p>本原型提供已注册浮岛。自定义代码组件与沙箱运行尚未接入。</p><button onClick={() => { setCategory('组件管理'); setSettingTab('组件库'); }}>打开组件库</button></div>;
    if (['应用发现', '应用接入', '接入状态', '控制配置'].includes(label))
        return <div className="setting-list">{(Object.keys(appInfo) as AppId[]).map(a => <div className="setting-row" key={a}><span><b>{a}</b><small>演示适配器 · 无真实账户或进程</small></span><button onClick={() => openApp(a)}>打开模拟</button></div>)}<p className="muted">窗口呈现、资源交付与任务状态均为模拟。未验证原生嵌入、MCP 或系统控制。</p></div>;
    if (label === '历史情境')
        return <><p className="muted">保存在当前浏览器中的情境快照。</p>{snapshots.length ? snapshots.map(s => <div className="setting-row" key={s.id}><span>{s.name}<small>{s.time}</small></span><button onClick={() => restoreScene(s)}>恢复</button></div>) : <p>尚无情境。回到桌面保存此刻。</p>}</>;
    if (label === '执行记录' || label === '更新与日志')
        return <><p className="muted">NORMA V2.0 · 本地交互原型 · 无更新服务</p>{logs.length ? logs.map(l => <div className="log-row" key={l.id}><Check size={15}/><div>{l.text}<small>{l.time} · {l.status}</small></div></div>) : <p>暂无本轮操作记录。</p>}</>;
    if (label === 'API')
        return <div className="setting-card"><Shield /><h3>模型连接未启用</h3><p>本原型使用确定性演示规则，无需填写密钥。不会收集或存储任何 API 凭据。</p><input disabled placeholder="真实服务接入将在正式工程实现"/></div>;
    if (['感知范围', '应用授权', '开机启动', '多屏配置', '形象', '声音'].includes(label))
        return <div className="setting-card"><Shield /><h3>{label} · 能力预览</h3><p>{label === '声音' ? '语音按钮仅演示录入状态，不会访问麦克风或生成音频。' : '浏览器原型不具备此系统能力，尚未连接真实系统服务。'}</p><div className="capability-badge">未接入 · 不申请权限</div></div>;
    if (['人格指令', '用户偏好', '记忆编辑'].includes(label))
        return <><p className="muted">仅保存在当前浏览器中，用于体验设置流程；未连接模型。</p><textarea className="setting-textarea" value={value || ''} onChange={e => setSetting(label, e.target.value)}/></>;
    if (label === '材质')
        return <div className="setting-row"><span>浮岛不透明度<small>高不透明度有助于长时间阅读</small></span><input type="range" min="65" max="100" value={value} onChange={e => setSetting(label, +e.target.value)}/><b>{value}%</b></div>;
    if (label === '布局')
        return <><div className="setting-row"><span>自由布局<small>拖动标题栏，拖动右下角缩放；固定后保持位置</small></span><button onClick={() => { setLayout(initialLayout()); inform('已恢复默认布局。'); }}>恢复默认布局</button></div><button onClick={arrange}>并排 GPT 与浏览器</button></>;
    if (typeof value === 'boolean')
        return <div className="setting-row"><span>{label}<small>{label === '动效' ? '控制壁纸的缓慢流动' : '当前浏览器中的演示偏好'}</small></span><button className={'switch ' + (value ? 'on' : '')} role="switch" aria-checked={value} aria-label={label} onClick={() => { setSetting(label, !value); if (label === '勿扰策略')
            setDnd(!value); }}/></div>;
    const options: Record<string, string[]> = { '主题': ['浅色', '跟随环境'], '服务商': ['演示服务商'], '模型选择': ['演示模型'], '能力分配': ['按应用分配', '统一演示模型'], '主动程度': ['安静', '适中', '积极'], '介入时机': ['空闲时', '仅明确询问'], '推荐偏好': ['与当前情境有关', '仅生活建议'], '性能配置': ['节能', '均衡', '高质量'] };
    return <div className="setting-row"><span>{label}<small>保存为本地演示偏好；不改变真实系统配置</small></span><select aria-label={label} value={value || options[label]?.[0] || '默认'} onChange={e => setSetting(label, e.target.value)}>{(options[label] || ['默认']).map(x => <option key={x}>{x}</option>)}</select></div>;
}
const KEY = 'norma-prototype-v2';
const settingsTree = directory.entries['产品设置'].children;
type Snapshot = {
    id: string;
    name: string;
    time: string;
    layout: Record<string, Rect>;
    apps: AppId[];
    active: AppId;
    combined: boolean;
    refs: string[];
    appRefs: Record<string, string[]>;
    playing: boolean;
    song: number;
    wall: string;
    dnd: boolean;
};
type Log = {
    id: number;
    text: string;
    status: string;
    time: string;
};
function load() { try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
}
catch {
    return null;
} }
const cached = load();
const initialSettings: Record<string, any> = { '主题': '浅色', '材质': 80, '动效': true, '主动程度': '适中', '人格指令': '温暖、聪明、有自己的见解。陪伴但不打扰。', '声音': '清澈', '情感表达': true, '形象': false, '服务商': '演示服务商', '模型选择': '演示模型', 'API': '未连接', '能力分配': '按应用分配', '感知范围': false, '操作确认': true, '开机启动': false, '性能配置': '均衡', '多屏配置': '当前屏幕', '应用授权': false, '勿扰策略': false, '介入时机': '空闲时', '推荐偏好': '与当前情境有关', '长期记忆': true, '用户偏好': '偏爱安静、轻音乐与清晰的桌面。', '记忆编辑': '偏爱安静、轻音乐与清晰的桌面。', '布局': '自由布局', '壁纸': '晨间山岚' };
function IconButton({ title, children, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    title: string;
}) { return <button className="icon-btn" title={title} aria-label={title} onClick={onClick} {...rest}>{children}</button>; }
function App() {
    const [layout, setLayout] = useState<Record<string, Rect>>(cached?.layout || initialLayout);
    const [apps, setApps] = useState<AppId[]>(cached?.apps || ['GPT']);
    const [active, setActive] = useState<AppId>(cached?.active || 'GPT');
    const [combined, setCombined] = useState(cached?.combined || false);
    const [front, setFront] = useState('main');
    const [panel, setPanel] = useState<'apps' | 'settings' | 'scenes' | 'chat' | 'directory' | null>(null);
    const [settings, setSettings] = useState<Record<string, any>>({ ...initialSettings, ...cached?.settings });
    const [category, setCategory] = useState('桌面设置');
    const [settingTab, setSettingTab] = useState('壁纸');
    const [settingSearch, setSettingSearch] = useState('');
    const [refs, setRefs] = useState<string[]>(cached?.refs || []);
    const [appRefs, setAppRefs] = useState<Record<string, string[]>>(cached?.appRefs || {});
    const [playing, setPlaying] = useState(cached?.playing || false);
    const [song, setSong] = useState(cached?.song || 0);
    const [progress, setProgress] = useState(32);
    const [dnd, setDnd] = useState(cached?.dnd || false);
    const [wall, setWall] = useState(cached?.wall || '晨间山岚');
    const [snapshots, setSnapshots] = useState<Snapshot[]>((cached?.snapshots || []).filter(validateSnapshot));
    const [sceneName, setSceneName] = useState('此刻的灵感');
    const [input, setInput] = useState('');
    const [chat, setChat] = useState<{
        role: string;
        text: string;
    }[]>([{ role: 'norma', text: '我在这里。想专注做点什么，还是先放一首歌？' }]);
    const [chatTab, setChatTab] = useState('对话');
    const [logs, setLogs] = useState<Log[]>([]);
    const [busy, setBusy] = useState(false);
    const [confirmation, setConfirmation] = useState<{
        title: string;
        body: string;
        action: () => void;
    } | null>(null);
    const [toast, setToast] = useState('');
    const [query, setQuery] = useState('');
    const [resourceFilter, setResourceFilter] = useState('关联');
    const [preview, setPreview] = useState<string | null>(null);
    const [suggestion, setSuggestion] = useState(true);
    const [unread, setUnread] = useState(true);
    const [messageOpen, setMessageOpen] = useState(false);
    const [reply, setReply] = useState('好呀，晚上七点见。');
    const [appInput, setAppInput] = useState<Record<string, string>>({});
    const [appMessages, setAppMessages] = useState<Record<string, string[]>>({});
    const [voice, setVoice] = useState(false);
    const [dragOver, setDragOver] = useState('');
    const [run, setRun] = useState('paused');
    const [now, setNow] = useState(new Date());
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const chatEnd = useRef<HTMLDivElement>(null);
    function later(fn: () => void, ms: number) { const t = setTimeout(fn, ms); timers.current.push(t); }
    function inform(text: string) { setToast(text); }
    function log(text: string, status = '模拟完成') { setLogs(l => [{ id: Date.now() + Math.random(), text, status, time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }, ...l].slice(0, 40)); }
    useEffect(() => {
        const fit = () => setLayout(previous => Object.fromEntries(Object.entries(previous).map(([id, r]) => {
            const w = Math.min(r.w, window.innerWidth - 32), h = Math.min(r.h, window.innerHeight - 230);
            return [id, { ...r, w, h, x: clamp(r.x, 16, window.innerWidth - w - 16), y: clamp(r.y, 90, window.innerHeight - h - 100) }];
        })));
        fit();
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, []);
    useEffect(() => {
        if (!panel && !confirmation && !messageOpen && !preview)
            return;
        const prior = document.activeElement as HTMLElement;
        const top = () => Array.from(document.querySelectorAll<HTMLElement>('[role=alertdialog],[role=dialog]')).at(-1);
        const t = setTimeout(() => top()?.querySelector<HTMLElement>('button,input,textarea,[tabindex="0"]')?.focus(), 60);
        function trap(e: KeyboardEvent) { if (e.key !== 'Tab')
            return; const items = Array.from(top()?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select,[tabindex="0"]') || []).filter(el => el.getClientRects().length); const first = items[0], last = items.at(-1); if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
        }
        else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
        } }
        document.addEventListener('keydown', trap);
        return () => { clearTimeout(t); document.removeEventListener('keydown', trap); if (prior?.isConnected)
            prior.focus(); };
    }, [panel, confirmation, messageOpen, preview]);
    useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => { clearInterval(t); timers.current.forEach(clearTimeout); }; }, []);
    useEffect(() => { if (!toast)
        return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t); }, [toast]);
    useEffect(() => { if (!playing)
        return; const t = setInterval(() => setProgress(p => p >= 100 ? 0 : p + .2), 500); return () => clearInterval(t); }, [playing]);
    useEffect(() => { try {
        localStorage.setItem(KEY, JSON.stringify({ layout, apps, active, combined, settings, refs, appRefs, playing, song, dnd, wall, snapshots }));
    }
    catch {
        setToast('浏览器存储空间不足；本次状态暂未保存。');
    } }, [layout, apps, active, combined, settings, refs, appRefs, playing, song, dnd, wall, snapshots]);
    useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat, busy, panel]);
    useEffect(() => { function key(e: KeyboardEvent) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setChatTab('对话');
        setPanel(p => p === 'chat' ? null : 'chat');
    } if (e.key === 'Escape') {
        setConfirmation(null);
        setPreview(null);
        setMessageOpen(false);
        setPanel(null);
    } } window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, []);
    function updateRect(id: string, patch: Partial<Rect>) { setLayout(l => ({ ...l, [id]: { ...l[id], ...patch } })); }
    function openApp(app: AppId) { setApps(a => a.includes(app) ? a : [...a, app]); setActive(app); updateRect('main', { hidden: false, collapsed: false }); setFront('main'); setPanel(null); log(`app.open · ${app}`); }
    function arrange() { setApps(['GPT', '浏览器']); setActive('GPT'); setCombined(true); updateRect('main', { hidden: false, collapsed: false, x: Math.max(24, window.innerWidth < 1200 ? 24 : 340), y: 150, w: Math.min(1000, window.innerWidth - 380), h: Math.min(560, window.innerHeight - 275) }); setPanel(null); log('layout.combine · GPT + 浏览器'); inform('已并排两个演示应用，可分别引用资源。'); }
    function saveScene() { const s: Snapshot = { id: crypto.randomUUID(), name: sceneName.trim() || '未命名情境', time: new Date().toLocaleString('zh-CN'), layout: structuredClone(layout), apps: [...apps], active, combined, refs: [...refs], appRefs: structuredClone(appRefs), playing, song, wall, dnd }; setSnapshots(ss => [s, ...ss].slice(0, 12)); log('scene.save · ' + s.name); inform('情境已保存在此浏览器。'); }
    function restoreScene(s: Snapshot) { if (!validateSnapshot(s)) {
        inform('情境数据不完整，无法恢复。');
        return;
    } setConfirmation({ title: '恢复「' + s.name + '」？', body: `恢复 ${s.apps.join('、') || '空闲桌面'}、浮岛布局、资源引用与音乐状态。仅恢复演示状态，不会启动真实应用。`, action: () => { setLayout(structuredClone(s.layout)); setApps([...s.apps]); setActive(s.active); setCombined(s.combined); setRefs(s.refs.filter(id => resources.some(r => r.id === id))); setAppRefs(s.appRefs || {}); setPlaying(s.playing); setSong(s.song); setWall(s.wall); setDnd(s.dnd); setPanel(null); log('scene.restore · ' + s.name); inform('已恢复演示情境「' + s.name + '」。'); } }); }
    function addRef(id: string, target = 'norma') { if (!resources.some(r => r.id === id)) {
        inform('资源不可用，请重新选择。');
        return;
    } if (target === 'norma')
        setRefs(r => reference(r, id, resources.map(r => r.id)));
    else
        setAppRefs(r => ({ ...r, [target]: reference(r[target] || [], id, resources.map(r => r.id)) })); log(`resource.reference · ${id} → ${target}`, '本地引用'); inform('已添加本地引用，尚未交付或上传。'); }
    function drop(e: React.DragEvent, target: string) { e.preventDefault(); setDragOver(''); const id = e.dataTransfer.getData('application/norma-resource'); if (id)
        addRef(id, target); }
    function sendCommand(text = input) { if (!text.trim() || busy)
        return; setChat(c => [...c, { role: 'user', text }]); setInput(''); setBusy(true); const intent = parseIntent(text); log(intent.label, '模拟执行中'); later(() => { setBusy(false); let answer = '已在演示桌面完成：' + intent.label + '。'; switch (intent.type) {
        case 'open':
            openApp(intent.app as AppId);
            setPanel('chat');
            break;
        case 'combine':
            arrange();
            setPanel('chat');
            break;
        case 'play':
            setPlaying(true);
            break;
        case 'pause':
            setPlaying(false);
            break;
        case 'dnd':
            setDnd(true);
            break;
        case 'desktop':
            updateRect('main', { hidden: true });
            break;
        case 'resources':
            updateRect('resources', { hidden: false, collapsed: false });
            break;
        case 'settings':
            setPanel('settings');
            break;
        case 'save':
            saveScene();
            break;
        case 'restore':
            if (snapshots[0])
                restoreScene(snapshots[0]);
            else
                answer = '还没有保存的情境。先说“保存情境”，我就能替你留住此刻的桌面。';
            break;
        case 'message':
            setConfirmation({ title: '模拟发送给阿宁', body: '目标：阿宁 · 通讯演示\n正文：' + intent.text + '\n仅写入本地演示记录，不会发送真实消息。', action: () => { log('message.send · 阿宁'); inform('模拟回复已记录；没有发送真实消息。'); setUnread(false); } });
            answer = '回复已拟好，确认对象与正文后才会模拟发送。';
            break;
        case 'chat':
        case 'unsupported':
            answer = intent.label;
            break;
    } log(intent.label, intent.type === 'unsupported' ? '未接入' : '模拟反馈'); setChat(c => [...c, { role: 'norma', text: answer }]); }, 650); }
    function toggleIsland(id: string) { updateRect(id, { hidden: !layout[id].hidden }); log('layout.visibility · ' + id); }
    function setSetting(key: string, value: any) { setSettings(s => ({ ...s, [key]: value })); log(`settings.update · ${key}`, '本地保存'); }
    const visibleResources = resources.filter(r => (r.name.toLowerCase().includes(query.toLowerCase())) && (resourceFilter === '全部' || resourceFilter === '关联' && ['r1', 'r2', 'r3'].includes(r.id) || resourceFilter === '最近' && ['r1', 'r5'].includes(r.id)));
    return <DesktopContext.Provider value={{ layout, front, setFront, updateRect, appRefs, setAppRefs, refs, setRefs, addRef, dragOver, setDragOver, drop, inform, appInput, setAppInput, appMessages, setAppMessages, log, setRun, settings, settingTab, wall, setWall, setSetting, category, setCategory, setSettingTab, toggleIsland, snapshots, restoreScene, logs, arrange, setLayout, openApp, setDnd, setConfirmation }}><div className={'desktop ' + (wall === '暮色湖畔' ? 'dusk' : wall === '月下静谧' ? 'night' : '') + (!settings['动效'] ? ' no-motion' : '') + (settings['主题'] === '跟随环境' && wall === '月下静谧' ? ' dark-theme' : '')} style={{ '--glass-alpha': settings['材质'] / 100 } as React.CSSProperties}>
  <div className="wallpaper" aria-hidden="true"><div className="sun-glow"/><div className="ridge ridge-back"/><div className="ridge ridge-mid"/><div className="ridge ridge-front"/><div className="mist"/></div>
  <header className="topbar"><button className="brand" onClick={() => { setPanel(null); updateRect('main', { hidden: true }); }} title="回到智能桌面"><span className="norma-mark">n</span><b>NORMA</b><span className="brand-cn">诺玛</span></button><div className="context-label"><span className="context-dot"/>智能桌面<span className="slash">/</span><button onClick={() => setPanel('scenes')}>此刻的灵感<ChevronDown size={12}/></button></div><div className="top-actions"><span className="demo-tag">V2.0 交互原型 · 全部模拟</span><IconButton title={dnd ? '关闭安静陪伴' : '开启安静陪伴'} onClick={() => { setDnd(!dnd); inform(dnd ? '已恢复消息展示。' : '安静陪伴已开启，私密消息与主动建议暂时隐藏。'); }}>{dnd ? <Headphones size={17}/> : <Bell size={17}/>}</IconButton><IconButton title="产品目录" onClick={() => setPanel('directory')}><Layers size={17}/></IconButton><IconButton title="产品设置" onClick={() => setPanel('settings')}><Settings size={17}/></IconButton></div></header>
  <div className="greeting"><span className="date-line">{now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}<span> / </span>{now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span><h1>让灵感，自在发生。</h1><p>你的应用、思绪与日常，都在这里。</p></div>
  <div className="desktop-tools"><button onClick={() => setPanel('apps')}><Plus size={15}/>打开应用</button><button onClick={() => setPanel('scenes')}><Bookmark size={14}/>情境</button></div>
  <Frame id="resources" title="关联资源" icon={<FolderOpen size={16}/>}><div className="resource-controls"><div className="segmented">{['关联', '最近', '全部'].map(t => <button key={t} className={resourceFilter === t ? 'active' : ''} onClick={() => setResourceFilter(t)}>{t}</button>)}</div><label className="search-field"><Search size={14}/><input placeholder="找一份资料…" value={query} onChange={e => setQuery(e.target.value)}/></label></div><div className="resource-list">{visibleResources.map(r => <div className="resource-row" key={r.id} draggable onDragStart={e => { e.dataTransfer.setData('application/norma-resource', r.id); e.dataTransfer.effectAllowed = 'copy'; }}><button className="resource-main" onClick={() => setPreview(r.id)} onDoubleClick={() => { setPreview(r.id); log('file.preview · ' + r.name); }}><span className={'file-icon ' + r.color}>{r.type === '网页' ? <Globe size={18}/> : <FileText size={18}/>}</span><span><b>{r.name}</b><small>{r.source} · {r.time}</small></span></button><IconButton title={'引用' + r.name} onClick={() => addRef(r.id)}><Plus size={14}/></IconButton></div>)}{!visibleResources.length && <p className="empty-note">没有找到匹配资料，试试其他名称。</p>}</div><div className="island-foot"><Link size={12}/>拖入应用或诺玛，建立引用</div></Frame>
  <Frame id="music" title="此刻的旋律" icon={<Music size={15}/>}><div className="music-body"><div className="album-art"><div /></div><div><b>{['山间来信', '微光', 'A quiet afternoon'][song]}</b><p>{['纯音乐 · 静心歌单', '钢琴 · 晨间歌单', 'Ambient · 午后歌单'][song]}</p><span className="tiny">{playing ? '模拟播放中 · 无音频' : '已暂停 · 音乐演示'}</span></div></div><div className="music-transport"><IconButton title="上一首" onClick={() => { setSong((song + 2) % 3); setProgress(0); }}><SkipBack size={16}/></IconButton><IconButton title={playing ? '暂停音乐' : '播放音乐'} className="icon-btn play-button" onClick={() => { setPlaying(!playing); log(playing ? 'media.pause' : 'media.play'); }}>{playing ? <Pause size={17}/> : <Play size={17}/>}</IconButton><IconButton title="下一首" onClick={() => { setSong((song + 1) % 3); setProgress(0); }}><SkipForward size={16}/></IconButton><input type="range" aria-label="音乐进度" min="0" max="100" value={progress} onChange={e => setProgress(+e.target.value)}/><Volume2 size={14}/></div></Frame>
  <Frame id="messages" title="消息与建议" icon={<Bell size={15}/>}><div className="messages-content">{dnd ? <div className="quiet-state"><Headphones size={28}/><h3>安静陪着你</h3><p>消息内容与主动建议已隐藏。</p><button onClick={() => setDnd(false)}>恢复展示</button></div> : <><button className="message-summary" onClick={() => { setMessageOpen(true); setUnread(false); }}><span className="avatar">宁</span><span><b>阿宁 <small>通讯演示 · 5 分钟前</small></b><p>晚上一起吃饭？上次那家店。</p></span>{unread && <i />}</button><div className="message-actions"><button className="text-btn" onClick={() => { setMessageOpen(true); setUnread(false); }}>查看原文<ChevronRight size={13}/></button><span className="tiny">{unread ? '1 条未读' : '已读'}</span></div>{suggestion && settings['主动程度'] !== '安静' && <div className="suggestion"><div className="suggestion-top"><span className="norma-spark">✧</span><b>诺玛的小提议</b><IconButton title="忽略建议" onClick={() => { setSuggestion(false); log('recommendation.dismiss'); }}><X size={13}/></IconButton></div><p>你正在整理产品想法。要把浏览器和 GPT 放在一起吗？</p><small>依据：当前演示情境 · 非真实感知</small><button onClick={() => { arrange(); setSuggestion(false); }}><PanelsTopLeft size={14}/>试试并排</button></div>}<div className="life-note"><Sun size={16}/><p>不急着填满每一分钟。<br /><span>也给自己留一点空白。</span></p></div></>}</div></Frame>
  {apps.length > 0 && <Frame id="main" title="主应用空间" icon={<PanelsTopLeft size={15}/>} kind="main-window"><div className="app-tabs"><div>{apps.map(a => <button key={a} className={active === a ? 'active' : ''} onClick={() => { setActive(a); setCombined(false); log('app.focus · ' + a); }}><span>{appInfo[a].symbol}</span>{a}<span className="tab-close" role="button" aria-label={'关闭应用' + a} tabIndex={0} onClick={e => { e.stopPropagation(); setApps(v => v.filter(x => x !== a)); if (active === a)
        setActive(apps.find(x => x !== a) || 'GPT'); setCombined(false); }} onKeyDown={e => { if (e.key === 'Enter') {
        e.stopPropagation();
        setApps(v => v.filter(x => x !== a));
        setCombined(false);
    } }}><X size={11}/></span></button>)}<IconButton title="添加主应用" onClick={() => setPanel('apps')}><Plus size={15}/></IconButton></div><IconButton title="并排应用" onClick={arrange}><PanelsTopLeft size={15}/></IconButton></div><div className={'app-host ' + (combined ? 'combined' : '')}>{combined ? <><AppSurface app="GPT"/><AppSurface app="浏览器"/></> : <AppSurface app={active}/>}</div></Frame>}
  <Frame id="calendar" title="今日日程" icon={<Calendar size={16}/>}><div className="calendar-content"><span className="eyebrow">DECEMBER / WEDNESDAY</span><h2>02 <small>十二月</small></h2><div className="event-row"><span>17:00</span><div><b>产品灵感整理</b><p>留给专注的一小时</p></div></div><div className="event-row"><span>19:00</span><div><b>和阿宁吃晚饭</b><p>待确认 · 日程模拟</p></div></div></div></Frame>
  <Frame id="agent" title="外部 Agent" icon={<Code size={16}/>}><div className="task-content"><span className="capability-badge">来源：Codex 演示适配器</span><h3>桌面交互检查</h3><p>{run === 'running' ? '正在运行示例阶段…' : run === 'cancelled' ? '已取消演示任务' : run === 'succeeded' ? '示例检查结束，产物可查看' : '演示任务已暂停'}</p><div className="button-row"><button onClick={() => { setRun(run === 'running' ? 'paused' : 'running'); log(run === 'running' ? 'task.pause' : 'task.resume'); }} disabled={['cancelled', 'succeeded'].includes(run)}>{run === 'running' ? '暂停' : '继续'}</button><button onClick={() => setRun('cancelled')} disabled={run === 'cancelled' || run === 'succeeded'}>取消</button><button onClick={() => { setRun('succeeded'); updateRect('outputs', { hidden: false }); log('demo.task.complete'); }} disabled={run !== 'running'}>模拟完成</button></div></div></Frame>
  <Frame id="system" title="系统状态" icon={<Activity size={16}/>}><div className="task-content"><h3>轻盈运行中</h3><p>感知：未连接<br />系统控制：未连接<br />模型：确定性演示规则</p><small>性能与设备数据不做虚构测量。</small></div></Frame>
  <Frame id="web" title="网页资料" icon={<Globe size={16}/>}><div className="task-content"><h3>A calmer digital space</h3><p>离线示例 · 关于平静技术的阅读笔记。</p><button onClick={() => addRef('r3')}>加入诺玛引用</button><button onClick={() => openApp('浏览器')}>在演示浏览器打开</button></div></Frame>
  <Frame id="outputs" title="最近成果" icon={<FileText size={16}/>}><div className="task-content"><span className="tiny">Codex 演示 · demo-run-01</span><h3>桌面交互草案 v2.md</h3><p>仅模拟产物 · 不代表已写入真实文件</p><div className="button-row"><button onClick={() => setPreview('r4')}>预览</button><button onClick={() => addRef('r4')}>引用</button></div></div></Frame>
  {layout.main.hidden && <div className="idle-note"><span className="eyebrow">A LITTLE ROOM TO THINK</span><p>不用赶路的时候，<br />就听一会儿风。</p><button onClick={() => { updateRect('main', { hidden: false }); if (!apps.length)
        openApp('GPT'); }}><PanelsTopLeft size={15}/>回到主应用</button></div>}
  <div className="bottom-caption"><span>智能桌面</span><span>拖动标题 · 缩放右下角</span></div><button className="norma-entry glass" onClick={() => { setChatTab('对话'); setPanel(panel === 'chat' ? null : 'chat'); setVoice(false); }} onDragOver={e => e.preventDefault()} onDrop={e => { drop(e, 'norma'); setPanel('chat'); }}><span className="entry-orb"/><span>诺玛，我想…</span>{refs.length > 0 && <span className="ref-count">{refs.length} 份引用</span>}<kbd>⌘ / Ctrl J</kbd><Mic size={17}/></button><div className="bottom-right"><span className="presence-dot"/> {dnd ? '安静陪伴' : '诺玛在这里'}</div>
  {panel && <div className={'overlay ' + (panel === 'chat' ? 'chat-overlay' : '')} onPointerDown={e => { if (e.target === e.currentTarget)
            setPanel(null); }}><section className={'modal glass ' + panel + '-modal'} role="dialog" aria-modal="true" aria-label={panel === 'settings' ? '产品设置' : panel === 'chat' ? '诺玛交互' : panel === 'scenes' ? '情境空间' : panel === 'directory' ? '产品目录' : '打开应用'}><header className="modal-header"><div><span className="eyebrow">NORMA / {panel === 'settings' ? 'PREFERENCES' : panel === 'apps' ? 'APPLICATIONS' : panel === 'scenes' ? 'CONTEXTS' : panel === 'directory' ? 'ARCHITECTURE' : 'ALWAYS HERE'}</span><h2>{panel === 'settings' ? '让诺玛，更像你喜欢的样子。' : panel === 'apps' ? '从一个应用开始。' : panel === 'scenes' ? '留住此刻，随时回来。' : panel === 'directory' ? '一个桌面，恰好的入口。' : '诺玛'}</h2></div><IconButton title="关闭面板" onClick={() => setPanel(null)}><X size={20}/></IconButton></header>
   {panel === 'apps' && <><p className="muted">专业的事，交给专业的应用。这里使用独立的应用模拟界面。</p><div className="app-library">{(Object.keys(appInfo) as AppId[]).map(a => <button key={a} onClick={() => openApp(a)}><span className={'app-symbol ' + appInfo[a].color}>{appInfo[a].symbol}</span><b>{a}</b><p>{appInfo[a].sub}</p><span className="capability-badge">模拟应用</span></button>)}</div><div className="library-bottom"><button onClick={arrange}><PanelsTopLeft size={16}/>GPT 与浏览器并排</button><button onClick={() => { setCategory('组件管理'); setSettingTab('组件库'); setPanel('settings'); }}><Layers size={16}/>管理桌面浮岛</button></div></>}
   {panel === 'settings' && <div className="settings-body"><nav className="settings-nav" aria-label="设置分类"><label className="search-field"><Search size={14}/><input aria-label="搜索设置" placeholder="搜索设置" value={settingSearch} onChange={e => setSettingSearch(e.target.value)}/></label>{Object.entries(settingsTree).filter(([c, children]) => !settingSearch || c.includes(settingSearch) || children.some(x => x.includes(settingSearch))).map(([c, children], i) => <button key={c} className={category === c ? 'active' : ''} onClick={() => { setCategory(c); setSettingTab(settingSearch ? (children.find(x => x.includes(settingSearch)) || children[0]) : children[0]); }}>{[<Sun size={16}/>, <PanelsTopLeft size={16}/>, <Layers size={16}/>, <Command size={16}/>, <MessageCircle size={16}/>, <Bell size={16}/>, <Bookmark size={16}/>, <Shield size={16}/>, <Settings size={16}/>][i]}{c}</button>)}<small>设置保存在本地浏览器<br />系统和模型均未连接</small></nav><div className="settings-main"><div className="breadcrumb">产品设置<ChevronRight size={13}/>{category}</div><div className="setting-tabs">{(settingsTree as Record<string, string[]>)[category].map(t => <button key={t} className={settingTab === t ? 'active' : ''} onClick={() => setSettingTab(t)}>{t}</button>)}</div><h3>{settingTab}</h3><SettingContent /><div className="saved-hint"><CheckCheck size={14}/>本地偏好自动保存</div></div></div>}
   {panel === 'scenes' && <div className="scenes-content"><p className="muted">保存窗口、浮岛、引用与音乐的演示状态。真实应用的未保存内容不在范围内。</p><div className="save-current"><span className="scene-art"/><div><b>当前情境</b><p>{apps.join(' · ')} / {refs.length} 份诺玛引用</p><input aria-label="情境名称" value={sceneName} onChange={e => setSceneName(e.target.value)}/></div><button className="primary" onClick={saveScene}><Bookmark size={15}/>保存此刻</button></div><h3>历史情境 <small>{snapshots.length}</small></h3>{!snapshots.length && <p className="empty-note">还没有保存的情境。把此刻留住，下次接着来。</p>}{snapshots.map(s => <div className="snapshot-row" key={s.id}><span className="scene-art small"/><div><b>{s.name}</b><p>{s.time} · {s.apps.join('、') || '空闲桌面'}</p></div><button onClick={() => restoreScene(s)}><RotateCcw size={14}/>恢复</button><IconButton title={'删除情境' + s.name} onClick={() => setConfirmation({ title: '删除情境快照？', body: '只删除本浏览器中的快照，不影响应用或源文件。', action: () => setSnapshots(ss => ss.filter(x => x.id !== s.id)) })}><X size={15}/></IconButton></div>)}</div>}
   {panel === 'directory' && <div className="directory-content"><p className="muted">直接读取 V2.0 资源包中的正式三级目录。功能归属不等于逐级导航。</p>{Object.entries(directory.entries).map(([name, entry]) => <div key={name}><h3>{name}<small>{entry.entry}</small></h3>{Object.entries(entry.children).map(([child, leaves]) => <div className="directory-row" key={child}><b>{child}</b><span>{leaves.join(' · ')}</span></div>)}</div>)}</div>}
   {panel === 'chat' && <><div className="chat-subtitle"><span className="presence-dot"/>全局对话与控制<span>演示规则 · 未接模型</span></div><div className="chat-tabs">{['对话', '执行反馈', '能力边界'].map(t => <button className={chatTab === t ? 'active' : ''} key={t} onClick={() => setChatTab(t)}>{t}</button>)}</div>{chatTab === '对话' ? <><div className="chat-messages">{chat.map((m, i) => <div key={i} className={'chat-message ' + m.role}>{m.role === 'norma' && <span className="chat-orb"/>}<p>{m.text}</p></div>)}{busy && <div className="chat-message norma"><span className="chat-orb"/><p className="thinking">正在模拟执行…</p></div>}<div ref={chatEnd}/></div><div className="quick-prompts">{['打开 GPT', '暂停音乐', '保存情境'].map(t => <button disabled={busy} key={t} onClick={() => sendCommand(t)}>{t}</button>)}</div><form className={'norma-compose ' + (dragOver === 'norma' ? 'drop-active' : '')} onSubmit={e => { e.preventDefault(); sendCommand(); }} onDragOver={e => { e.preventDefault(); setDragOver('norma'); }} onDrop={e => drop(e, 'norma')}><RefChips ids={refs} target="norma"/><textarea autoFocus aria-label="对诺玛说" placeholder={voice ? '语音演示中…点击麦克风结束' : '说说你的想法，或给我一个指令…'} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            sendCommand();
        } }}/><div className="compose-bottom"><IconButton type="button" title="加入上下文引用" onClick={() => { const r = resources.find(r => !refs.includes(r.id)); if (r)
            addRef(r.id); }}><Paperclip size={17}/></IconButton><span className="tiny">{voice ? '模拟录入 · 麦克风未启用' : '只控制此演示桌面'}</span><IconButton type="button" title="语音演示" className={'icon-btn ' + (voice ? 'recording' : '')} onClick={() => { setVoice(!voice); if (voice)
            setInput('打开浏览器'); }}><Mic size={17}/></IconButton><button className="send-button" aria-label="发送给诺玛" disabled={!input.trim() || busy}><Send size={17}/></button></div></form></> : chatTab === '执行反馈' ? <div className="feedback-list">{logs.length ? logs.map(l => <div className="log-row" key={l.id}><Check size={16}/><div>{l.text}<small>{l.status} · {l.time}</small></div></div>) : <p className="empty-note">还没有执行记录。试着打开一个应用。</p>}</div> : <div className="capabilities"><h3>原型能做什么</h3><p>移动和缩放浮岛、打开模拟应用、建立本地引用、保存恢复情境、保存设置偏好。</p><h3>模拟展示</h3><p>模型对话、语音、音乐、消息、应用任务与交付回执。语音按钮不访问麦克风。</p><h3>尚未接入</h3><p>真实应用、账户、文件系统、模型、屏幕感知、系统控制与桌面全局快捷键。⌘/Ctrl J 仅在本页面生效。</p></div>}</>}
  </section></div>}
  {preview && <div className="overlay top-overlay" onPointerDown={e => { if (e.target === e.currentTarget)
        setPreview(null); }}><section className="modal preview-modal" role="dialog" aria-modal="true" aria-label="资源预览"><header className="modal-header"><div><span className="eyebrow">RESOURCE / LOCAL DEMO</span><h2>{resources.find(r => r.id === preview)?.name}</h2></div><IconButton title="关闭资源预览" onClick={() => setPreview(null)}><X size={18}/></IconButton></header><pre>{resources.find(r => r.id === preview)?.body}</pre><div className="preview-actions"><span className="tiny">示例内容 · 不读取本机文件</span><button onClick={() => { addRef(preview); setPreview(null); }}><Link size={14}/>引用到诺玛</button><button onClick={() => { addRef(preview, active); setPreview(null); }}>引用到 {active}</button></div></section></div>}
  {messageOpen && <div className="overlay top-overlay"><section className="modal message-modal" role="dialog" aria-modal="true" aria-label="通讯消息"><header className="modal-header"><h2>阿宁 · 通讯演示</h2><IconButton title="关闭消息" onClick={() => setMessageOpen(false)}><X size={18}/></IconButton></header><span className="tiny">仅示例通知原文 · 非真实聊天记录</span><p className="original-message">晚上一起吃饭？上次那家店，七点怎么样？</p><label>回复草稿<textarea value={reply} onChange={e => setReply(e.target.value)}/></label><button className="primary" disabled={!reply.trim()} onClick={() => setConfirmation({ title: '确认模拟回复', body: '收件人：阿宁\n正文：' + reply + '\n范围：仅本地演示记录，不会对外发送。', action: () => { setMessageOpen(false); log('message.send · 阿宁'); inform('模拟回复已记录，没有发送真实消息。'); } })}><Send size={15}/>检查并模拟发送</button></section></div>}
  {confirmation && <div className="overlay confirm-overlay"><section className="modal confirm-modal" role="alertdialog" aria-modal="true" aria-label={confirmation.title}><div className="confirm-symbol"><Shield size={23}/></div><h2>{confirmation.title}</h2><p>{confirmation.body}</p><div className="button-row"><button autoFocus onClick={() => { setConfirmation(null); log('action.cancel', '用户取消'); }}>取消</button><button className="primary" onClick={() => { const a = confirmation.action; setConfirmation(null); a(); }}>确认</button></div></section></div>}
  {toast && <div className="toast" role="status"><Check size={16}/>{toast}<IconButton title="关闭提示" onClick={() => setToast('')}><X size={14}/></IconButton></div>}
 </div></DesktopContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<App />);
