// Offline regression: ensure the renderer and AI request always use the same permutation.
const assert=require('node:assert/strict');
module.exports=async function({run,bank}){
 const test=run().ctx.__test;
 const alphabet='ABCDEF';
 function* permutations(keys){
  if(!keys.length){yield [];return}
  for(const key of keys)for(const rest of permutations(keys.filter(k=>k!==key)))yield [key,...rest];
 }
 let orders=0,combinations=0;
 for(const q of bank){
  const keys=q.options.map(o=>o.key);
  const seen=new Set();
  for(const ord of q.type==='judge'?[keys]:permutations(keys)){
   const right=ord.map((k,i)=>q.answer.includes(k)?alphabet[i]:'').join('');
   const rows=ord.map((k,i)=>alphabet[i]+'. '+q.options.find(o=>o.key===k).text);
   const v=test.optionView(q,[],false,ord);
   const raw=test.buildAiUserMessage(v);
   assert.ok(raw.includes('【选项】\n'+rows.join('\n')+'\n'));
   assert.ok(!raw.includes('【漏选】')&&!raw.includes('【误选】'));
   assert.equal(v.right.map(r=>r.letter).join(''),right);
   if(q.type!=='judge')assert.ok(raw.includes('【正确答案】'+right+'（'));
   for(let mask=0;mask<1<<keys.length;mask++){
    const chosen=keys.filter((k,i)=>mask&(1<<i)).reverse();
    const view=test.optionView(q,chosen,true,ord);
    const pick=ord.map((k,i)=>chosen.includes(k)?alphabet[i]:'').join('');
    const ck=test.aiCacheKey(view);
    assert.ok(!seen.has(ck));seen.add(ck);
    assert.equal(view.mine.map(r=>r.letter).join(''),pick);
    assert.equal(view.wrong.map(r=>r.letter).join(''),[...pick].filter(k=>!right.includes(k)).join(''));
    assert.equal(view.missed.map(r=>r.letter).join(''),pick?[...right].filter(k=>!pick.includes(k)).join(''):'');
    if(q.type!=='judge'&&pick)assert.equal(test.answerText(q,view.mine),pick);
    combinations++;
   }
   orders++;
  }
 }
 console.log('Checked '+orders+' layouts and '+combinations+' layout/answer combinations.');
 const key='study-2026-v2';
 const seed=run();
 seed.press('prefs','switch:scramble','close','quick','grid','jump:14','leave','pause');
 const base=seed.state();
 base.ai.key='placeholder-for-stub';base.ai.prompt='自定义指令';
 base.aiCache['G015|ACD']={text:'stale ABC',model:'old',t:1};
 const calls=[];
 const reply=text=>({ok:true,json:async()=>({model:'stub',choices:[{message:{content:text}}]})});
 let output='正确答案为 A、C、D。你误选了B“社会责任”，漏选C“民族抱负”。';
 const mock=async(url,opts)=>{const req=JSON.parse(opts.body);calls.push(req);return reply(output)};
 const settle=()=>new Promise(r=>setImmediate(r));
 function start(order,state=base,send=mock){
  const data=JSON.parse(JSON.stringify(state));
  data.session=JSON.parse(JSON.stringify(base.session));
  data.session.orders.G015=order.split('');
  const x=run(new Map([[key,JSON.stringify(data)]]),send);
  x.press('resume','opt:G015:A','opt:G015:C','opt:G015:D','check');return x;
 }
 const h=start('CDBA');
 h.check('答案 ACD');h.check('你的答案　ABD');h.check('B. 社会责任');h.check('C. 民族抱负');
 assert.ok(!h.visible().includes('stale ABC'));
 h.press('ai:G015:go');await settle();
 const msg=calls[0].messages[1].content;
 assert.ok(calls[0].messages[0].content.startsWith('自定义指令'));
 for(const line of [
   '【选项】\nA. 世界责任\nB. 社会责任\nC. 民族抱负\nD. 人民立场',
   '【正确答案】ACD（A. 世界责任；C. 民族抱负；D. 人民立场）',
   '【我的作答】ABD（A. 世界责任；B. 社会责任；D. 人民立场）',
   '【误选】B. 社会责任','【漏选】C. 民族抱负'
 ])assert.ok(msg.includes(line),line);
 h.check(output);assert.ok(h.state().aiCache['view1|G015|CDBA|ABD']);
 const cache=h.state();const same=start('CDBA',cache);same.check(output);
 const other=start('ABCD',cache);other.check('答案 ABC');other.check('你的答案　ACD');
 assert.ok(!other.visible().includes(output)&&!other.visible().includes('stale ABC'));
 output='标准答案为ABC。你误选了D“社会责任”，漏选B“民族抱负”。';
 other.press('ai:G015:go');await settle();other.check(output);
 assert.ok(calls[1].messages[1].content.includes('【正确答案】ABC（A. 人民立场；B. 民族抱负；C. 世界责任）'));
 assert.equal(Object.keys(other.state().aiCache).length,3);
 const v=test.optionView(bank.find(q=>q.id==='G015'),['A','C','D'],true,[...'CDBA']);
 for(const bad of ['正确答案是 ABC。','正确选项为 A、B、C','你误选了 D。','你漏选了 B。','D“社会责任”是干扰项'])assert.throws(()=>test.checkExplanation(bad,v),/已拦截/);
 for(const good of ['正确答案为A、C、D。','正确选项A“世界责任”、C“民族抱负”、D“人民立场”','你误选B“社会责任”，漏选C“民族抱负”。'])test.checkExplanation(good,v);
 const mismatch=start('CDBA');mismatch.press('ai:G015:go');await settle();
 mismatch.check('已拦截');assert.ok(!mismatch.state().aiCache['view1|G015|CDBA|ABD']);
 // Preserving the permutation across completion, relaunch, review and a JSON round trip.
 h.press('grid','end','finish','inspect:0');
 h.check('答案 ACD');h.check('你的答案　ABD');h.check('你误选了B');
 assert.deepEqual(h.state().records[0].answers[0],['G015',['A','C','D'],false,'CDBA']);
 const resumed=run(h.storage,mock);
 resumed.press('nav:me','history','result:0','inspect:0');resumed.check('答案 ACD');resumed.check('你误选了B');
 const legacy=h.state();legacy.records[0].answers[0].pop();
 const legacyH=run(new Map([[key,JSON.stringify(legacy)]]),mock);
 legacyH.press('nav:me','history','result:0','inspect:0');legacyH.check('答案 ABC');
 assert.ok(!legacyH.visible().includes('你误选了B'));
 const shot=h.ctx.__test.backupText();assert.ok(h.ctx.__test.parseBackup(shot));
 const broken=JSON.parse(shot);broken.data.records[0].answers[0][3]='AAAA';
 assert.throws(()=>h.ctx.__test.parseBackup(JSON.stringify(broken)));
 // Same choice IDs in the exam flow and exam review; no answers exposed before submission.
 const exam=JSON.parse(JSON.stringify(base));Object.assign(exam.session,{ids:['G015'],idx:0,orders:{G015:[...'CDBA']},exam:true,mode:'exam',deadline:Date.now()+300000});
 const ex=run(new Map([[key,JSON.stringify(exam)]]),mock);
 ex.press('resume','opt:G015:D','opt:G015:A','opt:G015:C');
 assert.ok(!ex.visible().includes('ai:G015:go'));
 ex.press('end','finish','inspect:0');ex.check('答案 ACD');ex.check('你的答案　ABD');
 output='正确答案为ACD。';ex.press('ai:G015:go');await settle();ex.check(output);assert.equal(calls.at(-1).messages[1].content,msg);
 // A late reply must never be inserted into a different card.
 let resolve;const delayed=start('CDBA',base,()=>new Promise(r=>{resolve=r}));
 delayed.press('ai:G015:go','next');delayed.check('G016');
 resolve(reply('late-response'));await settle();assert.ok(!delayed.visible().includes('late-response'));
 delayed.press('prev');delayed.check('late-response');
 const read=JSON.parse(JSON.stringify(base));read.session.read=true;read.session.orders.G015=[...'CDBA'];
 const unmarked=run(new Map([[key,JSON.stringify(read)]]),mock);unmarked.press('resume','ai:G015:go');await settle();
 const unmarkedMsg=calls.at(-1).messages[1].content;
 assert.ok(unmarkedMsg.includes('【我的作答】未作答')&&unmarkedMsg.includes('【正确答案】ACD')&&!unmarkedMsg.includes('【漏选】'));
 const one=JSON.parse(JSON.stringify(base));one.session.idx=0;one.session.orders.G001=[...'BDAC'];
 const single=run(new Map([[key,JSON.stringify(one)]]),mock);
 output='正确答案为C。';single.press('resume','reveal','ai:G001:go');await settle();single.check(output);
 const oneMsg=calls.at(-1).messages[1].content;
 assert.ok(oneMsg.includes('【正确答案】C（C. 共产主义）')&&oneMsg.includes('【我的作答】未作答'));
 console.log('G015: ACD vs ABD, extra B / missing C. Cache, delayed replies, exam, history, backup and reveal passed.');
};
