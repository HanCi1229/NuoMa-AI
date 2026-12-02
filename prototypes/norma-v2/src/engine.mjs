// Explicit, deterministic demo commands. No model or operating-system connection.
export function parseIntent(text) {
 const t=text.trim();
 if(/删除|关机|支付/.test(t)) return {type:'unsupported',label:'高风险系统操作未接入；本原型不会执行该操作。'};
 if(/发送|回复/.test(t)) return {type:'message',label:'向阿宁回复',text:t.replace(/^.*?(回复|发送)(给阿宁)?[：:]?/, '')||'好的，晚上见。'};
 if(/设置/.test(t)) return {type:'settings',label:'打开产品设置'};
 if(/恢复|回到/.test(t)) return {type:'restore',label:'恢复最近保存的情境'};
 if(/保存|先放放/.test(t)) return {type:'save',label:'保存当前情境'};
 if(/并排|组合/.test(t)) return {type:'combine',label:'并排 GPT 与浏览器'};
 if(/打开|切换|启动/.test(t)) {
 const app=/codex/i.test(t)?'Codex':/浏览器|网页/.test(t)?'浏览器':/gpt/i.test(t)?'GPT':null;
 if(app)return {type:'open',app,label:`打开 ${app} 演示窗口`};
 }
 if(/暂停|停下.*音乐/.test(t))return {type:'pause',label:'暂停音乐演示'};
 if(/音乐|播放|放首/.test(t))return {type:'play',label:'播放音乐演示'};
 if(/专注|勿扰/.test(t))return {type:'dnd',label:'开启安静陪伴'};
 if(/休息|桌面|收起.*应用/.test(t))return {type:'desktop',label:'收起主应用，回到桌面'};
 if(/文件|资料|资源/.test(t))return {type:'resources',label:'展开关联资源'};
 return {type:'chat',label:/累|烦|难过/.test(t)?'那就先缓一缓。我陪你待会儿，事情可以慢一点。':'我在。你可以说“打开 GPT”“并排浏览器”“暂停音乐”或“保存情境”。当前对话由演示规则生成，尚未连接模型。'};
}
export const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
export function reference(ids,id,validIds){return validIds.includes(id)?[...new Set([...ids,id])]:ids;}
export function validateSnapshot(s){return !!s && typeof s.name==='string' && s.layout && typeof s.layout==='object' && Array.isArray(s.apps) && s.apps.every(a=>['GPT','Codex','浏览器'].includes(a)) && Array.isArray(s.refs);}
