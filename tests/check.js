// Node-only, deterministic functional tests. No network, browser, or phone needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||path.join(__dirname,'../build/assets');
const code=f=>fs.readFileSync(path.join(root,f+'.js'),'utf8');
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['question-bank','essay-bank','shiroha'])vm.runInContext(code(f),ctx);
const initial={wrongBook:{},favorites:{}};
const engine=ctx.makeQuizEngine(initial,()=>{},()=>{});
const bank=engine.bank.questions;
let checks=0;
assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
assert.equal(bank.filter(q=>q.id.startsWith('Y')).length,106);
assert.equal(bank.filter(q=>q.id.startsWith('W')).length,40);
for(const q of bank){
 // Chapter 14 explicitly lists a single correct answer under 多选题. Keep this warning visible.
 assert.equal(engine.validateQuestion(q),q.id==='J1413'?'多选题只有一个答案':'正常',q.id);
 assert.deepEqual([...q.answerKeys],[...q.answer]);
 assert.deepEqual(Array.from(q.answer,k=>q.options.find(o=>o.key===k).text),[...q.answerText]);
 if(['Y','W','J'].includes(q.id[0])){
  assert.ok(q.sourceText&&q.sourceText.length>0,q.id);
 }else{
  assert.ok(q.proof?.length>0,q.id);
  for(const file of [...q.proof,...(q.proof2||[])])assert.ok(fs.statSync(path.join(root,file)).size>100,q.id+':'+file);
 }
 const set=new Set(q.answer);
 for(let n=0;n<2**q.options.length;n++){
   const chosen=q.options.filter((o,k)=>n&(1<<k)).map(o=>o.key).reverse();
   assert.equal(engine.grade(q,chosen),chosen.length===set.size&&chosen.every(i=>set.has(i)),q.id);
   checks++;
 }
}
for(const q of ctx.window.questionBank.review)for(const file of q.proof)assert.ok(fs.existsSync(path.join(root,file)));

// Validate short-answer essay bank (14 chapters, 76 questions, non-empty answers, outlines, and cloze markers)
const eb=ctx.window.essayBank;
assert.equal(eb.chapters.length,14);
assert.equal(eb.questions.length,76);
assert.equal(new Set(eb.questions.map(q=>q.id)).size,76);
for(const q of eb.questions){
 assert.ok(q.question&&q.question.length>2,q.id);
 assert.ok(Array.isArray(q.paragraphs)&&q.paragraphs.length>0,q.id);
 assert.ok(Array.isArray(q.outline)&&q.outline.length>0,q.id);
 assert.ok(q.paragraphs.some(p=>p.includes('**')),'missing cloze marker in '+q.id);
}
console.log(bank.length+' graded items ('+checks+' combos) and '+eb.chapters.length+' chapters / '+eb.questions.length+' essay items passed.');

