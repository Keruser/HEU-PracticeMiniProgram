// Offline-first phone UI, session persistence, short-answer memorization, and optional DeepSeek AI for Shiroha Quiz. GPL-3.0.
'use strict';
(function(){
const $=s=>document.querySelector(s), app=$('#app'), layer=$('#layer');
const KEY='study-2026-v2';
const DEFAULT_AI_URL='https://api.deepseek.com/chat/completions';
const DEFAULT_AI_MODEL='deepseek-flash';
const DEFAULT_AI_PROMPT=`你是高校思政课（《习近平新时代中国特色社会主义思想概论》《习近平法治思想》及“十五五”规划纲要）专业辅导老师，负责为大学生提供精准、简明、紧扣考点的错题解析。
请严格遵守以下要求：
1. 紧扣官方权威表述与教材原文，不编造文件出处，不说空话套话。
2. 按以下三部分结构输出（总字数控制在250—350字以内，适合手机竖屏快速阅读）：
【核心依据】用1—2句话说明正确答案的理论出处或关键原文。
【错项辨析】若学生有误选或漏选，重点指出所选错误项或漏选项错在哪里（如偷换概念、时间或数据错位、以偏概全、定位混淆）；若未作答，则分析最易混淆的1—2个干扰项。
【速记要点】提炼1条关键词对比或记忆口诀，帮助考前快速记住。`;
const ESSAY_MNEMONIC_PROMPT=`你是高校思政课（《习近平新时代中国特色社会主义思想概论》）考前背诵辅导老师，擅长把长简答题压缩成考场高分速记卡片。
请严格基于提供的标准答案（不得编造教材外要点），按以下三部分输出（总字数控制在220字以内，适合手机竖屏速记）：
【踩分关键词】用“序号+短语”提炼每条得分点的核心词。
【速记口诀】编1条简短好记的串联口诀，并标注每个字对应的要点。
【考场提示】用1句话提醒最容易漏掉的限定词或易混点。`;
const ESSAY_DICTATION_PROMPT=`你是高校思政课阅卷老师，负责批改学生的简答题默写抽查。
请将【学生默写】与【标准答案】逐条比对，客观直接，按以下四部分输出（总字数控制在280字以内）：
【预估踩分】给出命中要点数与预估得分率（如：命中 3/5 个要点，约 60%）。
【已答对要点】简明列出学生已经答到的得分点。
【漏答/偏差点】逐条指出遗漏的核心关键词或表述不准确之处，并给出规范提法。
【补救建议】用1句话指出下次背诵最该补牢的1—2个点。`;
let storageOK=true, timerToast=0, timerNext=0, screen='home',modal='', detail=null,returnTo='home',scrollBefore=0,
 review='wrong', query='', bankFilter='all', typeFilter='all', pageSize=20, config=null, detailPrev=null,
 aiRevealKey=false, aiTestMsg='', aiTesting=false,
 essayQuery='', essayOpenCh='', essayMode='flash', essayStage=0, essayClozeAll=false, essayClozeOpen=new Set(),
 essayDictOpen=false, essayDictText='';
const aiRuntime=Object.create(null);
const essayMnemRuntime=Object.create(null);
const essayDictRuntime=Object.create(null);
const icons={
 book:'M12 6Q7 2.5 2 5v14q5-2.5 10 1 5-3.5 10-1V5q-5-2.5-10 1v14',
 home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 files:'M4 5v14m5-16v16m4-15 4-1 4 15-4 1zM2 21h20',
 check:'m5 12 4 4L19 6',close:'M6 6l12 12M18 6 6 18',
 play:'m7 4 13 8L7 20z',next:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',back:'m14 5-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 stats:'M4 20v-7m8 7V4m8 16V9',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18m0-14v5l3 2',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Zm-2 5 5.5 5.5',
 star:'m12 2.7 3 6.05 6.7.98-4.85 4.73 1.15 6.67-6-3.15-6 3.15 1.15-6.67L2.3 9.73 9 8.75Z',
 person:'M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM4 21v-2c0-3 3.5-5 8-5s8 2 8 5v2Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'m3 6 1.6 1.6L8 4M11 6h10m-18 6 1.6 1.6L8 10m3 2h10M3 18l1.6 1.6L8 16m3 2h10',
 wrong:'M5 3h13a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2Zm-1 15h16m-10-10 4 4m-4 0 4-4',
 random:'M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 exam:'M8 4H5v17h14V4h-3M9 3h6v4H9zm0 9h6m-6 4h4',
 single:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM9 12l2 2 4-4',
 multiple:'M7 3h14v14H7zM3 7v14h14m-6-11 2 2 4-4',
 judge:'m2 12 3 3 5-6m4 0 7 7m0-7-7 7',
 tune:'M3 6h5m4 0h9M3 18h9m4 0h5M3 12h11m4 0h3M8 4v4m8 2v4m-2 2v4',
 info:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0Zm-9-1v5m0-9v.3',
 paper:'M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6m-6 4h6',
 bulb:'M9 17v-1a7 7 0 1 1 6 0v1Zm1 4h4', redo:'M3 10a9 9 0 1 1 2 8m-2-14v6h6',
 spark:'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z',
 edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]||icons.book}"/></svg>`;
function toast(s){const t=$('#toast');t.textContent=s;t.className='show';clearTimeout(timerToast);timerToast=setTimeout(()=>t.className='',2100)}
function load(){let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){storageOK=false}
 const base={wrongBook:{},favorites:{},records:[],seen:{},day:{},scope:'core',font:18,dark:false,advance:false,scramble:false,session:null,showProof:true,
  ai:{key:'',baseUrl:DEFAULT_AI_URL,model:DEFAULT_AI_MODEL,prompt:''},aiCache:{},
  essayMastery:{},essayFav:[],essayAiCache:{},essayDeck:null,essayLegacy:null,essayOutlines:{},essayWords:{},essayDrafts:{}};
 const merged=Object.assign(base,saved);
 merged.ai=Object.assign({key:'',baseUrl:DEFAULT_AI_URL,model:DEFAULT_AI_MODEL,prompt:''},saved.ai||{});
 merged.aiCache=(saved.aiCache&&typeof saved.aiCache==='object')?saved.aiCache:{};
 merged.essayMastery=(saved.essayMastery&&typeof saved.essayMastery==='object')?saved.essayMastery:{};
 merged.essayFav=Array.isArray(saved.essayFav)?saved.essayFav:[];
 merged.essayAiCache=(saved.essayAiCache&&typeof saved.essayAiCache==='object')?saved.essayAiCache:{};
 return merged;
}
const st=load();
const unreadableAtStartup=!storageOK;
function save(){if(unreadableAtStartup){toast('原数据读取异常，已暂停写入，请重启应用');return}try{const {banks,...keep}=st;localStorage.setItem(KEY,JSON.stringify(keep));storageOK=true}catch(e){storageOK=false;toast('设备存储不可用，进度暂时无法保存')}}
const E=makeQuizEngine(st,save,toast), esc=E.esc, list=E.bank.questions, byId=new Map(list.map(q=>[q.id,q]));
const essayBank=window.essayBank||{chapters:[],questions:[]};
const essayChapters=essayBank.chapters||[], essayList=essayBank.questions||[];
const essayById=new Map(essayList.map(q=>[q.id,q]));
function validDeck(d){return d&&Array.isArray(d.ids)&&d.ids.length&&d.ids.every(id=>essayById.has(id))&&Number.isInteger(d.idx)&&d.idx>=0&&d.idx<d.ids.length}
if(!validDeck(st.essayDeck))st.essayDeck=null;
if(!validDeck(st.essayLegacy))st.essayLegacy=null;
// Keep the last 1.2.1 deck intact, but never silently pick its contents for the user.
if(!Array.isArray(st.essayPlan)){
 st.essayPlan=[];
 if(st.essayDeck){st.essayLegacy=st.essayDeck;st.essayDeck=null}
}else st.essayPlan=[...new Set(st.essayPlan.filter(id=>essayById.has(id)))];
for(const field of ['essayOutlines','essayWords','essayDrafts'])if(!st[field]||typeof st[field]!=='object')st[field]={};
const bankNames={core:'核心题库',J:'济海湾专题',G:'习思想概论',F:'法治思想',Y:'雨课堂习题',W:'十五五纲要',S:'补充练习',all:'全部题库'};
const modeNames={seq:'顺序练习',rand:'随机练习',exam:'模拟考试',read:'背题模式',wrong:'错题重练',favorite:'收藏练习',retry:'本轮错题',special:'专项练习'};
const kinds=['single','multiple','judge'],letters='ABCDEFGHIJ';
const sourceNames=['','考试题及答案 (1).pdf','题库试题 (1).pdf','题库3.pdf','题库1.pdf','雨课堂课堂习题','十五五规划纲要第一篇','济海湾专题_分章考题'];
const sets={all:list,core:list.filter(q=>q.id[0]==='G'||q.id[0]==='F')};for(let k of ['G','F','Y','W','S'])sets[k]=list.filter(q=>q.id[0]===k);
// J includes five shared IDs. The chapter range is saved in the existing scope field.
sets.J=list.filter(q=>q.jh).sort((a,b)=>a.jh.ch-b.jh.ch||a.jh.no-b.jh.no);
const topicScopes=['J'];
for(const q of sets.J){
 const key='J'+q.jh.ch;
 if(!sets[key]){sets[key]=[];topicScopes.push(key)}
 sets[key].push(q);
}
const isTopic=key=>topicScopes.includes(key);
const topicChapter=key=>key==='J'?'全部章节':sets[key][0].jh.chapter;
const scopeName=key=>bankNames[key]||bankNames.J+' · '+topicChapter(key);
const topicPosition=q=>q.jh.chapter+' · 第 '+q.jh.no+' 题';
if(!Object.prototype.hasOwnProperty.call(sets,st.scope))st.scope='core';
if(st.session&&(!st.session.ids||!st.session.ids.length||st.session.ids.some(id=>!byId.has(id))))st.session=null;
function dateKey(){let d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function percent(n,total){return total?Math.round(n*100/total)+'%':'—'}
const doneCount=a=>a.filter(q=>st.seen[q.id]).length;
const wrongList=()=>E.getWrongEntries().filter(e=>e.status!=='已掌握').reverse().map(e=>byId.get(e.id)).filter(Boolean);
const favorites=()=>E.getFavoriteIdsV27().slice().reverse().map(id=>byId.get(id)).filter(Boolean);
function picked(a){let total=0,correct=0;for(let q of a){let s=st.seen[q.id];if(s){total+=s.n;correct+=s.c}}return {total,correct}}
function applyTheme(){document.documentElement.classList.toggle('dark',st.dark);document.documentElement.style.setProperty('--size',st.font+'px');$('meta[name=theme-color]').content=st.dark?'#171818':'#f7f6f2'}
const button=(act,text,cls='',extra='')=>`<button type="button" class="${cls}" data-do="${act}" ${extra}>${text}</button>`;
const round=(act,ic,label,cls='')=>button(act,ico(ic),'round '+cls,`aria-label="${esc(label)}"`);
const badge=(ic,c='')=>`<span class="badge ${c}">${ico(ic)}</span>`;
const label=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`;
const tag=q=>label(E.TYPE_LABEL[q.type],{single:'',multiple:'blue',judge:'green'}[q.type]);
const track=(n,total)=>`<div class="track"><i style="width:${total?n/total*100:0}%"></i></div>`;
const section=(t,extra='')=>`<div class="section between"><h2>${t}</h2>${extra}</div>`;
const line=(act,icon,name,desc='',end='',color='')=>button(act,badge(icon,color)+`<span class="fill"><b>${name}</b>${desc?'<small>'+desc+'</small>':''}</span><span class="trail">${end}${ico('next')}</span>`,'listrow');
const blank=(ic,t,d='')=>`<div class="empty">${ico(ic)}<h3>${t}</h3>${d}</div>`;
const gap='<div class="gap"></div>';
const metrics=values=>`<div class="card metrics num">${values.map(([n,l])=>`<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>`;
function switcher(k,name,desc=''){return button('switch:'+k,`<span class="fill"><b>${name}</b>${desc?'<small>'+desc+'</small>':''}</span><span class="switch ${st[k]?'on':''}"></span>`,'listrow','role="switch" aria-checked="'+st[k]+'"')}
function nav(){return `<nav class="fixed tabs">${[['home','home','练习'],['banks','files','题库'],['essay','bulb','背诵'],['review','wrong','复习'],['me','person','我的']].map(([k,ic,t])=>button('nav:'+k,ico(ic)+t,screen===k?'on':'')).join('')}</nav>`}
function title(s,extra=''){return `<header class="top between"><h1>${s}</h1>${extra}</header>`}
function sheet(name,body,foot='',kind='sheet'){
 modal=kind;document.body.style.overflow='hidden';layer.innerHTML=`<div class="shade"><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="heading between"><h2>${esc(name)}</h2>${round('close','close','关闭')}</div><div class="scroll">${body}</div>${foot?'<div class="actions">'+foot+'</div>':''}</section></div>`}
function hide(){modal='';layer.innerHTML='';document.body.style.overflow=''}
function confirmBox(name,text,action,go='确认',cancel='取消'){sheet(name,`<p>${text}</p>`,`<div class="grid2">${button('close',cancel,'ghost')}${button(action,go,'primary')}</div>`,'confirm')}
function go(s,scroll=0){clearTimeout(timerNext);hide();screen=s;render();window.scrollTo(0,scroll)}
// Persistent answers are bank keys. Only this projection knows what A, B, ... mean on screen.
function optionView(q,chosen=[],marked=false,ord=null){
 const bankOrder=q.options.map(o=>o.key);
 const order=Array.isArray(ord)&&ord.length===bankOrder.length&&bankOrder.every(key=>ord.includes(key))?ord:bankOrder;
 const rows=order.map((key,i)=>({
  key,letter:letters[i],text:q.options.find(o=>o.key===key).text,
  selected:chosen.includes(key),correct:q.answer.includes(key)
 }));
 const right=rows.filter(r=>r.correct),mine=marked?rows.filter(r=>r.selected):[];
 const wrong=mine.filter(r=>!r.correct),missed=mine.length?right.filter(r=>!r.selected):[];
 return {q,rows,right,mine,wrong,missed,marked};
}
function answerText(q,rows){
 if(!rows.length)return '未作答';
 return q.type==='judge'?rows[0].text:E.answerDisplay(rows.map(r=>r.letter));
}
function rowText(row){return row.letter+'. '+row.text}
function reviewOrder(entry){
 return entry&&typeof entry[3]==='string'?entry[3].split(''):null;
}
function aiCacheKey({q,rows,mine}){
 // v1.3.0 entries omit layout; neither a pending reply nor an old explanation can follow a reshuffle.
 return ['view1',q.id,rows.map(r=>r.key).join(''),mine.map(r=>r.letter).join('')].join('|');
}
function trimCache(obj,max=120){
 const keys=Object.keys(obj);
 if(keys.length<=max)return;
 keys.sort((a,b)=>(obj[a].t||0)-(obj[b].t||0));
 for(const k of keys.slice(0,keys.length-max))delete obj[k];
}
function formatAiText(raw){
 const safe=esc(String(raw||'').trim()).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
 return safe.split(/\n{2,}/).map(block=>'<p>'+block.replace(/\n/g,'<br>')+'</p>').join('');
}
function buildAiUserMessage({q,rows,right,mine,wrong,missed}){
 const list=items=>items.map(rowText).join('；');
 const describe=items=>q.type==='judge'?list(items):answerText(q,items)+'（'+list(items)+'）';
 const lines=[
  `【题型】${E.TYPE_LABEL[q.type]}（所属专题：${q.group}）`,
  `【题干】${q.question}`,
  `【选项】\n${rows.map(rowText).join('\n')}`,
  `【正确答案】${describe(right)}`,
  `【我的作答】${mine.length?describe(mine):'未作答，请勿假设我做过选择'}`
 ];
 if(mine.length){
  lines.push('【误选】'+(list(wrong)||'无'),'【漏选】'+(list(missed)||'无'));
 }
 if(q.note)lines.push('【题库附注】'+q.note);
 lines.push('上面的字母与选项文字已经按本次屏幕顺序配对，请严格按该顺序解析。不要自行重新排序或另猜答案。');
 return lines.join('\n');
}
// Reject an explicit conflicting answer or a mismatched verbatim label, without rewriting generated prose.
function checkExplanation(text,view){
 const clean=text.replace(/\*\*/g,'').replace(/[Ａ-Ｆ]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248));
 const mismatch=()=>{throw new Error('解析中的选项与本题不符，已拦截。请按本页答案复习，或重新解析。')};
 const stated=/(?:正确答案|标准答案|参考答案|本题应选|正确选项|本题答案)(?:】)?\s*(?:是|为|应为|[:：])?\s*[:：]?\s*([A-F](?:[\s、,，和及与]*[A-F])*)(?![A-Za-z])/g;
 let hit;
 while((hit=stated.exec(clean))){
  const statedKeys=hit[1].match(/[A-F]/g).sort().join('');
  const right=view.right.map(r=>r.letter).join('');
  // A list such as A“…”、C“…”、D“…” starts with a single annotated item.
  if([...statedKeys].some(k=>!right.includes(k)))mismatch();
  if(statedKeys!==right&&/^\s*(?:$|[。；！\n])/u.test(clean.slice(stated.lastIndex)))mismatch();
 }
 const picked=/(?:你|您|考生)(?:的)?(误选|错选|漏选)(?:了|的是|的是选项|项为|了选项)?\s*[:：]?\s*([A-F](?:[\s、,，和及与]*[A-F])*)(?![A-Za-z])/g;
 while((hit=picked.exec(clean))){
  const items=hit[1]==='漏选'?view.missed:view.wrong;
  if(hit[2].match(/[A-F]/g).some(k=>!items.some(r=>r.letter===k)))mismatch();
 }
 const quote=/(?:^|[^A-Za-z])([A-F])(?:项|选项)?[.．、\s]*[“「"]([^”」"\n]+)[”」"]/g;
 while((hit=quote.exec(clean))){
  const same=view.rows.filter(r=>r.text.trim()===hit[2].trim());
  if(same.length&&!same.some(r=>r.letter===hit[1]))mismatch();
 }
}
function normalizeAiUrl(raw){
 let u=String(raw||DEFAULT_AI_URL).trim()||DEFAULT_AI_URL;
 u=u.replace(/\/+$/,'');
 if(!/\/chat\/completions$/i.test(u))u+='/chat/completions';
 return u;
}
async function callDeepSeek(messages,overrideCfg){
 const cfg=overrideCfg||st.ai;
 const key=String(cfg.key||'').trim();
 const url=normalizeAiUrl(cfg.baseUrl);
 const model=String(cfg.model||DEFAULT_AI_MODEL).trim()||DEFAULT_AI_MODEL;
 if(!key)throw new Error('请先配置 DeepSeek API Key');
 if(!/^https:\/\//i.test(url))throw new Error('接口地址必须以 https:// 开头');
 if(typeof fetch!=='function')throw new Error('当前环境不支持网络请求');
 const isLegacyReasoner=model.includes('reasoner');
 const isV4Family=/^deepseek-(flash|v4)/i.test(model);
 const payload={model,messages,max_tokens:isLegacyReasoner?4096:1024};
 if(isV4Family)payload.reasoning_effort='none';
 if(!isLegacyReasoner)payload.temperature=0.3;
 let res;
 try{
  res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify(payload)});
 }catch(e){
  throw new Error('网络连接失败，请检查手机网络或接口地址');
 }
 if(!res.ok){
  if(res.status===401)throw new Error('API Key 无效或已过期（401），请检查设置');
  if(res.status===402)throw new Error('DeepSeek 账户余额不足（402），请充值后重试');
  if(res.status===429)throw new Error('请求过于频繁或触发限流（429），请稍后再试');
  let detailMsg='';
  try{const errJson=await res.json();detailMsg=errJson?.error?.message||''}catch(_){}
  throw new Error(`接口返回错误（${res.status}）${detailMsg?'：'+detailMsg.slice(0,80):''}`);
 }
 let data;
 try{data=await res.json()}catch(e){throw new Error('接口返回格式异常，无法解析 JSON')}
 const content=data?.choices?.[0]?.message?.content;
 if(!content||!String(content).trim())throw new Error('AI 未返回有效解析内容，请重试');
 return {text:String(content).trim(),model:data.model||model};
}
function currentAiContext(qid){
 const q=byId.get(qid);if(!q)return null;
 if(screen==='quiz'&&st.session&&current()&&current().id===qid){
  const a=st.session.answerState[qid];
  if(!a&&!st.session.read)return null;
  return optionView(q,a&&a.answered?a.chosen:[],!!(a&&a.answered),st.session.orders[qid]);
 }
 if(screen==='detail'&&detail&&detail.q.id===qid){
  return optionView(q,detail.entry?detail.entry[1]:[],!!detail.entry,detail.order);
 }
 return null;
}
async function explainWithAi(qid,force=false){
 const ctx=currentAiContext(qid);if(!ctx)return;
 if(!String(st.ai.key||'').trim()){toast('请先填写 DeepSeek API Key');aiSettings();return}
 const ck=aiCacheKey(ctx);
 if(aiRuntime[ck]&&aiRuntime[ck].loading)return;
 if(!force&&st.aiCache[ck])return;
 aiRuntime[ck]={loading:true,error:''};
 if(screen==='quiz')updateQuestion();else if(screen==='detail')render();
 const sysPrompt=(String(st.ai.prompt||'').trim()||DEFAULT_AI_PROMPT)+
  '\n本题可能启用了选项乱序。只按用户消息中给出的本次选项、正确答案、作答、误选和漏选解释。引用字母时必须与对应的选项内容一致。未作答时不要说学生误选或漏选。';
 const userMsg=buildAiUserMessage(ctx);
 try{
  const out=await callDeepSeek([{role:'system',content:sysPrompt},{role:'user',content:userMsg}]);
  checkExplanation(out.text,ctx);
  st.aiCache[ck]={text:out.text,model:out.model,t:Date.now()};
  trimCache(st.aiCache,120);save();
  delete aiRuntime[ck];
 }catch(err){
  aiRuntime[ck]={loading:false,error:err&&err.message?err.message:'解析失败，请稍后重试'};
 }
 const active=currentAiContext(qid);
 if(active&&aiCacheKey(active)===ck){
  if(screen==='quiz')updateQuestion();else if(screen==='detail')render();
 }
}
function readAiForm(){
 const keyEl=$('#ai-key'), urlEl=$('#ai-url'), modelEl=$('#ai-model'), promptEl=$('#ai-prompt');
 return {
  key:keyEl?keyEl.value.trim():st.ai.key,
  baseUrl:(urlEl?urlEl.value.trim():st.ai.baseUrl)||DEFAULT_AI_URL,
  model:(modelEl?modelEl.value.trim():st.ai.model)||DEFAULT_AI_MODEL,
  prompt:promptEl?promptEl.value.trim():st.ai.prompt
 };
}
function saveAiForm(silent=false){
 const form=readAiForm();
 if(!/^https:\/\//i.test(form.baseUrl)){toast('接口地址需以 https:// 开头');return false}
 st.ai={
  key:form.key,
  baseUrl:form.baseUrl,
  model:form.model,
  prompt:form.prompt===DEFAULT_AI_PROMPT.trim()?'':form.prompt
 };
 save();
 if(!silent)toast('AI 解析设置已保存');
 return true;
}
async function testAiConnection(){
 if(aiTesting)return;
 if(!saveAiForm(true))return;
 if(!st.ai.key){toast('请先填写 API Key');return}
 aiTesting=true;aiTestMsg='正在连接 DeepSeek…';aiSettings();
 try{
  const out=await callDeepSeek([{role:'user',content:'请只回复“连接成功”四个字。'}],st.ai);
  aiTestMsg='连接成功（模型：'+out.model+'）';
 }catch(err){
  aiTestMsg='测试失败：'+(err&&err.message?err.message:'未知错误');
 }finally{
  aiTesting=false;
  if(modal==='ai')aiSettings();
 }
}
function aiSettings(){
 const promptVal=st.ai.prompt||DEFAULT_AI_PROMPT;
 const body=`<div class="field"><label for="ai-key">DeepSeek API Key</label>
  <div class="inputrow"><input id="ai-key" type="${aiRevealKey?'text':'password'}" placeholder="sk-..." value="${esc(st.ai.key)}" autocomplete="off">
  ${button('aiToggleKey',aiRevealKey?'隐藏':'显示','ghost compact')}</div></div>
  <div class="field"><label>常用模型</label>${choices('aiModel',{'deepseek-flash':'deepseek-flash（推荐）','deepseek-v4-pro':'deepseek-v4-pro（旗舰）'},st.ai.model,'equal')}</div>
  <div class="field"><label for="ai-model">模型名称（可自定义）</label><input id="ai-model" type="text" value="${esc(st.ai.model||DEFAULT_AI_MODEL)}" autocomplete="off"></div>
  <div class="field"><label for="ai-url">接口地址（填 Base URL 或完整路径均可）</label><input id="ai-url" type="url" value="${esc(st.ai.baseUrl||DEFAULT_AI_URL)}" autocomplete="off"></div>
  <div class="field"><div class="between"><label for="ai-prompt" style="margin:0">客观题解析提示词（System Prompt）</label>${button('aiResetPrompt','恢复默认','link')}</div>
  <textarea id="ai-prompt">${esc(promptVal)}</textarea></div>
  ${aiTestMsg?'<div class="notice">'+esc(aiTestMsg)+'</div>':''}
  <p class="tip">API Key 与解析缓存仅保存在本机，同时供「客观题错题解析」及「简答题 AI 提炼口诀 / 默写抽查」使用。</p>`;
 const foot=`<div class="grid2">${button('aiTest',aiTesting?'测试中…':'测试连接','ghost',aiTesting?'disabled':'')}${button('aiSave','保存设置','primary')}</div>`;
 sheet('AI 助手设置（DeepSeek）',body,foot,'ai');
}
function aiPanel(view){
 const {q,marked,mine}=view;
 const ck=aiCacheKey(view);
 const run=aiRuntime[ck], cached=st.aiCache[ck], hasKey=!!String(st.ai.key||'').trim();
 if(run&&run.loading){
  return `<div class="aibox"><div class="between"><div class="row tight aititle">${ico('spark')}DeepSeek 正在解析…</div><small>${esc(st.ai.model||DEFAULT_AI_MODEL)}</small></div><p class="tip" style="margin-bottom:0">正在结合题干、选项与你的作答生成要点，请稍候。</p></div>`;
 }
 if(cached&&!(run&&run.error)){
  return `<div class="aibox"><div class="between"><div class="row tight aititle">${ico('spark')}AI 错题解析</div><div class="row tight"><small>${esc(cached.model||st.ai.model)}</small>${button('ai:'+q.id+':force','重新解析','link')}</div></div><div class="aibody">${formatAiText(cached.text)}</div></div>`;
 }
 if(run&&run.error){
  return `<div class="aibox"><div class="between"><div class="row tight aititle">${ico('spark')}AI 解析未完成</div>${button('aiOpen','检查设置','link')}</div><div class="aierr">${esc(run.error)}</div><div style="margin-top:10px">${button('ai:'+q.id+':force',ico('redo')+'重试解析','aibtn full')}</div></div>`;
 }
 const wrong=marked&&mine.length>0&&!E.grade(q,mine.map(r=>r.key));
 return `<div class="aibox"><div class="between"><span class="fill"><b style="font-size:14px">${wrong?'做错了？让 AI 帮你拆解干扰项':'需要进一步理解？'}</b><small style="display:block;margin-top:2px">${hasKey?'已配置 '+esc(st.ai.model||DEFAULT_AI_MODEL)+'，解析结果自动缓存':'尚未配置 API Key，点击前往设置'}</small></span>${button('ai:'+q.id+':go',ico('spark')+(hasKey?'解析':'去配置'),'aibtn compact')}</div></div>`;
}

// ===== Short-Answer Memorization (简答背诵) =====
function essayPlainAnswer(q){
 return q.paragraphs.map(p=>p.replace(/\*\*(.+?)\*\*/g,'$1')).join('\n');
}
function essayMasteryStats(items=essayList){
 let known=0,fuzzy=0,hard=0,unseen=0;
 for(const q of items){
  const m=st.essayMastery[q.id];
  if(m==='known')known++;else if(m==='fuzzy')fuzzy++;else if(m==='hard')hard++;else unseen++;
 }
 return {known,fuzzy,hard,unseen,total:items.length};
}
function isEssayFav(id){return st.essayFav.includes(id)}
function toggleEssayFav(id){
 const i=st.essayFav.indexOf(id);
 if(i>=0)st.essayFav.splice(i,1);else st.essayFav.push(id);
 save();
}
function essayMasteryTag(id){
 const m=st.essayMastery[id];
 if(m==='known')return label('已背熟','green');
 if(m==='fuzzy')return label('有点模糊','gold');
 if(m==='hard')return label('没记住','');
 return label('未背','neutral');
}
// Only an explicit selection enters a memorization deck. Reference lookup uses a sheet.
let essayFilter='all', editorId='', editorWasPreview=false;
const planned=id=>st.essayPlan.includes(id);
const plannedQuestions=()=>essayList.filter(q=>planned(q.id));
const perLine=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
const myOutline=q=>perLine(st.essayOutlines[q.id]);
const myTerms=q=>Array.from(new Set(perLine(st.essayWords[q.id]))).sort((a,b)=>b.length-a.length);
function normalizeDeck(){
 const d=st.essayDeck;
 if(!d)return;
 const current=d.ids[d.idx],before=d.ids.slice(0,d.idx).filter(planned).length;
 d.ids=d.ids.filter(planned);
 if(!d.ids.length){st.essayDeck=null;return}
 d.idx=d.ids.includes(current)?d.ids.indexOf(current):Math.min(before,d.ids.length-1);
}
function setPlan(qs,add){
 const chosen=new Set(st.essayPlan);
 for(const q of qs)if(add)chosen.add(q.id);else chosen.delete(q.id);
 st.essayPlan=essayList.filter(q=>chosen.has(q.id)).map(q=>q.id);
 normalizeDeck();save();
}
function redrawPlan(){
 const pos=scrollY, tabs=$('#plan-tabs');
 const before=tabs?tabs.getBoundingClientRect().bottom:0;
 render();
 const after=$('#plan-tabs');
 window.scrollTo(0,after&&before?Math.max(0,after.getBoundingClientRect().bottom+scrollY-before):pos);
}
function resetEssayCardState(){
 essayStage=0;essayClozeAll=false;essayClozeOpen=new Set();essayDictOpen=false;essayDictText='';
}
function startEssayDeck(name,items,startIdx=0){
 const ids=items.map(q=>q.id).filter(planned);
 if(!ids.length)return toast('没有可背的题，请先勾选要背的题目');
 st.essayDeck={name,ids,idx:Math.max(0,Math.min(startIdx,ids.length-1))};
 resetEssayCardState();save();go('essayStudy');
}
function curEssay(){
 const d=st.essayDeck;return d?essayById.get(d.ids[d.idx]):null;
}
function essayJump(i){
 const d=st.essayDeck;if(!d||i<0)return;
 if(i>=d.ids.length){st.essayDeck=null;save();go('essay');toast('本组背诵完成');return}
 d.idx=i;resetEssayCardState();save();go('essayStudy');
}
function renderEssayParagraphs(q,cloze=false){
 let idx=0;
 const words=myTerms(q);
 return essayPlainAnswer(q).split('\n').map(p=>{
  let out='',start=0;
  for(let i=0;i<p.length;){
   const term=words.find(w=>p.startsWith(w,i));
   if(!term){i++;continue}
   out+=esc(p.slice(start,i));
   if(cloze){
    const open=essayClozeAll||essayClozeOpen.has(idx);
    out+=`<button type="button" class="cloze ${open?'open':''}" aria-label="${open?esc(term):'揭晓关键词'}" data-do="eCloze:${idx++}">${esc(term)}</button>`;
   }else out+='<strong>'+esc(term)+'</strong>';
   start=i+=term.length;
  }
  return '<p>'+out+esc(p.slice(start))+'</p>';
 }).join('');
}
function outlineCard(q){
 const arr=myOutline(q);
 return `<section class="eoutline"><div class="between"><b>我的重点提纲</b>${button('eEdit:'+q.id,ico('edit')+'编辑','link')}</div>${arr.length?'<ul>'+arr.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="tip">还没写提纲。可以自己写，也可以载入参考提纲后修改。</p>'}</section>`;
}
function essayTips(q){
 return q.tips&&q.tips.length?'<div class="etips">'+q.tips.map(t=>'<p>'+esc(t.replace(/\*\*/g,''))+'</p>').join('')+'</div>':'';
}
function essayPreview(id){
 const q=essayById.get(id);if(!q)return;
 const yes=planned(id);
 sheet(yes?'要背 · '+id:'参考 · '+id,
  `<small>${esc(q.chapter)}</small><h2 class="eqtitle">${esc(q.question)}</h2>${outlineCard(q)}
  <div class="between section"><b>参考答案</b>${button('eRefFav:'+id,ico('star')+(isEssayFav(id)?'已收藏':'收藏'),isEssayFav(id)?'link star':'link')}</div><div class="eans">${renderEssayParagraphs(q)}</div>${essayTips(q)}`,
  `<div class="grid2">${yes?button('ePick:'+id,'移到参考','ghost')+button('eStudyOne:'+id,'从这题背','primary'):button('close','返回目录','ghost')+button('ePick:'+id,ico('check')+'加入背诵','primary')}</div>`,'preview');
}
let selectedOriginal='';
document.addEventListener('selectionchange',()=>{
 if(modal!=='editor'||typeof window.getSelection!=='function')return;
 const src=$('#original-answer'),s=window.getSelection();
 if(!src||!s||s.isCollapsed||!src.contains(s.anchorNode)||!src.contains(s.focusNode))return;
 const chosen=String(s).trim();
 if(!chosen)return;
 selectedOriginal=chosen;
 $('#original-choice').hidden=false;
 $('#chosen-fragment').textContent=chosen.length>28?chosen.slice(0,28)+'…':chosen;
});
function appendSelection(where){
 if(modal!=='editor'||!selectedOriginal)return;
 const target=$(where==='word'?'#essay-words':'#essay-outline');
 const extra=perLine(selectedOriginal).filter(x=>!perLine(target.value).includes(x));
 if(!extra.length){toast('已经添加过这段文字');return}
 const value=[target.value.trim(),...extra].filter(Boolean).join('\n');
 if(value.length>target.maxLength){toast('文字太长，请缩短选区');return}
 if(where==='word'&&!extra.every(w=>essayPlainAnswer(essayById.get(editorId)).includes(w))){toast('请在同一段内选取原词');return}
 target.value=value;
 $('#original-choice').hidden=true;
 selectedOriginal='';window.getSelection().removeAllRanges();
 target.scrollIntoView({block:'center'});toast(where==='word'?'已添加原词，记得保存':'已添加到提纲，记得保存');
}
function essayEditor(id){
 const q=essayById.get(id);if(!q)return;
 editorWasPreview=modal==='preview';editorId=id;selectedOriginal='';
 const draft=st.essayDrafts[id];
 const outline=draft?draft.outline:st.essayOutlines[id]||'',words=draft?draft.words:st.essayWords[id]||'';
 sheet('编辑重点提纲',
  `<small>${esc(q.chapterShort)} · ${id}</small><h3 class="eqtitle">${esc(q.question)}</h3>
  <div class="between"><b>我的提纲</b>${button('eSeed','载入参考提纲','link')}</div>
  <div class="field outline-input"><textarea id="essay-outline" aria-label="我的提纲" rows="5" maxlength="10000" placeholder="每行写一个要点，可自由增删、改写或留空">${esc(outline)}</textarea></div>
  <div class="between"><b>原文关键词</b><small>选填 · 每行一个</small></div>
  <div class="field outline-input"><textarea id="essay-words" aria-label="原文关键词" rows="3" maxlength="3000" placeholder="输入答案中的原词，用于高亮和挖空">${esc(words)}</textarea></div>
  <small>${draft?'已恢复上次草稿。':''}保存后只标出你填写的原词。清空并保存即可取消标记。</small>
  <details class="esource"><summary>查看参考答案，长按选字加入提纲</summary><div id="original-choice" hidden><small id="chosen-fragment"></small><div class="grid2">${button("eAddText:outline","加入提纲","soft compact")}${button("eAddText:word","设为挖空词","soft compact")}</div></div><div class="eans" id="original-answer">${essayPlainAnswer(q).split('\n').map(p=>'<p>'+esc(p)+'</p>').join('')}</div></details>`,
  `<div class="grid2">${button('eCancelEdit','放弃修改','ghost')}${button('eSaveEdit',ico('check')+'保存','primary')}</div>`,'editor');
}
function currentDraft(){
 return {outline:$('#essay-outline').value,words:$('#essay-words').value};
}
function leaveEditor(keep){
 const id=editorId;
 const d=currentDraft(),changed=d.outline!==(st.essayOutlines[id]||'')||d.words!==(st.essayWords[id]||'');
 if(keep&&changed)st.essayDrafts[id]=d;else delete st.essayDrafts[id];
 save();if(!storageOK)return;
 editorId='';hide();
 if(screen==='essayStudy')updateEssayStudy();else redrawPlan();
 if(editorWasPreview)essayPreview(id);
 if(keep&&changed&&storageOK)toast('已暂存草稿，点编辑可继续');
}
function saveEdit(){
 const q=essayById.get(editorId);if(!q)return;
 const {outline,words}=currentDraft(), unique=[...new Set(perLine(words))];
 const wrong=unique.find(w=>!essayPlainAnswer(q).includes(w));
 if(wrong){toast('答案中没有“'+wrong.slice(0,15)+'”，请核对原词');$('#essay-words').focus();return}
 if(outline.trim())st.essayOutlines[q.id]=outline.trim();else delete st.essayOutlines[q.id];
 if(unique.length)st.essayWords[q.id]=unique.join('\n');else delete st.essayWords[q.id];
 essayClozeOpen=new Set();essayClozeAll=false;
 if(screen==='essayStudy'&&essayMode==='flash'&&essayStage===0&&outline.trim())essayStage=1;
 leaveEditor(false);if(storageOK)toast('已保存这道题的提纲和标记');
}
function visibleEssays(){
 const kw=E.normalizeText(essayQuery);
 return essayList.filter(q=>(essayFilter==='all'||(essayFilter==='plan')===planned(q.id))&&
  (!kw||q.id.toLowerCase().includes(kw)||[q.question,q.chapter,essayPlainAnswer(q),st.essayOutlines[q.id]||''].some(x=>E.normalizeText(x).includes(kw))));
}
function essayRow(q){
 const yes=planned(q.id);
 return `<div class="pickrow">
 ${button('ePick:'+q.id,'<span>'+(yes?ico('check'):'')+'</span>','pickbox '+(yes?'picked':''),'role="checkbox" aria-checked="'+yes+'" aria-label="'+(yes?'移到参考':'加入背诵')+' '+q.id+'"')}
 ${button('eOpen:'+q.id,`<span class="row tight"><small>${q.id}</small>${yes?essayMasteryTag(q.id):label('参考','neutral')}${myOutline(q).length?label('有提纲','blue'):''}${isEssayFav(q.id)?'<span class="star">'+ico('star')+'</span>':''}</span><p>${esc(q.question)}</p>`,'picktitle fill')}
 ${round('eEdit:'+q.id,'edit','编辑 '+q.id+' 重点提纲','muted')}</div>`;
}
function essayChapterResults(){
 const qs=visibleEssays();
 if(!qs.length)return blank('search',essayQuery?'没有匹配的题目':essayFilter==='plan'?'还没有要背的题':'没有参考题',button('eReset','查看全部题目','link'));
 if(E.normalizeText(essayQuery)){
  const selected=qs.filter(q=>planned(q.id)).length;
  return section('找到 '+qs.length+' 题',selected?button('eStartSearch','背已选 '+selected+' 题'+ico('next'),'link'):'')+'<div class="card">'+qs.map(essayRow).join('')+'</div>';
 }
 return '<div class="card">'+essayChapters.map(ch=>{
  const visible=qs.filter(q=>q.chapterId===ch.id);if(!visible.length)return '';
  const all=essayList.filter(q=>q.chapterId===ch.id), n=all.filter(q=>planned(q.id)).length;
  const open=ch.id===essayOpenCh;
  const head=button('eToggleCh:'+ch.id,`<span class="fill">${esc(ch.title)}</span><small class="num">${essayFilter==='all'?n+' / '+all.length:visible.length+' 题'}</small>${ico(open?'down':'next')}`,'chhead selecthead','aria-expanded="'+open+'"');
  if(!open)return head;
  const intro=(ch.intro||[]).map(x=>esc(x.replace(/\*\*/g,''))).join('<br>');
  return head+'<div class="chlist">'+(intro?'<div class="chintro">'+intro+'</div>':'')+
    `<div class="between ebulk">${button('ePickCh:'+ch.id,n===all.length?'本章移到参考':'全选本章','link')}${n?button('eStartCh:'+ch.id,'背本章已选 '+n+' 题','soft compact'):'<small>勾选要背的题</small>'}</div>`+visible.map(essayRow).join('')+'</div>';
 }).join('')+'</div>';
}
function essayHome(){
 const selected=plannedQuestions(), ms=essayMasteryStats(selected), d=st.essayDeck;
 const n=ms.total, fav=selected.filter(q=>isEssayFav(q.id)).length;
 const tool=(k,ic,t,count)=>button('eStart:'+k,ico(ic)+'<span>'+t+'</span><small>'+count+' 题</small>','ptool',count?'':'disabled');
 const tabs=[['all','全部',essayList.length],['plan','要背',n],['ref','参考',essayList.length-n]];
 return title('简答背诵',round('aiOpen','spark','AI 助手设置'))+
  `<section class="ehero planhero"><div class="between"><b>我的背诵清单</b><small>${essayChapters.length} 章 · 共 ${essayList.length} 题</small></div>
  ${n?`<div class="row num"><b class="big">${ms.known}</b><span class="sub">/ ${n} 题已背熟</span></div>${track(ms.known,n)}
  <div class="between pstart">${button('eStart:all','开始背诵'+ico('arrow'),'go')}<small>还需复习 ${n-ms.known} 题</small></div>`:
  `<p>先选出你要背的题</p><span class="sub">勾选后加入清单，其余题目随时可查。</span><div>${button('eChoose','去选题'+ico('down'),'go')}</div>`}</section>`+
  (d?`<div class="card between inset"><div class="fill"><b>${esc(d.name)}</b><small style="display:block">上次背到第 ${d.idx+1} / ${d.ids.length} 题</small></div>${button('eResume','继续'+ico('arrow'),'soft compact')}</div>${gap}`:'')+
  (st.essayLegacy?`<div class="card between inset"><div class="fill"><b>上版背诵题单</b><small style="display:block">第 ${st.essayLegacy.idx+1} / ${st.essayLegacy.ids.length} 题</small></div>${button('eLegacy','沿用题单','soft compact')}</div>${gap}`:'')+
  (n?`<div class="card etools">${tool('weak','redo','未背熟',n-ms.known)}${tool('rand','random','随机抽背',Math.min(n,15))}${tool('fav','star','星标抽背',fav)}</div>${gap}`:'')+
  `<label class="row search">${ico('search')}<input id="essay-search" type="search" value="${esc(essayQuery)}" placeholder="搜索题目、章节、答案或我的提纲" autocomplete="off" aria-label="搜索简答题"></label>
  <div id="plan-tabs" class="seg">${tabs.map(([k,t,c])=>button('eFilter:'+k,t+' '+c,essayFilter===k?'on':'')).join('')}</div>
  <div class="pickhint"><small>勾选要背的题，点题干查答案</small>${button('ePickAll',n===essayList.length?'全部移到参考':'全选所有题','link')}</div>
  <div id="essay-results">${essayChapterResults()}</div>${nav()}`;
}

normalizeDeck();
async function essayGenerateMnemonic(qid,force=false){
 const q=essayById.get(qid);if(!q)return;
 if(!String(st.ai.key||'').trim()){toast('请先填写 DeepSeek API Key');aiSettings();return}
 const ck='mnem|'+qid;
 if(essayMnemRuntime[qid]&&essayMnemRuntime[qid].loading)return;
 if(!force&&st.essayAiCache[ck])return;
 essayMnemRuntime[qid]={loading:true,error:''};
 if(screen==='essayStudy')updateEssayStudy();
 const userMsg=`【章节】${q.chapter}\n【简答题】${q.question}\n【标准答案】\n${essayPlainAnswer(q)}\n请提炼踩分关键词与速记口诀。`;
 try{
  const out=await callDeepSeek([{role:'system',content:ESSAY_MNEMONIC_PROMPT},{role:'user',content:userMsg}]);
  st.essayAiCache[ck]={text:out.text,model:out.model,t:Date.now()};
  trimCache(st.essayAiCache,150);save();
  essayMnemRuntime[qid]={loading:false,error:''};
 }catch(err){
  essayMnemRuntime[qid]={loading:false,error:err&&err.message?err.message:'提炼失败，请稍后重试'};
 }
 if(screen==='essayStudy')updateEssayStudy();
}
async function essayCheckDictation(qid){
 const q=essayById.get(qid);if(!q)return;
 const el=$('#essay-dict');
 const text=(el?el.value:essayDictText).trim();
 essayDictText=text;
 if(!text){toast('请先输入或语音转写你的默写要点');return}
 if(!String(st.ai.key||'').trim()){toast('请先填写 DeepSeek API Key');aiSettings();return}
 if(essayDictRuntime[qid]&&essayDictRuntime[qid].loading)return;
 essayDictRuntime[qid]={loading:true,text:'',model:'',error:''};
 if(screen==='essayStudy')updateEssayStudy();
 const userMsg=`【章节】${q.chapter}\n【简答题】${q.question}\n【标准答案】\n${essayPlainAnswer(q)}\n\n【学生默写】\n${text}\n请逐条比对并批改。`;
 try{
  const out=await callDeepSeek([{role:'system',content:ESSAY_DICTATION_PROMPT},{role:'user',content:userMsg}]);
  essayDictRuntime[qid]={loading:false,text:out.text,model:out.model,error:''};
 }catch(err){
  essayDictRuntime[qid]={loading:false,text:'',model:'',error:err&&err.message?err.message:'批改失败，请稍后重试'};
 }
 if(screen==='essayStudy')updateEssayStudy();
}
function essayAiSection(q){
 const hasKey=!!String(st.ai.key||'').trim();
 const ck='mnem|'+q.id, cached=st.essayAiCache[ck], mRun=essayMnemRuntime[q.id];
 const dRun=essayDictRuntime[q.id];
 let mnemHtml='';
 if(mRun&&mRun.loading){
  mnemHtml=`<div class="aibox"><div class="row tight aititle">${ico('spark')}DeepSeek 正在提炼口诀…</div><p class="tip" style="margin-bottom:0">正在压缩得分关键词与顺口溜，请稍候。</p></div>`;
 }else if(cached){
  mnemHtml=`<div class="aibox"><div class="between"><div class="row tight aititle">${ico('spark')}AI 速记口诀</div><div class="row tight"><small>${esc(cached.model||st.ai.model)}</small>${button('eMnem:'+q.id+':force','重新提炼','link')}</div></div><div class="aibody">${formatAiText(cached.text)}</div></div>`;
 }else if(mRun&&mRun.error){
  mnemHtml=`<div class="aibox"><div class="between"><div class="row tight aititle">${ico('spark')}口诀提炼失败</div>${button('aiOpen','检查设置','link')}</div><div class="aierr">${esc(mRun.error)}</div><div style="margin-top:10px">${button('eMnem:'+q.id+':force',ico('redo')+'重试提炼','aibtn full')}</div></div>`;
 }
 let dictHtml='';
 if(essayDictOpen||(dRun&&(dRun.loading||dRun.text||dRun.error))){
  let resHtml='';
  if(dRun&&dRun.loading)resHtml=`<p class="tip" style="margin-bottom:0">DeepSeek 正在逐条核对得分点，请稍候…</p>`;
  else if(dRun&&dRun.error)resHtml=`<div class="aierr">${esc(dRun.error)}</div>`;
  else if(dRun&&dRun.text)resHtml=`<div class="aibody" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">${formatAiText(dRun.text)}</div>`;
  dictHtml=`<div class="aibox dictbox"><div class="between"><div class="row tight aititle">${ico('edit')}AI 默写抽查</div>${button('eDictToggle','收起','link')}</div>
   <p class="tip" style="margin:6px 0 8px">凭记忆写出（或用手机键盘语音输入）核心要点，AI 对照标准答案给你批改查漏。</p>
   <textarea id="essay-dict" placeholder="例如：（1）两个大局…（2）新时代…">${esc(essayDictText)}</textarea>
   <div style="margin-top:10px" class="grid2">${button('eDictClear','清空','ghost compact')}${button('eDictRun:'+q.id,ico('spark')+(dRun&&dRun.loading?'批改中…':'AI 批改默写'),'aibtn compact',dRun&&dRun.loading?'disabled':'')}</div>
   ${resHtml}</div>`;
 }
 const actionBar=`<div class="grid2" style="margin-top:12px">${button('eMnem:'+q.id+':go',ico('spark')+(cached?'已提炼口诀':'AI 提炼口诀'),'aibtn',cached?'disabled':'')}${button('eDictToggle',ico('edit')+(essayDictOpen?'收起默写':'AI 默写抽查'),'ghost')}</div>`+
  (!hasKey?'<p class="tip">使用 AI 提炼口诀或默写抽查前，请先在右上角填入 DeepSeek API Key。</p>':'');
 return actionBar+mnemHtml+dictHtml;
}
function essayStudyPage(){
 const d=st.essayDeck, q=curEssay();
 if(!d||!q)return essayHome();
 const m=st.essayMastery[q.id]||'', fav=isEssayFav(q.id), last=d.idx===d.ids.length-1;
 const top=`<div class="qtop"><div class="between">${round('nav:essay','back','返回背诵')}<div class="row fill"><b class="clip">${esc(d.name)}</b></div><b class="num">${d.idx+1} <small>/ ${d.ids.length}</small></b><div class="row tools tight">${round('eStar:'+q.id,'star',fav?'取消收藏':'收藏本题',fav?'star':'')}${round('aiOpen','spark','AI 设置')}</div></div>${track(d.idx+1,d.ids.length)}</div>`;
 const modeSwitch=`<div class="seg" style="margin:8px 0 12px">${button('eMode:flash','闪卡自测',essayMode==='flash'?'on':'')}${button('eMode:cloze','关键词挖空',essayMode==='cloze'?'on':'')}</div>`;
 const qCard=`<div class="ecard"><div class="between"><div class="row tight">${label(q.chapterShort,'blue')}${essayMasteryTag(q.id)}</div><small class="num">${q.id}</small></div>
 <div class="stem" style="margin:12px 0 6px">${esc(q.question)}</div><small>${esc(q.chapter)}</small>
 <div class="between editrow">${button('eEdit:'+q.id,ico('edit')+'编辑提纲','link')}${button('ePick:'+q.id,'移到参考','link muted')}</div></div>`;
 let bodyCard='';
 if(essayMode==='flash'){
  if(essayStage===0){
   bodyCard=`<div class="ecard ecue"><p class="tip">先回想答案，再按需要查看提示</p>
    <div class="grid2">${button('eStage:1',ico('bulb')+'我的提纲','soft')}${button('eStage:2',ico('book')+'看全文','primary')}</div></div>`;
  }else if(essayStage===1){
   bodyCard=outlineCard(q)+`<div style="margin-top:12px" class="grid2">${button('eStage:0','藏起提示','ghost')}${button('eStage:2','展开完整答案','primary')}</div>`;
  }else{
   bodyCard=`<div class="ecard"><div class="between"><b>完整答案</b>${button('eStage:1','只看提纲','link')}</div>
    <div class="eans">${renderEssayParagraphs(q)}</div>${essayTips(q)}</div>`;
  }
 }else if(myTerms(q).length){
  bodyCard=`<div class="ecard"><div class="between"><small>点灰色块揭晓原词</small>${button('eClozeToggle',essayClozeAll?'全部遮住':'全部显示','link')}</div>
   <div class="eans">${renderEssayParagraphs(q,true)}</div>${essayTips(q)}</div>`;
 }else{
  bodyCard=`<div class="ecard ecue"><h3>还没有设置挖空词</h3><p class="tip">在提纲里填入你想练习的原词，每行一个。</p>${button('eEdit:'+q.id,ico('edit')+'设置关键词','soft full')}</div>`;
 }
 const masteryBar=`<div class="mbar">${button('eMark:'+q.id+':hard','没记住','mbtn hard '+(m==='hard'?'on':''))}${button('eMark:'+q.id+':fuzzy','有点模糊','mbtn fuzzy '+(m==='fuzzy'?'on':''))}${button('eMark:'+q.id+':known','已背熟','mbtn known '+(m==='known'?'on':''))}</div>`;
 const foot=`<div class="fixed qfoot">${button('ePrev',ico('back')+'上题','prev',d.idx===0?'disabled':'')}${button('eGrid',ico('grid')+'题单','gridbtn')}${button('eNext',last?'完成本组':'下一题'+ico('arrow'),'primary fill')}</div>`;
 return top+modeSwitch+qCard+bodyCard+masteryBar+essayAiSection(q)+'<div style="height:24px"></div>'+foot;
}
function updateEssayStudy(){
 const pos=scrollY;app.innerHTML=essayStudyPage();window.scrollTo(0,pos);
}
function essayGrid(){
 const d=st.essayDeck;if(!d)return;
 const nums=d.ids.map((id,i)=>{
  const m=st.essayMastery[id];
  const c=m==='known'?'pass':m==='hard'?'fail':m==='fuzzy'?'done':'';
  return button('eJump:'+i,i+1,c+(d.idx===i?' current':''));
 }).join('');
 sheet('背诵题单',`<div class="row legend"><span class="pass">已背熟</span><span class="done">模糊</span><span class="fail">没记住</span><span>未背</span></div><div class="numberGrid num">${nums}</div>`,button('nav:essay','返回章节目录','ghost full'),'grid');
}

function topicPicker(context){
 const active=context==='config'?config.scope:context==='banks'?bankFilter:st.scope;
 const rows=topicScopes.map(key=>{
   const items=sets[key],done=doneCount(items),all=key==='J';
   const title=all?'单选、多选、判断':items[0].jh.title;
   return button('chapter:'+key+':'+context,`<span class="fill"><span class="between"><b>${topicChapter(key)}</b><small class="num">${done} / ${items.length}</small></span><small>${esc(title)}</small>${track(done,items.length)}</span>`,
    'listrow bankpick jh-pick '+(key===active?'on':''),'aria-pressed="'+(key===active)+'"')
 }).join('');
 sheet('济海湾专题 · 选择章节',`<p class="tip">共 ${topicScopes.length-1} 章，右侧为已练题数 / 总题数。原资料未列第八章练习。</p><div class="stack">${rows}</div>`,'',context==='config'?'chapter-config':'chapters')
}
function chapterButton(key,context){
 const title=topicChapter(key)+(key==='J'?'':' · '+sets[key][0].jh.title);
 return button('chapters:'+context,`<span class="fill clip">${esc(title)}</span><span class="trail">选章节${ico('down')}</span>`,'full between jh-select');
}
function topicCard(){
 const active=isTopic(st.scope),key=active?st.scope:'J';
 const subtitle=key==='J'?`${topicScopes.length-1} 章 · 已练 ${doneCount(sets.J)} / ${sets.J.length} 题`:sets[key][0].jh.title;
 return `<div class="card topic-card">${line('chapters:home','book',scopeName(key),esc(subtitle),active?'切换章节':'分章练习','blue')}</div>`;
}
function home(){
 const a=sets[st.scope],n=doneCount(a),p=picked(a),s=st.session;
 const tile=(m,ic,t,sub,c)=>button('setup:'+m,badge(ic,c)+`<span><b>${t}</b><small>${sub}</small></span>`,'tile left card');
 const top=`<header class="top between"><div class="row"><span class="mark">${ico('book')}</span><h1>思政刷题</h1></div><div class="row tight">${round('search','search','搜索题目')}${round('prefs','tune','刷题设置')}</div></header>`;
 const resume=s&&s.scopeName===scopeName(st.scope);
 let prompt=s?`<div class="card between inset"><div class="fill"><b>${s.name}</b><small style="display:block">${s.scopeName} · 第 ${s.idx+1} / ${s.ids.length} 题</small></div>${button('resume','继续'+ico('arrow'),'soft compact')}</div>`:'';
 return top+`<section class="hero">${button('scope',scopeName(st.scope)+ico('down'),'scope')}
 <div class="row num"><b class="big">${n}</b><span class="sub">/ ${a.length} 题已练</span></div>${track(n,a.length)}
 ${button(resume?'resume':'quick',(resume?(s.exam?'继续考试':s.read?'继续背题':'继续练习'):(n?'接着练习':'开始练习'))+ico('arrow'),'go')}</section>
 ${s?prompt+gap:''}${metrics([[st.day[dateKey()]||0,'今日作答'],[percent(p.correct,p.total),'答题正确率'],[wrongList().length,'待复习错题']])}
 ${topicCard()}
 ${section('练习模式',button('scope','切换题库'+ico('next'),'link'))}
 <div class="grid2">${tile('seq','list','顺序练习','按题号逐题练习','')}${tile('rand','random','随机练习','随机组一轮题','blue')}${tile('read','book','背题模式','直接查看答案','green')}${tile('exam','exam','模拟考试','计时交卷评分','gold')}</div>
 ${section('按题型练习')}<div class="card">${kinds.map((t,i)=>{let arr=a.filter(q=>q.type===t),done=doneCount(arr);if(!arr.length)return '';return button('kind:'+t, badge(t,['','blue','green'][i])+`<div class="fill"><div class="between"><b>${E.TYPE_LABEL[t]}</b><small class="num">${done} / ${arr.length}</small></div>${track(done,arr.length)}</div><span class="trail">${ico('next')}</span>`,'listrow')}).join('')}</div>
 ${!storageOK?'<div class="notice">设备存储不可用，请保留本次页面。</div>':''}${nav()}`
}
function scopePicker(context='home'){
 const range=context==='config'?config.scope:st.scope,chosen=isTopic(range)?'J':range;
 const desc={
  core:'习思想概论与法治思想，按原卷答案及校订判分',
  J:'按原资料章节、题号和参考答案练习，可单独选章',
  G:'《题库1》《题库3》合并去重',
  F:'《考试题及答案》中的法治思想专题',
  Y:'独立专题 · 雨课堂 13 次课随堂习题去重清洗版',
  W:'独立专题 · 十五五规划纲要第一篇选择与判断题',
  S:'《题库试题》缺少可靠的答案标记，使用补充参考答案',
  all:'核心题库、独立专题和补充练习一起练'
 };
 sheet('选择题库','<div class="stack">'+Object.entries(bankNames).map(([key,t])=>button('choose:'+key+':'+context,`<span class="fill"><b>${t} · ${sets[key].length} 题</b><small>${desc[key]}</small></span>${chosen===key?ico('check'):''}`,'listrow bankpick '+(chosen===key?'on':''))).join('')+'</div>','',context==='config'?'scope-config':'scope')
}
function choices(action,dict,val,style=''){return `<div class="chips ${style}">${Object.entries(dict).map(([k,l])=>button(action+':'+k,l,'chip '+(String(val)===k?'on':''))).join('')}</div>`}
const typeMap={all:'全部',single:'单选',multiple:'多选',judge:'判断'};
function viewPool(){
 const c=config;
 let a=c.mode==='wrong'?wrongList():c.mode==='favorite'?favorites():sets[c.scope];
 if(c.fresh)a=a.filter(q=>!st.seen[q.id]);
 return E.select(a,'all',c.type,'seq','all');
}
function setup(mode,t='all',scope=st.scope){
 config={mode,type:t,scope,count:mode==='exam'?50:mode==='rand'?20:'all',minutes:45,random:mode==='exam'||mode==='rand',fresh:false};
 showSetup()
}
function showSetup(){
 const c=config,exam=c.mode==='exam',special=['wrong','favorite'].includes(c.mode);
 const pool=viewPool(),n=c.count==='all'?pool.length:Math.min(pool.length,Number(c.count));
 const subtitle=t=>`<div class="section"><h3>${t}</h3></div>`;
 const switchBtn=(key,name)=>button('cfg:'+key,`<span>${name}</span><span class="switch ${c[key]?'on':''}"></span>`,'full setting','role="switch" aria-checked="'+c[key]+'"');
 const opts=(!special?button('cfg:scope',`<b>${scopeName(c.scope)}</b><span class="trail">切换题库 ${ico('next')}</span>`,'full between ghost compact'):'')+
 (!special&&isTopic(c.scope)?chapterButton(c.scope,'config'):'')+
 subtitle('题型')+choices('type',typeMap,c.type,'equal')+
 subtitle('本轮题量')+choices('limit',{'10':'10','20':'20','50':'50','100':'100',all:'全部'},c.count,'equal')+
 (exam?subtitle('考试时长')+choices('minutes',{'15':'15 分钟','30':'30 分钟','45':'45 分钟','60':'60 分钟'},c.minutes,'equal'):'')+
 '<div class="gap"></div>'+(c.mode!=='seq'&&c.mode!=='rand'?switchBtn('random','随机出题'):'')+(!special?switchBtn('fresh','只练未做题'):'')+
 `<p class="tip">${!n?'当前条件下没有题目，可换个题型或范围。':exam?'每题等分，多选须全部选对。离开页面后计时继续，到时自动交卷。':c.mode==='read'?'直接显示答案，不计入作答记录。':c.mode==='wrong'?'连续答对两次后，该题自动移出待复习列表。':'该范围共 '+pool.length+' 题。作答后自动记录进度。'}</p>`+
 (!special&&['all','S'].includes(c.scope)?'<div class="tip">补充练习使用参考答案，题目有单独标识。</div>':'');
 sheet(modeNames[c.mode],opts,button('start',n?('开始'+(exam?'考试':c.mode==='read'?'背题':'练习')+' · '+n+' 题'):'暂无可练题目','full primary',!n?'disabled':''),'setup');
}
function prepare(items,c,force=false){
 if(!items.length)return toast('没有可练习的题目');
 if(st.session&&!force){
   pending={items,c};
   return confirmBox('结束上一轮？',st.session.exam?'上一场考试尚未交卷。开始新练习会放弃未交卷的答案。':'已有作答、错题和收藏会保留，新一轮将替换上次的续练位置。','replace','开始新一轮','暂不替换')
 }
 const ids=items.map(q=>q.id), exam=c.mode==='exam', start=Date.now(), orders={};
 for(const q of items){
  if(q.type==='judge')continue;
  if(st.scramble&&!q.options.some(o=>/上述|以上|以下均|全都|[A-G]项/.test(o.text))){
   orders[q.id]=E.shuffle(q.options.map(o=>o.key));
  }else if(isTopic(c.scope)&&q.jh&&q.jh.order.some((key,i)=>q.options[i].key!==key)){
   orders[q.id]=q.jh.order.slice();
  }
 }
 st.session={name:modeNames[c.mode],mode:c.mode,scopeName:['favorite','wrong','retry'].includes(c.mode)?'复习':scopeName(c.scope),ids,orders,idx:0,exam,read:c.mode==='read',start,deadline:exam?start+c.minutes*60000:0,answered:0,correct:0,wrong:0,details:[],answerState:{},draft:{},seenRead:{}};
 pending=null;save();go('quiz')
}
let pending=null;
function begin(){
 let a=viewPool();if(config.random)a=E.shuffle(a);
 if(config.count!=='all')a=a.slice(0,Number(config.count));
 prepare(a,config)
}
function promptQuick(){
 const a=sets[st.scope],left=a.filter(q=>!st.seen[q.id]);prepare(left.length?left:a,{mode:'seq',scope:st.scope})
}
function stats(q,ok){
 const v=st.seen[q.id]||{n:0,c:0};v.n++;v.c+=Number(ok);v.last=ok;v.when=Date.now();st.seen[q.id]=v;
 const d=dateKey();st.day[d]=(st.day[d]||0)+1
}
function current(){let s=st.session;return s?byId.get(s.ids[s.idx]):null}
function select(q,key){
 const s=st.session;
 if(!s||s.read||q!==current()||s.answerState[q.id])return;
 const old=s.draft[q.id]||[];
 const keys=q.type==='multiple'?(old.includes(key)?old.filter(k=>k!==key):old.concat(key).sort()):[key];
 s.draft[q.id]=keys;
 if(!s.exam&&q.type!=='multiple')submitPractice();
 else{save();updateQuestion()}
}
function submitPractice(){
 const s=st.session,q=current();
 if(!s||s.read||s.exam||s.answerState[q.id])return;
 const keys=s.draft[q.id]||[];if(!keys.length)return toast('请先选择答案');
 E.record(s,q,keys);const ok=s.answerState[q.id].correct;
 stats(q,ok);save();updateQuestion();
 const bar=$('.feedback');if(bar&&bar.getBoundingClientRect().bottom>innerHeight-90)bar.scrollIntoView({block:'center',behavior:'smooth'});
 if(st.advance&&ok&&s.idx<s.ids.length-1){const i=s.idx;timerNext=setTimeout(()=>{if(screen==='quiz'&&!modal&&st.session===s&&s.idx===i)jump(i+1)},900)}
}
function reveal(){
 let s=st.session,q=current();if(s.exam||s.read||s.answerState[q.id])return;
 s.answerState[q.id]={chosen:[],revealed:true};save();updateQuestion()
}
function header(text,back='back',tools=''){return `<div class="qtop"><div class="between">${round(back,'back','返回')}<h2 class="fill clip">${text}</h2><div class="row tools tight">${tools}</div></div></div>`}
function localMissteps(view){
 if(view.q.type!=='multiple'||!view.mine.length||!view.wrong.length&&!view.missed.length)return '';
 const line=(name,items,cls)=>items.length?`<div class="mistake-row ${cls}"><b>${name}</b><span>${items.map(r=>esc(rowText(r))).join('<br>')}</span></div>`:'';
 return '<div class="mistakes">'+line('误选',view.wrong,'extra')+line('漏选',view.missed,'omitted')+'</div>';
}
function topicStamp(q){
 if(!q.jh)return '';
 return `<div class="jh-stamp"><b>${ico('book')}济海湾专题</b><span>${topicPosition(q)}</span></div>`;
}
function topicSource(q){
 const view=currentAiContext(q.id);
 if(!q.jh||!view)return;
 const j=q.jh;
 const opts=j.options.map((t,i)=>`<div><b>${letters[i]}.</b> ${esc(t)}</div>`).join('');
 const original=j.options.length?j.answer:(j.answer==='√'?'√ 正确':'× 错误');
 const right=view.right.map(r=>q.type==='judge'?r.text:rowText(r)).map(esc).join('<br>');
 sheet('济海湾原题核对',`<div class="jh-source">${topicStamp(q)}
 <h3>${esc(j.title)}</h3><small>《${esc(sourceNames[7])}》</small>
 <p>${j.no}. ${esc(j.stem)}</p>${opts}
 <div class="jh-answer">原文参考答案　<b>${esc(original)}</b></div>
 <div class="jh-answer">当前页面答案<br><b>${right}</b></div>
 ${j.options.length?'<p class="tip">上方保留原资料的选项顺序。请按选项文字与当前页面核对。</p>':''}
 ${q.note?'<p class="notice">'+esc(q.note)+'</p>':''}</div>`,'','source')
}
function qbody(q,chosen,show,marked,ord,lock=false,exam=false){
 const view=optionView(q,chosen,marked,ord),good=marked&&E.grade(q,chosen);
 const options=view.rows.map(o=>{
 const {key:k,selected:sel,correct:right}=o;
 const cls=show?(right?'good':sel?'bad':''):sel?'sel':'';
 const icon=show?(sel?ico(right?'check':'close'):''):sel?ico('check'):'';
 return button('opt:'+q.id+':'+k,`<span class="key">${o.letter}</span><span class="fill">${esc(o.text)}</span>${icon}`,'opt '+cls,`aria-pressed="${sel}" ${lock?'disabled':''}`)
 }).join('');
 const origin=q.id[0]==='S'?label('参考答案','gold'):q.proof2?label('已校订','gold'):'';
 let answer='';
 if(show){
   const feedback=marked?(good?'回答正确':'回答错误'):'参考答案';
   const hasProof=q.proof&&q.proof.length>0;
   const srcLabel=q.sourceText||(sourceNames[q.sources[0][0]]+' · 第 '+q.sources[0][1]+' 页');
   answer=`<div class="feedback ${marked&&!good?'':'green'}" role="status"><div class="between"><div class="row tight title">${ico(marked&&!good?'close':marked?'single':'bulb')}${feedback}</div><b>${marked?'答案 ':''}${answerText(q,view.right)}</b></div>
   ${marked&&!good?'<p>你的答案　'+answerText(q,view.mine)+'</p>':''}${localMissteps(view)}
   ${q.note?'<p>'+esc(q.note)+'</p>':''}</div>
   ${q.id[0]==='S'?'<p class="tip">本题答案为补充参考，原卷红色选项不作判分依据。</p>':''}
   ${aiPanel(view)}
   ${q.jh?`<div class="between evidence"><span class="fill">${esc(q.jh.chapter+' · '+q.jh.title)}</span>${button('source:'+q.id,'查看原题'+ico('next'),'link')}</div>`:''}
   ${q.id[0]==='J'?'':`<div class="between evidence"><span class="fill">${esc(srcLabel)}</span>${hasProof?button('proof:'+q.id,'查看原卷'+ico('next'),'link'):''}</div>`}`
 }
 return `<div class="qwrap"><div class="between"><div class="row tight">${tag(q)}${origin}${q.id[0]==='J'?'':'<small>'+esc(q.group)+'</small>'}</div><small class="num">${q.id}</small></div>
 ${topicStamp(q)}<div class="stem">${esc(q.question)}</div>
 ${!show&&q.type==='multiple'?'<p class="tip">可选多项，'+(exam?'换题后仍可修改':'选完后点击提交')+'</p>':''}
 <div class="options ${q.type}">${options}</div>${answer}</div>`
}
function starButton(q){return round('star:'+q.id,'star',E.isFavoriteV27(q.id)?'取消收藏':'收藏题目',E.isFavoriteV27(q.id)?'star':'')}
function quiz(){
 const s=st.session,q=current(),a=s.answerState[q.id];
 const show=!!a||s.read,done=a&&a.answered,keys=done?a.chosen:(s.draft[q.id]||[]);
 const last=s.idx===s.ids.length-1;
 let buttons=button('prev',ico('back')+'上题','prev',s.idx===0?'disabled':'')+button('grid',ico('grid')+'答题卡','gridbtn');
 if(s.exam)buttons+=button('end','交卷','soft fill')+(last?'':button('next','下一题','primary fill'));
 else if(!show&&q.type==='multiple')buttons+=button('next','跳过','ghost fill')+button('check','提交','primary fill',!keys.length?'disabled':'');
 else buttons+=(!show?button('reveal','看答案','ghost fill'):'')+button('next',last?'完成本轮':(!show?'跳过':'下一题')+ico('arrow'),'primary fill');
 const parts=`<div class="qtop"><div class="between">${round('leave','back','退出本轮')}<div class="row fill"><b class="clip">${s.name}</b>${s.exam?'<span class="time" id="time"></span>':''}</div><b class="num">${s.idx+1} <small>/ ${s.ids.length}</small></b><div class="row tools tight">${s.exam?'':starButton(q)}${round('qmenu','tune','本轮设置')}</div></div>${track(s.idx+1,s.ids.length)}</div>`;
 return parts+qbody(q,keys,show,!!done,s.orders[q.id],show,s.exam)+`<div class="fixed qfoot">${buttons}</div>`
}
function updateQuestion(){let pos=scrollY;app.innerHTML=quiz();window.scrollTo(0,pos);tick()}
function jump(i){
 const s=st.session;if(!s)return;
 if(i>=s.ids.length)return endAsk();
 if(i<0)return;
 clearTimeout(timerNext);hide();s.idx=i;if(s.read)s.seenRead[s.ids[i]]=1;save();go('quiz')
}
function responded(s){return s.exam?s.ids.filter(id=>(s.draft[id]||[]).length).length:s.read?Object.keys(s.seenRead).length:s.answered}
function grid(){
 const s=st.session;let n=responded(s);
 const legend=s.exam||s.read?`<span class="done">${s.exam?'已答':'已看'} ${n}</span>`:`<span class="pass">正确 ${s.correct}</span><span class="fail">错误 ${s.wrong}</span>`;
 const nums=s.ids.map((id,i)=>{
  const a=s.answerState[id];const c=s.exam?((s.draft[id]&&s.draft[id].length)?'done':''):s.read?(s.seenRead[id]?'done':''):(a&&a.answered)?(a.correct?'pass':'fail'):(a&&a.revealed)?'done':'';
  return button('jump:'+i,i+1,c+(s.idx===i?' current':''))
 }).join('');
 sheet('答题卡',`<div class="row legend">${legend}<span>${s.read?'未看':'未答'} ${s.ids.length-n}</span></div><div class="numberGrid num">${nums}</div>`,button('end',s.exam?'交卷':'结束本轮','primary full'),'grid');
 const cur=$('.numberGrid .current');if(cur)cur.scrollIntoView({block:'nearest'})
}
function leave(){
 const s=st.session;
 sheet(s.exam?'离开考试':'退出本轮',`<p>共 ${s.ids.length} 题，已${s.read?'看':'答'} ${responded(s)} 题。${s.exam?'保存退出后继续计时，到时自动交卷。':'保存后可以从首页继续。'}</p>`,
 '<div class="stack">'+button('pause','保存退出','primary')+button('end',s.exam?'现在交卷':'结束本轮','ghost')+'</div>','leave')
}
function endAsk(){
 const s=st.session;if(!s)return;
 const left=s.ids.length-responded(s);
 if(!left&&!s.exam)return finish();
 const message=left?'还有 '+left+' 题未'+(s.read?'看':'答')+'。'+(s.exam?'未答题按零分计。':'可以在答题卡中跳转到这些题目。'):'已完成全部题目，交卷后将显示成绩和答案。';
 sheet(s.exam?'确认交卷？':'结束本轮？','<p>'+message+'</p>',`<div class="grid2">${button(left?'missing':'close',left?'回到未完成题':'再检查一下','ghost')}${button('finish',s.exam?'确认交卷':'确定结束','primary')}</div>`,'confirm')
}
function finish(auto=false){
 const s=st.session;if(!s)return;clearTimeout(timerNext);
 if(s.read){st.session=null;save();go('home');toast('本轮背题已结束');return}
 if(s.exam){
  for(const id of s.ids){
   const q=byId.get(id),keys=s.draft[id]||[],ok=E.grade(q,keys);
   if(keys.length){E.addWrongOnExam(id,!ok);stats(q,ok)}
   s.details.push(E.makeAnswerDetail(q,keys,ok,1,1));s.correct+=Number(ok);s.wrong+=Number(!ok)
  }
 }
 const r={name:s.name,scope:s.scopeName,t:Date.now(),total:s.ids.length,correct:s.correct,attempted:responded(s),exam:s.exam,auto,answers:s.details.map(m=>{
  const answer=[m.questionId,m.chosen,m.correct],order=s.orders[m.questionId];
  // Keep the legacy tuple intact. The optional final field records this attempt's exact permutation.
  if(order)answer.push(order.join(''));
  return answer;
 })};
 st.session=null;
 if(!r.answers.length){save();go('home');toast('本轮没有作答');return}
 st.records.unshift(r);st.records.length=Math.min(st.records.length,50);save();historyIndex=0;returnTo='home';go('result')
}
function tick(){let s=st.session;if(!(s&&s.exam))return;
 const t=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));const el=$('#time');
 if(el)el.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 if(t<=0){finish(true);toast('考试已到时，已自动交卷')}
}
let historyIndex=0;
function result(){
 const r=st.records[historyIndex],n=r.answers.length,wr=r.answers.filter(v=>!v[2]);
 const stats=r.exam?Math.round(r.correct*100/n)+' 分':percent(r.correct,n);
 return header(r.name,'resultBack')+`<div class="card score"><small>${r.scope} · ${r.exam?'考试成绩':'本轮正确率'}</small><b>${stats}</b><h3>${r.correct} 题正确，${wr.length} 题${r.exam?'未得分':'答错'}</h3><small>已答 ${r.attempted} / ${r.total} 题${r.auto?' · 到时交卷':''}</small></div>${gap}
 <div class="grid2">${button('nav:home','回到首页','ghost')}${button(wr.length?'retry':'redo',wr.length?'重练错题 '+wr.length:'再练一遍','primary')}</div>
 ${section('答题回顾','<small>点击题号查看答案</small>')}<div class="card inset sheet" style="max-height:none;animation:none;padding:16px;border-radius:17px"><div class="numberGrid">${r.answers.map(([id,keys,ok],i)=>button('inspect:'+i,i+1,ok?'pass':'fail')).join('')}</div></div>`
}
function catalogRows(a,reviewMode=false){
 const statsById=new Map(E.getWrongEntries().map(m=>[m.id,m]));
 if(!a.length)return blank(reviewMode?'book':'search',reviewMode?(review==='wrong'?'暂无待复习错题':'还没有收藏'):'没有找到题目',reviewMode?(review==='wrong'?'练习中答错的题会自动出现在这里。':'点答题页的星标，可把题目存到这里。'):'请尝试其他关键词或题型。');
 return '<div class="stack">'+a.slice(0,pageSize).map(q=>{
 const v=st.seen[q.id],err=statsById.get(q.id);
 const status=reviewMode&&review==='wrong'&&err?'错 '+err.wrongCount+' 次 · 连对 '+err.rightCount+'/2':v?(v.last?'已答对':'上次答错'):'未练';
 return button('detail:'+q.id,`<div class="between"><div class="row tight">${tag(q)}<small>${q.id[0]==='J'?'':esc(q.group)+' · '}${q.id}</small></div><div class="row tight">${E.isFavoriteV27(q.id)?'<span class="star">'+ico('star')+'</span>':''}<small>${status}</small></div></div>${topicStamp(q)}<p>${esc(q.question)}</p>`,'catalog card')
 }).join('')+(a.length>pageSize?button('more','再显示 '+Math.min(20,a.length-pageSize)+' 题','ghost'):'')+'</div>'
}
function bankResults(){
 let a=sets[bankFilter];const keyword=E.normalizeText(query);
 if(typeFilter!=='all')a=a.filter(q=>q.type===typeFilter);
 if(keyword)a=a.filter(q=>q.id.toLowerCase().includes(keyword)||q.normalized.includes(keyword)||q.options.some(o=>E.normalizeText(o.text).includes(keyword))||
   (q.jh&&E.normalizeText('济海湾专题'+q.jh.chapter+q.jh.title+'第'+q.jh.no+'题').includes(keyword)));
 return section('共 '+a.length+' 题',button('notes','题库说明'+ico('info'),'link'))+catalogRows(a)
}
function banks(){return title('题库',button('notes','来源与校订'+ico('next'),'link'))+`<div class="bar"><label class="row search">${ico('search')}<input type="search" id="search" placeholder="搜索题干、选项或编号" value="${esc(query)}" autocomplete="off" aria-label="搜索题目"></label>
 ${choices('bankFilter',{all:'全部',core:'核心',J:'济海湾',Y:'雨课堂',G:'习思想',F:'法治',W:'十五五',S:'补充'},isTopic(bankFilter)?'J':bankFilter,'bankchips')}
 ${isTopic(bankFilter)?chapterButton(bankFilter,'banks'):''}<div style="height:9px"></div>
 <div class="seg">${Object.entries(typeMap).map(([k,t])=>button('filter:'+k,k==='all'?'全部题型':t,t&&k===typeFilter?'on':'')).join('')}</div></div>
 <div id="bank-results">${bankResults()}</div>${nav()}`}
