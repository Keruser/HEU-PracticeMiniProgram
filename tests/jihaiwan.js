// Shared IDs must retain the existing user's progress and the document's option order.
const assert=require('node:assert/strict');
module.exports=function({run,bank}){
 const topic=bank.filter(q=>q.jh).sort((a,b)=>a.jh.ch-b.jh.ch||a.jh.no-b.jh.no);
 const counts=qs=>['single','multiple','judge'].map(t=>qs.filter(q=>q.type===t).length);
 assert.equal(bank.length,748);
 assert.deepEqual(counts(bank),[363,241,144]);
 assert.equal(topic.length,186);
 assert.deepEqual(counts(topic),[87,57,42]);
 assert.deepEqual(Array.from(topic.filter(q=>q.id[0]!=='J'),q=>q.id),['Y061','Y062','Y020','Y025','G118']);
 assert.deepEqual([...new Set(topic.map(q=>q.jh.ch))],[3,4,5,6,7,9,10,11,12,13,14,15,16,17]);
 assert.equal(new Set(topic.map(q=>q.jh.ch+'/'+q.jh.no)).size,186);
 for(const q of topic){
  const j=q.jh;
  assert.deepEqual([...j.order].sort(),Array.from(q.options,o=>o.key));
  if(q.type==='judge'){
   assert.equal(q.answerText[0],j.answer==='√'?'正确':'错误');
  }else{
   assert.deepEqual(Array.from(j.order,k=>q.options.find(o=>o.key===k).text),[...j.options]);
   assert.equal(Array.from(j.order,(k,n)=>q.answer.includes(k)?'ABCD'[n]:'').join(''),j.answer,q.id);
  }
 }
 const a=run();
 a.check('济海湾专题');a.check('/ 276 题已练');
 a.press('scope','choose:J:home');a.check('/ 186 题已练');
 a.press('setup:seq','start');
 assert.deepEqual(a.state().session.ids,Array.from(topic,q=>q.id));
 a.check('第三章 · 第 1 题');assert.ok(!a.visible().includes('source:J0301'));
 a.press('opt:J0301:A','source:J0301');a.check('原文参考答案');a.check('A. 坚持党的全面领导');
 a.back();a.press('leave','pause','chapters:home','chapter:J14:home');a.check('/ 16 题已练');
 a.press('quick','replace','grid','jump:10');a.check('G118');a.check('第十四章 · 第 11 题');
 assert.deepEqual(a.state().session.orders.G118,['D','A','B','C']);
 a.press('opt:G118:A','opt:G118:B','opt:G118:C','check');a.check('答案 BCD');
 a.press('source:G118');a.check('B. 听党指挥');a.check('D. 作风优良');
 a.back();a.press('proof:G118');a.check('G118_40.jpg');a.back();
 a.press('grid','jump:12','opt:J1413:A','check');a.check('回答正确');a.check('参考答案只给出一项');
 a.press('leave','pause');
 const b=run(a.storage);
 b.check('济海湾专题 · 第十四章');b.press('resume');b.check('J1413');
 b.press('grid','end','finish','inspect:0');b.check('答案 BCD');b.press('detailBack','nav:home');
 b.press('scope','choose:G:home');b.check('/ 246 题已练');
 assert.equal(b.state().seen.G118.n,1);
 b.press('setup:seq','cfg:scope','choose:J:config','chapters:config','chapter:J12:config','start','grid','jump:2');
 b.check('Y020');b.press('opt:Y020:A');b.check('答案 B');b.check('雨课堂');b.press('source:Y020');b.check('B. 生态环境变化');
 b.back();b.press('leave','pause','nav:banks','bankFilter:J');b.check('共 186 题');
 b.press('chapters:banks','chapter:J14:banks');b.check('共 16 题');b.check('G118');
 b.press('detail:G118');b.check('BCD');b.press('source:G118');b.check('B. 听党指挥');b.back();
 b.press('detailBack','filter:judge');b.check('共 3 题');
 b.press('nav:home','chapters:home','chapter:J4:home','kind:judge','start','replace');
 assert.equal(b.state().session.ids.length,7);
 const d=run();
 d.press('prefs','switch:scramble','close','chapters:home','chapter:J14:home','quick','leave','pause');
 const snap=d.state();snap.session.orders.G118=['B','C','D','A'];
 const u=run(new Map([['study-2026-v2',JSON.stringify(snap)]]));
 u.press('resume','grid','jump:10','opt:G118:A','opt:G118:B','opt:G118:D','check');
 u.check('答案 ABD');u.check('你的答案　ACD');u.check('C. 忠于人民');u.check('B. 作风优良');
 u.press('source:G118');u.check('原文参考答案　<b>BCD');u.check('D. 听党指挥');
 const api=u.ctx.__test;
 const backup=api.parseBackup(api.backupText());
 assert.equal(backup.data.scope,'J14');
 assert.equal(backup.data.session.orders.G118.join(''),'BCDA');
 console.log('Jihaiwan: 14 chapters / 186 items, shared IDs, source answers, shuffle, resume and backup passed.');
};