const now=Date.now();let offset=0;
class Clock extends Date{static now(){return now+offset}}
function run(storage=new Map(),mockFetch=null){
 const events={},jobs={},elements={},fake=()=>({innerHTML:'',value:'',style:{setProperty(){}},classList:{contains(){return false},toggle(){}},focus(){},scrollIntoView(){},getBoundingClientRect(){return {bottom:500}}});
 const doc={documentElement:fake(),body:fake(),addEventListener(n,fn){events[n]=fn},querySelector(s){return elements[s]||(elements[s]=fake())}};
 const ctx={Date:Clock,console,document:doc,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout(f,d){jobs[d]=f;return d},clearTimeout(k){delete jobs[k]},setInterval(f){jobs.tick=f},addEventListener(){},scrollY:0,scrollTo(){},innerHeight:800,innerWidth:390};
 if(mockFetch)ctx.fetch=mockFetch;
 ctx.window=ctx;
 vm.createContext(ctx);
 for(const f of ['question-bank','essay-bank','shiroha','license','study'])vm.runInContext(f==='study'?code(f).replace('setInterval(tick,1000);', 'window.__test={optionView,answerText,aiCacheKey,buildAiUserMessage,checkExplanation,backupText,parseBackup};setInterval(tick,1000);'):code(f),ctx,{filename:f+'.js'});
 const visible=()=>elements['#layer'].innerHTML||elements['#app'].innerHTML;
 const state=()=>JSON.parse(storage.get('study-2026-v2')||'{}');
 function press(...actions){
  for(const act of actions){
   const tag=visible().split('<button ').slice(1).map(x=>x.split('>')[0]).find(s=>s.includes('data-do="'+act+'"'));
   assert.ok(tag&&!tag.includes('disabled'),act+' unavailable '+visible().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,260));
   const el={dataset:{do:act},classList:{contains:()=>false},closest(){return this}};
   events.click({target:el});
  }
 }
 const check=t=>assert.ok(visible().includes(t),'missing content: '+t);
 return {ctx,storage,press,check,events,visible,state,jobs,elements,back:ctx.quizBack};
}
require('./jihaiwan.js')({run,bank});
const a=run();
a.check('核心题库');a.press('quick','opt:G001:B','star:G001','next','opt:G002:D','prev','proof:G001');a.check('G001_1.jpg');a.back();a.back();a.press('pause');
assert.equal(a.state().session.wrong,1);assert.equal(a.state().session.correct,1);
const b=run(a.storage);
b.press('resume');b.check('回答错误');b.press('grid','jump:10');
b.check('多选题');b.press('opt:G011:D','opt:G011:A','opt:G011:B','opt:G011:C','check');b.check('回答正确');
b.press('next','opt:G012:A','check');b.check('回答错误');b.press('grid','end','finish');b.check('50%');
b.press('inspect:0');b.check('回答错误');b.press('detailBack','nav:home','nav:review');b.check('错题本 2');b.press('review:favorite');b.check('G001');
for(let i=0;i<2;i++){
 b.press('setup:favorite','start','opt:G001:A','next','nav:home','nav:review','review:favorite');
}
b.check('错题本 1');
b.press('nav:home','prefs','askClearWrong','clearWrong','nav:review');b.check('错题本 0');
b.press('nav:home','scope','choose:F:home','kind:judge','start','opt:F021:A');b.check('回答正确');
b.press('leave','pause','setup:exam','type:judge','limit:10','minutes:15','start','replace');
let id=b.state().session.ids[0];b.press('opt:'+id+':A','next','prev');assert.ok(!b.visible().includes('回答正确'));
b.press('end','finish');b.check('10 分');b.press('inspect:0');b.check('回答正确');b.back();b.press('nav:home','setup:exam','limit:10','start','leave','pause');
offset=5000000;const countdown=run(b.storage);countdown.check('到时交卷');assert.equal(countdown.state().session,null);offset=0;
const c=run();c.press('prefs','switch:dark','switch:scramble','size:23','close','scope','choose:S:home','setup:rand','limit:10','start');
const session=c.state().session;assert.equal(session.ids.length,10);assert.ok(session.ids.every(i=>i.startsWith('S')));
c.press('leave','pause','nav:me','notes','noteItem:G183','proof:G183');c.check('同题另一处原卷');c.back();c.back();c.press('pending');c.check('不参与判分');c.back();
c.press('about','license');c.check('GENERAL PUBLIC LICENSE');c.back();
c.press('nav:banks','bankFilter:F','filter:judge','detail:F021','detailBack','nav:home','setup:read','limit:10','start','replace');c.check('参考答案');c.press('next','grid','jump:9','next','finish');assert.equal(Object.keys(c.state().seen).length,0);
const d=run();d.press('prefs','switch:advance','close','quick','opt:G001:A');d.jobs[900]();d.check('G002');
const e=run();e.press('quick','leave','pause','scope','choose:all:home','quick','replace');
assert.equal(e.state().session.ids.length,bank.length);
e.press('leave','pause','kind:judge','start','replace');assert.equal(e.state().session.ids.length,bank.filter(q=>q.type==='judge').length);
e.press('leave','pause','setup:exam','limit:10','start','replace','end','finish');e.check('0 分');
assert.equal(Object.keys(e.state().wrongBook).length,0);
e.press('nav:home','nav:me','notes','noteItem:G141','proof:G141');e.check('同题另一处原卷');e.check('荣辱与共');
const f=run();f.press('prefs','switch:scramble','close','quick','grid','jump:10');
const o=f.state().session.orders.G011;
assert.deepEqual(o.slice().sort(),['A','B','C','D']);
for(const key of o)f.press('opt:G011:'+key);
f.press('check');f.check('回答正确');f.check('ABCD');f.press('next','grid','jump:0');
f.press('opt:G001:A');f.check('回答正确');f.check('答案 '+'ABCD'[f.state().session.orders.G001.indexOf('A')]);

const g=run();
assert.ok(g.visible().includes('/ 276 题已练'));
g.press('scope','choose:Y:home');g.check('雨课堂习题');g.check('/ 106 题已练');
g.press('quick','opt:Y001:A');g.check('回答错误');g.check('雨课堂');assert.ok(!g.visible().includes('查看原卷'));
g.press('leave','pause','scope','choose:W:home');g.check('十五五纲要');g.check('/ 40 题已练');
g.press('quick','replace','opt:W001:A');g.check('回答正确');g.check('承前启后');

const oldStore=new Map([['study-2026-v1',JSON.stringify({wrongBook:{study:['G001','G002']}})]]);
const cleanApp=run(oldStore);
cleanApp.press('nav:review');cleanApp.check('错题本 0');

