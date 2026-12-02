import test from 'node:test';import assert from 'node:assert/strict';import {parseIntent,reference,validateSnapshot} from '../src/engine.mjs';
test('natural language selects deterministic application controls',()=>{assert.equal(parseIntent('打开 Codex').app,'Codex');assert.equal(parseIntent('把浏览器和 GPT 并排').type,'combine');assert.equal(parseIntent('暂停音乐').type,'pause');assert.equal(parseIntent('恢复情境').type,'restore')});
test('unsupported high-risk commands do not execute',()=>{for(const t of ['删除所有文件','立即关机','支付100元'])assert.equal(parseIntent(t).type,'unsupported')});
test('message intent keeps draft and recipient separate from execution',()=>{assert.equal(parseIntent('回复：好的').type,'message');assert.equal(parseIntent('回复：好的').text,'好的')});
test('resource references deduplicate and reject unavailable IDs',()=>{assert.deepEqual(reference(['r1'],'r1',['r1']),['r1']);assert.deepEqual(reference([],'bad',['r1']),[])});
test('invalid or foreign application snapshots are rejected',()=>{assert.equal(validateSnapshot(null),false);assert.equal(validateSnapshot({name:'a',layout:{},apps:['system'],refs:[]}),false);assert.equal(validateSnapshot({name:'a',layout:{},apps:['GPT'],refs:[]}),true)});

import {readFileSync} from 'node:fs';
test('official V2 directory is preserved with all 36 settings leaves',()=>{const a=JSON.parse(readFileSync('src/directory.json'));const b=JSON.parse(readFileSync('reference/contracts/product-information-architecture.json'));assert.deepEqual(a,b);assert.equal(Object.keys(a.entries).length,3);assert.equal(Object.values(a.entries['产品设置'].children).flat().length,36)});