function reviewPage(){
 const w=wrongList(),f=favorites(),a=review==='wrong'?w:f;
 return title('复习')+`<div class="seg">${button('review:wrong','错题本 '+w.length,review==='wrong'?'on':'')}${button('review:favorite','收藏夹 '+f.length,review==='favorite'?'on':'')}</div>${gap}
 ${a.length?button('setup:'+review,ico(review==='wrong'?'redo':'star')+(review==='wrong'?'重练错题':'练习收藏')+' · '+a.length+' 题','primary full'):''}
 <p class="tip">${review==='wrong'?'连续答对两次后，错题会自动移出。':'取消星标即可移出收藏夹。'}</p>${catalogRows(a,true)}${nav()}`
}
// Only learning data belongs in the portable file. AI configuration, credentials and caches stay local.
const backupFields=['wrongBook','favorites','records','seen','day','session','scope','essayPlan','essayLegacy','essayDeck','essayFav','essayMastery','essayOutlines','essayWords','essayDrafts'];
let backupPending=null;
function backupPage(){
 sheet('学习数据备份',`<p>把学习记录保存为手机上的 JSON 文件，换机或重装后可从这里恢复。</p>
 <div class="etips">包括错题、收藏、答题历史、续练位置、背诵清单、熟练度和自编提纲。文件不含 API Key、AI 缓存及助手设置。</div>
 <p class="tip">建议选择手机的“下载”文件夹。只导入自己的备份，恢复前先导出当前数据。</p>`,
 `<div class="grid2">${button('readBackup','选择备份','ghost')}${button('saveBackup','导出备份','primary')}</div>`,'backup');
}
function backupText(){
 const data={};
 for(const k of backupFields)data[k]=st[k];
 return JSON.stringify({type:'StudyQuiz-learning',version:1,created:Date.now(),data});
}
function parseBackup(text){
 const fail=()=>{throw new Error('备份数据不兼容')};
 const check=x=>{if(!x)fail()};
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const nat=x=>Number.isSafeInteger(x)&&x>=0;
 const safe=x=>typeof x==='string'&&x.length<140&&!/[<>"&]/.test(x);
 const known=ids=>Array.isArray(ids)&&ids.every(id=>essayById.has(id))&&new Set(ids).size===ids.length;
 const each=(o,f)=>{check(obj(o));for(const [k,v] of Object.entries(o))check(f(k,v))};
 const payload=JSON.parse(text,(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))fail();return v});
 check(payload.type==='StudyQuiz-learning'&&payload.version===1&&nat(payload.created)&&obj(payload.data));
 const d=payload.data;
 check(Object.keys(d).length===backupFields.length&&backupFields.every(k=>Object.prototype.hasOwnProperty.call(d,k)));
 check(known(d.essayPlan)&&known(d.essayFav));
 for(const deck of [d.essayLegacy,d.essayDeck])if(deck!==null)check(validDeck(deck)&&known(deck.ids)&&safe(deck.name));
 if(d.essayDeck)check(d.essayDeck.ids.every(id=>d.essayPlan.includes(id)));
 each(d.essayMastery,(k,v)=>essayById.has(k)&&['hard','fuzzy','known'].includes(v));
 each(d.essayOutlines,(k,v)=>essayById.has(k)&&typeof v==='string'&&v.length<=10000);
 each(d.essayWords,(k,v)=>essayById.has(k)&&typeof v==='string'&&v.length<=3000&&perLine(v).every(w=>essayPlainAnswer(essayById.get(k)).includes(w)));
 each(d.essayDrafts,(k,v)=>essayById.has(k)&&obj(v)&&typeof v.outline==='string'&&typeof v.words==='string'&&v.outline.length<=10000&&v.words.length<=3000);
 each(d.seen,(k,v)=>byId.has(k)&&obj(v)&&nat(v.n)&&nat(v.c)&&v.n>=v.c&&nat(v.when));
 each(d.day,(k,v)=>/^\d{4}-\d{1,2}-\d{1,2}$/.test(k)&&nat(v));
 check(typeof d.scope==='string'&&Object.keys(sets).includes(d.scope));
 each(d.favorites,(k,v)=>k==='study'&&Array.isArray(v)&&v.every(id=>byId.has(id)));
 each(d.wrongBook,(k,v)=>k==='study'&&Array.isArray(v)&&v.every(x=>byId.has(x)||(obj(x)&&byId.has(x.id)&&nat(x.rightCount)&&nat(x.wrongCount)&&safe(x.status))));
 const validChoice=(id,keys)=>byId.has(id)&&Array.isArray(keys)&&new Set(keys).size===keys.length&&keys.every(key=>byId.get(id).options.some(o=>o.key===key));
 check(Array.isArray(d.records)&&d.records.length<=50);
 for(const r of d.records){
  check(obj(r)&&safe(r.name)&&safe(r.scope)&&[r.t,r.total,r.correct,r.attempted].every(nat));
  check(Array.isArray(r.answers)&&r.answers.length>0&&r.answers.every(a=>Array.isArray(a)&&validChoice(a[0],a[1])&&typeof a[2]==='boolean'&&
   (a.length===3||(a.length===4&&typeof a[3]==='string'&&a[3].length===byId.get(a[0]).options.length&&validChoice(a[0],reviewOrder(a))))));
 }
 const s=d.session;
 if(s!==null){
  check(obj(s)&&safe(s.name)&&safe(s.scopeName)&&Object.keys(modeNames).includes(s.mode)&&typeof s.exam==='boolean'&&typeof s.read==='boolean');
  check(Array.isArray(s.ids)&&s.ids.every(id=>byId.has(id))&&nat(s.idx)&&s.idx<s.ids.length);
  check([s.start,s.deadline,s.answered,s.correct,s.wrong].every(nat));
  each(s.orders,(k,v)=>validChoice(k,v)&&v.length===byId.get(k).options.length);
  each(s.draft,validChoice);each(s.seenRead,(k,v)=>byId.has(k)&&v===1);
  each(s.answerState,(k,v)=>obj(v)&&validChoice(k,v.chosen));
  check(Array.isArray(s.details)&&s.details.every(m=>obj(m)&&validChoice(m.questionId,m.chosen)&&typeof m.correct==='boolean'));
 }
 return payload;
}
window.studyFileResult=function(kind,text){
 if(kind==='cancel')return;
 if(kind==='done'){hide();toast('学习数据已导出');return}
 if(kind!=='read'){toast('文件读写失败，请换个位置再试');return}
 try{
  backupPending=null;
  const {created,data}=parseBackup(text);
  backupPending=data;
  sheet('确认恢复学习数据',`<p>备份时间　${esc(new Date(created).toLocaleString('zh-CN'))}</p>
   <p>已练 ${Object.keys(data.seen).length} 题，学习记录 ${data.records.length} 轮<br>要背 ${data.essayPlan.length} 题，自编提纲 ${Object.keys(data.essayOutlines).length} 份</p>
   <div class="etips">此操作会替换本机的学习记录和续练位置。请先确认已有当前数据的备份。AI 助手设置和缓存保持不变。</div>`,
   `<div class="grid2">${button('close','取消','ghost')}${button('applyBackup','确认恢复','primary')}</div>`,'restore');
 }catch(e){toast('备份无效或版本不兼容，原记录未变')}
};
function restoreBackup(){
 if(!backupPending||modal!=='restore')return;if(unreadableAtStartup){toast('原数据读取异常，请重启后再试');return}
 const {banks,...keep}=st;
 try{localStorage.setItem(KEY,JSON.stringify({...keep,...backupPending}))}
 catch(e){toast('空间不足，原记录未变');return}
 Object.assign(st,backupPending);backupPending=null;storageOK=true;
 essayQuery='';essayOpenCh='';essayFilter='all';resetEssayCardState();
 go('me');toast('已恢复学习数据');
}