// Test Short-Answer Memorization (5th tab, flashcards, cloze, mastery, DeepSeek mnemonic & dictation check)
(async()=>{
 await require('./shuffle.js')({run,bank});
 const calls=[];
 const mockFetch=async(url,opts)=>{
  const body=JSON.parse(opts.body);
  calls.push({url,headers:opts.headers,body});
  const sys=body.messages[0].content;
  if(sys.includes('【核心依据】')){
   return {ok:true,status:200,json:async()=>({model:'deepseek-chat',choices:[{message:{content:'**【核心依据】** 承前启后、夯实基础、全面发力。\n\n**【错项辨析】** B选项混淆了表述。\n\n**【速记要点】** 记“承、夯、全”。'}}]})};
  }
  if(sys.includes('【速记口诀】')){
   return {ok:true,status:200,json:async()=>({model:'deepseek-chat',choices:[{message:{content:'**【踩分关键词】** 1.两个大局 2.新时代 3.两个结合\n\n**【速记口诀】** “大新实结”四步记。\n\n**【考场提示】** 别漏“两个结合”的完整表述。'}}]})};
  }
  return {ok:true,status:200,json:async()=>({model:'deepseek-chat',choices:[{message:{content:'**【预估踩分】** 命中 2/4 个要点，约 50%。\n\n**【已答对要点】** 两个大局、两个结合。\n\n**【漏答/偏差点】** 漏掉历史方位与实践基础。\n\n**【补救建议】** 补记“新时代”和“历史性成就”。'}}]})};
 };
 const aiStore=new Map([['study-2026-v2',JSON.stringify({ai:{key:'sk-test-123',baseUrl:'https://api.deepseek.com',model:'deepseek-flash',prompt:''}})]]);
 const h=run(aiStore,mockFetch);
 // Objective AI test
 h.press('scope','choose:W:home','quick','opt:W001:B','ai:W001:go');
 await new Promise(r=>setTimeout(r,20));
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'https://api.deepseek.com/chat/completions');
 assert.equal(calls[0].body.reasoning_effort,'none');
 h.check('AI 错题解析');h.check('承前启后');
 assert.ok(h.state().aiCache['view1|W001|ABCD|B']?.text.includes('承前启后'));
 // Upgrade and plan. No default highlights or compulsory selection.
 h.press('leave','pause','nav:essay');
 h.check('简答背诵');h.check('要背 0');h.check('参考 76');h.check('14 章');
 assert.ok(!h.visible().includes('※')&&!h.visible().includes('eStart:all'));
 h.press('eToggleCh:C01','eOpen:E003');h.check('参考答案');
 assert.ok(!h.visible().includes('<strong>')&&!h.visible().includes('eMark:'));
 h.press('eRefFav:E003','close','ePick:E001','ePick:E002');
 assert.deepEqual(h.state().essayPlan,['E001','E002']);
 assert.equal(h.state().essayDeck,null);
 h.press('eStart:rand');assert.deepEqual(h.state().essayDeck.ids.slice().sort(),['E001','E002']);
 h.back();h.press('eStart:all');h.check('E001');
 h.press('eStage:1');h.check('还没写提纲');
 h.press('eMode:cloze');h.check('还没有设置挖空词');
 h.press('eEdit:E001','eSeed');assert.ok(h.elements['#essay-outline'].value.includes('历史方位'));
 h.elements['#essay-outline'].value='两个大局\n历史方位\n<我的> & 两个结合';
 h.elements['#essay-words']={value:'本题没有这个词',focus(){}};h.press('eSaveEdit');h.check('编辑重点提纲');
 h.elements['#essay-words'].value='两个大局\n两个结合\n两个大局';h.press('eSaveEdit');
 h.check('class="cloze "');h.press('eCloze:0');h.check('class="cloze open"');
 h.press('eClozeToggle');assert.ok(!h.visible().includes('class="cloze "'));
 h.press('eMode:flash');h.check('我的重点提纲');h.check('&lt;我的&gt; &amp; 两个结合');
 h.press('eStage:2');h.check('完整答案');h.check('<strong>两个结合</strong>');
 assert.ok(!h.visible().includes('<strong>历史方位</strong>'));
 // Mark mastery & star
 h.press('eMark:E001:known','eStar:E001');
 assert.equal(h.state().essayMastery.E001,'known');
 assert.ok(h.state().essayFav.includes('E001'));
 // DeepSeek AI Mnemonic
 h.press('eMnem:E001:go');
 await new Promise(r=>setTimeout(r,20));
 assert.equal(calls.length,2);
 h.check('AI 速记口诀');h.check('大新实结');
 assert.ok(h.state().essayAiCache['mnem|E001']?.text.includes('大新实结'));
 // DeepSeek AI Dictation Check
 h.press('eDictToggle');
 h.elements['#essay-dict']={value:'两个大局和两个结合'};
 h.press('eDictRun:E001');
 await new Promise(r=>setTimeout(r,20));
 assert.equal(calls.length,3);
 assert.ok(calls[2].body.messages[1].content.includes('两个大局和两个结合'));
 h.check('预估踩分');h.check('命中 2/4 个要点');
 // Next card & weak filter excludes E001
 h.press('eNext');h.check('E002');
 h.back();h.check('1');
 h.press('eStart:weak');
 assert.ok(!h.state().essayDeck.ids.includes('E001'));
 assert.deepEqual(h.state().essayDeck.ids,['E002']);
 h.back();h.press('eStart:fav');assert.deepEqual(h.state().essayDeck.ids,['E001']);h.back();
 h.press('eOpen:E003');h.back();assert.deepEqual(h.state().essayDeck.ids,['E001']);
 h.press('ePick:E001');assert.equal(h.state().essayDeck,null);assert.equal(h.state().essayMastery.E001,'known');
 h.press('ePick:E001','eStartCh:C01','eNext','ePick:E002');
 assert.equal(h.state().essayDeck.idx,0);h.check('E001');h.back();
 const again=run(aiStore);
 again.press('nav:essay','eResume','eStage:1');again.check('历史方位');again.check('&lt;我的&gt;');
 again.back();again.press('eToggleCh:C01','eEdit:E002');
 again.elements['#essay-outline']={value:'临时草稿'};again.back();
 assert.equal(again.state().essayDrafts.E002.outline,'临时草稿');
 again.press('eEdit:E002','eCancelEdit');assert.ok(!again.state().essayDrafts.E002);
 again.press('ePickCh:C01');assert.equal(again.state().essayPlan.length,11);
 again.press('ePickCh:C01','eUnpickCh:C01');assert.equal(again.state().essayPlan.length,0);
 again.press('ePickAll','eApplyAll:on');assert.equal(again.state().essayPlan.length,76);
 again.press('ePickAll','eApplyAll:off');assert.equal(again.state().essayPlan.length,0);
 again.press('ePick:E001');
 const snap=again.state();
 let exported='';again.ctx.StudyFiles={save:t=>{exported=t},read:()=>{}};
 again.press('nav:me','backup','saveBackup');assert.ok(!exported.includes('sk-test-123')&&!exported.includes('aiCache'));
 again.ctx.studyFileResult('done','');
 again.press('nav:essay','eEdit:E001');
 again.elements['#essay-outline'].value='';again.elements['#essay-words'].value='';
 again.press('eSaveEdit','ePick:E001');assert.deepEqual(again.state().essayOutlines,{});assert.deepEqual(again.state().essayWords,{});
 again.press('nav:me','backup','readBackup');again.ctx.studyFileResult('read','{');
 assert.deepEqual(again.state().essayOutlines,{});
 const bad=JSON.parse(exported);bad.data.ai={key:'do not import'};again.ctx.studyFileResult('read',JSON.stringify(bad));
 assert.ok(!again.visible().includes('applyBackup'));
 again.ctx.studyFileResult('read',exported);again.check('确认恢复学习数据');again.press('applyBackup');
 assert.deepEqual(again.state(),snap);
 for(const learner of [b,c,e,f,g]){
  const x=run(learner.storage);let text='';
  x.ctx.StudyFiles={save:t=>{text=t}};
  x.press('nav:me','backup','saveBackup');
  x.ctx.studyFileResult('read',text);
  x.check('确认恢复学习数据');
 }
 const old={...snap,essayDeck:{name:'旧题单',ids:['E002','E001','E005'],idx:1}};
 for(const key of ['essayPlan','essayLegacy','essayDrafts','essayWords','essayOutlines'])delete old[key];
 const upgrade=run(new Map([['study-2026-v2',JSON.stringify(old)]]));
 upgrade.press('nav:essay');upgrade.check('上版背诵题单');upgrade.check('要背 0');
 upgrade.press('eLegacy','eLoadLegacy');upgrade.check('E001');
 for(const field of Object.keys(old))assert.deepEqual(upgrade.state()[field],old[field],field);
 upgrade.back();upgrade.press('eToggleCh:C01','ePick:E002');
 assert.equal(upgrade.state().essayDeck.idx,0);assert.deepEqual(upgrade.state().essayDeck.ids,['E001','E005']);
 console.log('v1.2.1 upgrade, selection, references, personal outlines, cloze, filtering, resume, backup/restore and DeepSeek mocks passed.');
})().catch(err=>{console.error(err);process.exit(1)});