function me(){
 const a=picked(list), aiReady=!!String(st.ai.key||'').trim(), em=essayMasteryStats(plannedQuestions());
 return title('我的')+metrics([[doneCount(list),'客观题已练'],[em.known,'简答已背熟'],[percent(a.correct,a.total),'答题正确率']])+
 `<div class="card">${line('backup','files','学习数据备份','导出或恢复刷题记录、背诵清单与提纲','','green')}${line('history','clock','学习记录','最近 50 轮练习和考试',st.records.length+' 轮','blue')}${line('review:favorite','star','我的收藏','',favorites().length+' 题','gold')}${line('aiOpen','spark','AI 助手设置（DeepSeek）','错题解析、简答口诀与默写抽查',aiReady?'已配置':'未配置','blue')}${line('prefs','tune','刷题设置','字号、夜间模式、选项顺序、错题清理','','green')}</div>
 ${section('关于题库')}<div class="card">${line('notes','paper','题库来源与校订','客观题 '+list.length+' 题 + 简答 '+essayList.length+' 题')}${line('pending','info','待核题目','未计入练习和考试',window.questionBank.review.length+' 题','gold')}${line('about','book','关于思政刷题','基于 Shiroha Quiz · 定制版 1.4.0','','blue')}</div>
 <p class="tip">答题记录、背诵进度与 API Key 仅保存在这台设备上。清除应用数据或卸载应用会删除本地数据。</p>${nav()}`
}
function historyPage(){
 const a=st.records;
 return header('学习记录','nav:me')+(a.length?'<div class="card">'+a.map((m,i)=>line('result:'+i,m.exam?'exam':'list',m.name+' · '+m.scope,new Date(m.t).toLocaleString('zh-CN',{hour12:false})+' · '+m.correct+'/'+m.answers.length+' 题正确',m.exam?Math.round(m.correct*100/m.answers.length)+' 分':percent(m.correct,m.answers.length),m.exam?'gold':'blue')).join('')+'</div>':blank('clock','还没有学习记录','完成一轮练习或交卷后就能回顾答案。'))
}
function prefs(inQ=false){
 let text=`<h3>题目字号</h3>${gap}${choices('size',{'16':'小','18':'标准','20':'大','23':'特大'},st.font,'equal')}${gap}
 <div class="card">${switcher('dark','夜间模式')}${switcher('advance','答对自动下一题','判分后约 1 秒切换')}${switcher('scramble','打乱选项','下轮生效，判断题保持原顺序')}
 ${line('aiOpen','spark','AI 助手设置（DeepSeek）','API Key 与内置提示词',st.ai.key?'已配置':'未配置','blue')}
 ${button('askClearWrong',`<span class="fill"><b class="reset">清空错题本</b><small>当前待复习 ${wrongList().length} 题，不影响收藏与已练记录</small></span><span class="trail">${ico('next')}</span>`,'listrow')}</div>`;
 sheet('刷题设置',text,inQ?button('leave','退出本轮','ghost full'):button('close','完成','primary full'),inQ?'qmenu':'prefs')
}
function proof(q){
 if(!q.proof||!q.proof.length)return toast('本题无扫描原卷');
 const src=q.sources[0];
 const others=q.sources.slice(1).map(([n,p,e])=>sourceNames[n]+' 第 '+p+(e!==p?'–'+e:'')+' 页');
 const original=`<p><b>${esc(sourceNames[src[0]])}</b></p>
 <div class="tip">第 ${src[1]}${src[2]!==src[1]?'–'+src[2]:''} 页 · 点击图片放大或缩小</div>`;
 const scans=files=>`<div class="zoom" data-do="zoom">${files.map(v=>`<img class="proof" alt="原卷摘图" src="${v}">`).join('')}</div>`;
 sheet('原卷核对',original+(q.note?'<p class="notice">'+esc(q.note)+'</p>':'')+(q.id[0]==='S'?'<p class="notice">原卷中的红字标记不可靠，本题采用补充参考答案。</p>':'')+
 scans(q.proof)+((q.proof2&&q.proof2.length)?'<b>同题另一处原卷</b>'+scans(q.proof2):'')+
 (others.length?'<div class="tip">同题还见<br>'+[...new Set(others)].map(esc).join('<br>')+'</div>':'')+
 (st.scramble?'<p class="tip">如已打乱选项，请对照选项文字。</p>':''),'','proof')
}
function showNotes(){
 sheet('题库来源与校订',`<div class="prose"><h3>核心题库 · ${sets.core.length} 题</h3><p>《题库1》是习思想概论的主来源，《题库3》用于核对重复题号与页码。法治思想来自《考试题及答案 (1)》。选项相同但顺序不同的题只留一份。部分表述和年份沿用原卷语境。</p><p>扫描件已转成可搜索的文字。答题后点“查看原卷”，可对照原题、答案和页码。</p>
 <h3>济海湾专题 · ${sets.J.length} 题</h3><p>《济海湾专题_分章考题》中的选择题和判断题按原顺序收录，可在首页分章练习。第一、二讲没有独立客观题，资料未列第八章。五道同题与概论或雨课堂共用进度，全部题库中各计一次。第十四章第 13 题按原资料保留多选题型，参考答案只列一项。</p>
 <h3>雨课堂习题（独立专题） · ${sets.Y.length} 题</h3><p>整理自哈尔滨工程大学雨课堂 13 次课课堂习题，已剔除 1 道无标准答案的互动投票题及 2 道重复题，修正原课件文字错漏，不导入任何旧作答或错题记录。</p>
 <h3>十五五纲要（独立专题） · ${sets.W.length} 题</h3><p>依据《十五五规划纲要第一篇复习提纲》编制，涵盖时期定位、发展环境、指导方针、六项原则、七项目标、2035 远景及专栏 1 关键指标，每题附有原文依据。</p>
 <h3>简答背诵（独立模块） · ${essayChapters.length} 章 ${essayList.length} 题</h3><p>整理自《习思想复习.docx》，可自选背诵范围，其余题可查阅参考答案。支持自编提纲、按自选原词挖空、三态熟练度标记以及 DeepSeek AI 提炼口诀与默写抽查。</p>
 <h3>补充练习 · ${sets.S.length} 题</h3><p>《题库试题 (1)》中的红色多为第一项，不能据此判断正确答案。完整题目另配参考答案，单独标记。切换到“全部题库”可以混合练习。</p>
 <h3>校订与保留</h3><p>校订了以下题目的明显冲突，均可查看原卷。</p>${list.filter(q=>q.proof2).map(q=>button('noteItem:'+q.id,esc(q.id)+'　'+esc(q.question.slice(0,16))+'…','link left full')).join('')}
 <p>空白页、缺题干或选项的残题、填空和连线题未纳入。另有四道无可靠参考答案的题目只保留原题。</p>${button('pending','查看待核题目'+ico('next'),'link')}</div>`,'','notes')
}
function details(q,entry=null){
 if(screen!=='detail'){detailPrev=screen;scrollBefore=scrollY}
 const topic=!!(q.jh&&!entry&&detailPrev==='banks'&&isTopic(bankFilter));
 detail={q,entry,topic,order:topic?q.jh.order:reviewOrder(entry)};go('detail')
}
function detailPage(){
 const {q,entry}=detail;
 const ids=wrongList().some(x=>x.id===q.id);
 return header(entry?'答题回顾':'题目详情','detailBack',starButton(q))+
 qbody(q,entry?entry[1]:[],true,!!entry,detail.order,true)+
 `<div class="fixed qfoot">${ids?button('master:'+q.id,'移出错题本','ghost fill'):button('detailBack','返回','ghost fill')}${button('alone:'+q.id,'单题练习','primary fill')}</div>`
}
function render(){
 applyTheme();if(screen==='quiz'&&!st.session)screen='home';
 if(screen==='essayStudy'&&!curEssay())screen='essay';
 if(screen==='quiz'&&st.session.read){st.session.seenRead[current().id]=1;save()}
 app.innerHTML=({home,banks,essay:essayHome,essayStudy:essayStudyPage,me,review:reviewPage,quiz,history:historyPage,result,detail:detailPage}[screen]||home)();
 if(screen==='quiz')tick()
}
function dismiss(){
 if(modal==='editor'){leaveEditor(true);return}
 if(modal==='restore')backupPending=null;
 if(modal==='scope-config'||modal==='chapter-config'){showSetup();return}
 hide()
}
window.quizBack=function(){
 if(modal){dismiss();return true}
 if(screen==='quiz'){leave();return true}
 if(screen==='essayStudy'){go('essay');return true}
 if(screen==='detail'){go(detailPrev||'banks',scrollBefore);return true}
 if(screen==='result'){go(returnTo);return true}
 if(screen==='history'){go('me');return true}
 if(screen!=='home'){go('home');return true}
 return false
};
function action(act,el){
 const [cmd,k,v]=act.split(':');
 clearTimeout(timerNext);
 switch(cmd){
 case 'nav':pageSize=20;if(k==='banks'){query='';bankFilter='all';typeFilter='all'}go(k);break;
 case 'search':query='';bankFilter='all';typeFilter='all';pageSize=20;go('banks');$('#search').focus();break;
 case 'scope':scopePicker();break;
 case 'chapters':topicPicker(k);break;
 case 'choose':case 'chapter':
  if(v==='banks'){bankFilter=k;typeFilter='all';pageSize=20;go('banks');break}
  if(v==='config'){config.scope=k;showSetup();break}
  st.scope=k;save();go('home');
  if(st.session)toast('已切换题库，新一轮使用此范围');
  break;
 case 'quick':promptQuick();break;
 case 'kind':setup('special',k);break;
 case 'setup':setup(k);break;
 case 'cfg':if(k==='scope'){scopePicker('config');break}config[k]=!config[k];showSetup();break;
 case 'limit':config.count=k;showSetup();break;
 case 'minutes':config.minutes=+k;showSetup();break;
 case 'type':config.type=k;showSetup();break;
 case 'start':begin();break;
 case 'replace':if(pending)prepare(pending.items,pending.c,true);break;
 case 'resume':go('quiz');break;
 case 'close':dismiss();break;
 case 'leave':leave();break;
 case 'pause':save();go('home');break;
 case 'end':endAsk();break;
 case 'finish':finish();break;
 case 'missing':{
  const s=st.session,i=s.ids.findIndex(id=>s.read?!s.seenRead[id]:s.exam?!(s.draft[id]&&s.draft[id].length):!(s.answerState[id]&&s.answerState[id].answered));
  if(i>=0){let id=s.ids[i];if((s.answerState[id]&&s.answerState[id].revealed)){delete s.answerState[id];delete s.draft[id]}jump(i)}break}
 case 'opt':select(byId.get(k),v);break;
 case 'prev':jump(st.session.idx-1);break;
 case 'next':jump(st.session.idx+1);break;
 case 'jump':jump(+k);break;
 case 'check':submitPractice();break;
 case 'reveal':reveal();break;
 case 'grid':grid();break;
 case 'star':E.toggleFavoriteV27(k);el.outerHTML=starButton(byId.get(k));break;
 case 'master':E.removeWrong(k);save();go(detailPrev||'review',scrollBefore);toast('已移出错题本');break;
 case 'askClearWrong':confirmBox('清空错题本？','将清空全部待复习错题记录，已练题目和收藏不受影响。','clearWrong','确认清空','取消');break;
 case 'clearWrong':st.wrongBook={};save();hide();render();toast('错题本已清空');break;
 case 'aiOpen':aiTestMsg='';aiSettings();break;
 case 'aiToggleKey':{const f=readAiForm();st.ai.key=f.key;st.ai.baseUrl=f.baseUrl;st.ai.model=f.model;st.ai.prompt=f.prompt===DEFAULT_AI_PROMPT.trim()?'':f.prompt;aiRevealKey=!aiRevealKey;aiSettings();break}
 case 'aiModel':{const f=readAiForm();st.ai.key=f.key;st.ai.baseUrl=f.baseUrl;st.ai.model=k;st.ai.prompt=f.prompt===DEFAULT_AI_PROMPT.trim()?'':f.prompt;aiSettings();break}
 case 'aiResetPrompt':{const f=readAiForm();st.ai.key=f.key;st.ai.baseUrl=f.baseUrl;st.ai.model=f.model;st.ai.prompt='';aiSettings();toast('已恢复默认提示词');break}
 case 'aiSave':if(saveAiForm()){hide();render()}break;
 case 'aiTest':testAiConnection();break;
 case 'ai':explainWithAi(k,v==='force');break;
 // Short-answer memorization actions
 case 'eReset':essayQuery='';essayFilter='all';redrawPlan();break;
 case 'eChoose':essayFilter='all';essayQuery='';essayOpenCh=essayChapters[0].id;render();$('#plan-tabs').scrollIntoView({block:'start'});break;
 case 'eFilter':essayFilter=k;redrawPlan();break;
 case 'eToggleCh':essayOpenCh=essayOpenCh===k?'':k;redrawPlan();break;
 case 'ePick':{
  const q=essayById.get(k);if(!q)break;
  const yes=!planned(k), studying=screen==='essayStudy';setPlan([q],yes);hide();
  if(studying){resetEssayCardState();go(st.essayDeck?'essayStudy':'essay')}
  else redrawPlan();
  if(storageOK)toast(yes?'已加入背诵清单':'已移到参考，保留提纲和背诵记录');break;
 }
 case 'ePickCh':{
  const qs=essayList.filter(q=>q.chapterId===k);
  if(qs.every(q=>planned(q.id)))confirmBox('本章移到参考？','会保留本章的提纲、收藏和背诵记录。','eUnpickCh:'+k,'移到参考');
  else{setPlan(qs,true);redrawPlan()}break;
 }
 case 'eUnpickCh':setPlan(essayList.filter(q=>q.chapterId===k),false);hide();redrawPlan();break;
 case 'ePickAll':{
  const all=st.essayPlan.length===essayList.length;
  confirmBox(all?'全部移到参考？':'全选所有大题？',all?'背诵清单会清空，所有提纲、收藏和背诵记录都会保留。':'全部 '+essayList.length+' 道大题都会加入背诵清单。','eApplyAll:'+(all?'off':'on'),all?'移到参考':'全部加入');break;
 }
 case 'eApplyAll':setPlan(essayList,k==='on');essayFilter='all';essayQuery='';hide();redrawPlan();break;
 case 'eLegacy':if(st.essayLegacy)confirmBox('沿用上版题单？','会将这 '+st.essayLegacy.ids.length+' 题加入清单，并从上版的位置继续背诵。','eLoadLegacy','加入并继续');break;
 case 'eLoadLegacy':{
  const old=st.essayLegacy;if(!old)break;
  const qs=old.ids.map(id=>essayById.get(id)).filter(Boolean);setPlan(qs,true);
  st.essayLegacy=null;startEssayDeck(old.name,qs,old.idx);break;
 }
 case 'eOpen':essayPreview(k);break;
 case 'eRefFav':toggleEssayFav(k);redrawPlan();essayPreview(k);break;
 case 'eStudyOne':{const qs=plannedQuestions();if(planned(k))startEssayDeck('我的背诵清单',qs,qs.findIndex(q=>q.id===k));break}
 case 'eEdit':essayEditor(k);break;
 case 'eAddText':appendSelection(k);break;
 case 'eSeed':{
  const field=$('#essay-outline'),seed=essayById.get(editorId).outline.join('\n');
  if(!field.value.includes(seed)){
   const value=(field.value.trim()?field.value.trim()+'\n':'')+seed;
   if(value.length>10000){toast('提纲已满，先删掉一些内容');break}
   field.value=value;toast('已载入，可继续修改');
  }
  field.focus();break;
 }
 case 'eCancelEdit':leaveEditor(false);break;
 case 'eSaveEdit':saveEdit();break;
 case 'eResume':if(st.essayDeck){resetEssayCardState();go('essayStudy')}break;
 case 'eStartCh':{const ch=essayChapters.find(c=>c.id===k);if(ch)startEssayDeck(ch.short,plannedQuestions().filter(q=>q.chapterId===k));break}
 case 'eStartSearch':startEssayDeck('搜索结果',visibleEssays().filter(q=>planned(q.id)));break;
 case 'eStart':{
  const items=plannedQuestions();
  if(k==='weak'){
   const order={hard:0,fuzzy:1,'':2};
   startEssayDeck('未背熟的题',items.filter(q=>st.essayMastery[q.id]!=='known').sort((a,b)=>order[st.essayMastery[a.id]||'']-order[st.essayMastery[b.id]||'']));
  }else if(k==='all')startEssayDeck('我的背诵清单',items);
  else if(k==='rand')startEssayDeck('随机抽背',E.shuffle(items).slice(0,15));
  else if(k==='fav')startEssayDeck('星标抽背',items.filter(q=>isEssayFav(q.id)));
  break;
 }
 case 'eMode':essayMode=k;if(k==='cloze'){essayClozeAll=false;essayClozeOpen=new Set()}updateEssayStudy();break;
 case 'eStage':essayStage=+k;updateEssayStudy();break;
 case 'eCloze':{const idx=+k;if(essayClozeOpen.has(idx))essayClozeOpen.delete(idx);else essayClozeOpen.add(idx);updateEssayStudy();break}
 case 'eClozeToggle':essayClozeAll=!essayClozeAll;if(!essayClozeAll)essayClozeOpen=new Set();updateEssayStudy();break;
 case 'eMark':{if(!planned(k)||!curEssay()||curEssay().id!==k)break;st.essayMastery[k]=v;save();updateEssayStudy();toast({hard:'已标记为没记住',fuzzy:'已标记为有点模糊',known:'已标记为已背熟'}[v]||'已更新');break}
 case 'eStar':toggleEssayFav(k);updateEssayStudy();break;
 case 'ePrev':if(st.essayDeck)essayJump(st.essayDeck.idx-1);break;
 case 'eNext':if(st.essayDeck)essayJump(st.essayDeck.idx+1);break;
 case 'eJump':essayJump(+k);break;
 case 'eGrid':essayGrid();break;
 case 'eMnem':essayGenerateMnemonic(k,v==='force');break;
 case 'eDictToggle':essayDictOpen=!essayDictOpen;updateEssayStudy();break;
 case 'eDictClear':essayDictText='';if(curEssay())delete essayDictRuntime[curEssay().id];updateEssayStudy();break;
 case 'eDictRun':essayCheckDictation(k);break;
 case 'review':review=k;pageSize=20;go('review');break;
 case 'bankFilter':bankFilter=k;pageSize=20;go('banks');break;
 case 'filter':typeFilter=k;pageSize=20;go('banks');break;
 case 'more':pageSize+=20;render();break;
 case 'detail':case 'noteItem':details(byId.get(k));break;
 case 'detailBack':window.quizBack();break;
 case 'alone':prepare([byId.get(k)],{mode:'special',scope:detail.topic?bankFilter:k[0]});break;
 case 'result':historyIndex=+k;returnTo='history';go('result');break;
 case 'resultBack':go(returnTo);break;
 case 'history':go('history');break;
 case 'inspect':{const a=st.records[historyIndex].answers[+k];details(byId.get(a[0]),a);break}
 case 'retry':case 'redo':prepare(st.records[historyIndex].answers.filter(x=>cmd==='redo'||!x[2]).map(x=>byId.get(x[0])),{mode:cmd==='redo'?'seq':'retry',scope:'all'});break;
 case 'source':topicSource(byId.get(k));break;
 case 'proof':proof(byId.get(k));break;
 case 'zoom':el.classList.toggle('wide');break;
 case 'qmenu':case 'prefs':prefs(screen==='quiz');break;
 case 'size':st.font=+k;save();applyTheme();prefs(screen==='quiz');break;
 case 'switch':st[k]=!st[k];save();applyTheme();prefs(screen==='quiz');break;
 case 'notes':showNotes();break;
 case 'pending':sheet('待核题目',`<p class="tip">以下题目没有可靠的参考答案，仅供查阅，不参与判分。</p>${window.questionBank.review.map((b,i)=>`<div class="section"><b>${i+1}. ${esc(b.q)}</b></div><div class="tip">题库试题 (1).pdf · 第 ${b.page} 页</div>${b.proof.map(t=>'<img class="proof" src="'+t+'" alt="原题">').join('')}`).join('')}`);break;
 case 'backup':backupPage();break;
 case 'saveBackup':case 'readBackup':{
  if(!window.StudyFiles){toast('请在 Android 应用中操作');break}
  if(cmd==='saveBackup')window.StudyFiles.save(backupText());
  else window.StudyFiles.read();
  break;
 }
 case 'applyBackup':restoreBackup();break;
 case 'about':sheet('关于思政刷题',`<div class="prose"><p>思政刷题 1.4.0 · 定制版</p><p>基于 reiqr 的 Shiroha Quiz，内置原卷客观题库、济海湾专题、雨课堂习题、十五五纲要专题及习思想简答背诵（14 章 76 题），支持接入 DeepSeek API 进行客观题错题解析、简答题口诀提炼与默写抽查。</p><p class="text">github.com/reiqr/shiroha-quiz<br>源代码采用 GNU GPL v3 许可。题目及截图来自用户提供的资料，权利归原权利人。</p>${button('license','查看软件许可证'+ico('next'),'link')}</div>`);break;
 case 'license':sheet('GNU GPL v3','<div class="text mini">'+esc(window.licenseText)+'</div>');break;
 }
}
document.addEventListener('click',e=>{
 if(e.target.classList.contains('shade')){dismiss();return}
 const el=e.target.closest('[data-do]');if(el&&!el.disabled){if((st.session&&st.session.exam)&&st.session.deadline<=Date.now()){tick();return}action(el.dataset.do,el)}
});
document.addEventListener('input',e=>{
 if(e.target.id==='search'){query=e.target.value;pageSize=20;$('#bank-results').innerHTML=bankResults();window.scrollTo(0,0)}
 else if(e.target.id==='essay-search'){essayQuery=e.target.value;$('#essay-results').innerHTML=essayChapterResults()}
 else if(e.target.id==='essay-dict'){essayDictText=e.target.value}
});
let touch=null;
document.addEventListener('touchstart',e=>{touch=(screen==='quiz'||screen==='essayStudy')&&!modal&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY,Date.now()]:null},{passive:true});
document.addEventListener('touchend',e=>{
 if(!touch||modal||(screen!=='quiz'&&screen!=='essayStudy')||!e.changedTouches.length)return;
 const [x,y,t]=touch;touch=null;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
 if(x>22&&x<innerWidth-22&&Math.abs(dx)>78&&Math.abs(dy)<Math.abs(dx)/2&&Date.now()-t<650){
  if(screen==='quiz')jump(st.session.idx+(dx<0?1:-1));
  else if(st.essayDeck)essayJump(st.essayDeck.idx+(dx<0?1:-1));
 }
},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.quizBack()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(modal==='editor'&&editorId)st.essayDrafts[editorId]=currentDraft();save()}else tick()});
window.addEventListener('pagehide',save);
setInterval(tick,1000);render();tick();
})();