/*
 * Shiroha Quiz / offline study edition. GPL-3.0, see LICENSE.txt.
 * Derived from reiqr/shiroha-quiz, apps/android/app/src/main/assets/web/app.js
 * https://github.com/reiqr/shiroha-quiz/tree/292e6c04c48aa31b3ba70b8e9d36393458964e11
 * Changes 2026-12-25: isolate the objective-question engine, supply an immutable
 * bundled bank and a mobile UI, reset the consecutive-right counter on errors.
 */
'use strict';
function makeQuizEngine(state,saveSilent,toast){
const CURRENT_SCHEMA_VERSION=1;
let practice=null, view=null;
function activeBank(){ return view || state.banks[0]; }
function normalizeQuestion(q,i) {
  const type=q.type;
  const options=type==='judge'?normalizeJudgeOptions(q.options):q.options;
  const answer=normalizeAnswer(q.answerKeys||q.answer||[],options,type);
  return {...q,type,options,answer,normalized:normalizeText(q.question),number:q.number||i+1,score:1};
}
const TYPE_LABEL={single:'单选题',multiple:'多选题',multi:'多选题',judge:'判断题',blank:'填空题',short:'简答题',short_answer:'简答题'};
function now(){return new Date().toISOString()}
function isTextType(t){return t==='blank'||t==='short'||t==='short_answer'}
function normalizeTextAnswerForCompare(s){return String(s||'').trim().replace(/[\s\u3000]+/g,'').replace(/[，,。.;；:：、!！?？]/g,'').toLowerCase()}
function normalizeText(t){return String(t).replace(/[\s\u3000]/g,'').replace(/[（）()【】\[\]{}。？?！!，,、：:；;\.\*]/g,'').toLowerCase()}
function stripQuestionImages(s){return String(s||'').replace(/!\[[^\]]*\]\(data:image\/[^)]+\)/g,'[图片]')}
function short(s,n){s=stripQuestionImages(String(s||''));return s.length>n?s.slice(0,n)+'…':s}
function esc(s){return String((s==null?'':s)).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}
function normalizeOptionKey(k){
  k=String(k||'').trim();
  if(k==='0')return 'D';
  if(/^[a-g]$/.test(k))return k.toUpperCase();
  if(/^[A-G]$/.test(k))return k;
  return k;
}
function normalizeAnswer(answer,options,type){
  const out=[];
  for(const raw of (answer||[])){
    const token=String((raw==null?'':raw)).trim();if(!token)continue;
    const key=mapAnswerToken(token,options,type);
    if(Array.isArray(key))out.push(...key);else if(key)out.push(key);
  }
  return [...new Set(out.map(x=>String(x).trim().toUpperCase()).filter(Boolean))];
}
function mapAnswerToken(token,options,type){
  let t=String(token).trim();
  if(type==='judge')return judgeToKey(t,options);
  if(/^[A-Ga-g]$/.test(t))return t.toUpperCase();
  if(/^[A-Ga-g]{2,7}$/.test(t))return t.toUpperCase().split('');
  if(/^[1-9]$/.test(t))return t;
  if(/^[1-9]{2,9}$/.test(t))return t.split('');
  // 非判断题不把 √/×/v/x 当成 A/B，避免题型误判时静默错配。
  if(isJudgeSymbolAnswer(t))return '';
  const hit=options.find(o=>normalizeText(o.text)===normalizeText(t)||normalizeText(o.text).includes(normalizeText(t))&&normalizeText(t).length>=2);
  return hit?hit.key:t;
}
function isJudgeAnswer(a){return /^(?:A|B|对|错|正确|错误|是|否|√|✓|✔|×|X|x|v|V|T|F|True|False)$/i.test(String((a==null?'':a)).trim())}
function isJudgeSymbolAnswer(a){return /^(?:对|错|正确|错误|是|否|√|✓|✔|×|X|x|v|V|T|F|True|False)$/i.test(String((a==null?'':a)).trim())}
function isRawJudgeSymbolAnswer(a){return isJudgeSymbolAnswer(String((a==null?'':a)).replace(/^(?:答案|正确答案|参考答案|标准答案)\s*[:：]?\s*/,'').trim())}
function isJudgeCorrectToken(t){return /^(?:对|正确|是|√|✓|✔|v|V|T|True)$/i.test(String((t==null?'':t)).trim())}
function isJudgeWrongToken(t){return /^(?:\u9519|\u9519\u8bef|\u5426|\u00D7|X|x|F|False)$/i.test(String((t==null?'':t)).trim())}
function isExactJudgeOptionText(s){return /^(?:\u5bf9|\u9519|\u6b63\u786e|\u9519\u8bef|\u662f|\u5426|\u221A|\u2713|\u2714|\u00D7|x|true|false)$/i.test(String(s||'').trim())}
function normalizeJudgeOptions(options){
  options=(options||[]).filter(o=>o&&o.text).map(o=>({key:normalizeOptionKey(o.key),text:String(o.text||'').trim()}));
  if(!options.length)return [{key:'A',text:'正确'},{key:'B',text:'错误'}];
  if(options.length===1){
    const t=normalizeText(options[0].text);
    if(/^(对|正确|是|√|v|true)$/.test(t))return [options[0],{key:'B',text:'错误'}];
    if(/^(错|错误|否|×|x|false)$/.test(t))return [{key:'A',text:'正确'},options[0]];
  }
  return options;
}
function judgeOptionMap(options){
  options=normalizeJudgeOptions(options);
  const exactCorrect=options.find(o=>/^(对|正确|是|√|✓|✔|true)$/i.test(String(o.text||'').trim()));
  const exactWrong=options.find(o=>/^(错|错误|否|×|x|false)$/i.test(String(o.text||'').trim()));
  const looseCorrect=options.find(o=>/(^|[^不非])(?:对|正确|是|√|✓|✔|true)/i.test(String(o.text||'')));
  const looseWrong=options.find(o=>/(错|错误|否|×|x|false)/i.test(String(o.text||'')));
  return {
    correctKey:(exactCorrect||looseCorrect||options[0]||{key:'A'}).key,
    wrongKey:(exactWrong||looseWrong||options[1]||{key:'B'}).key,
    confidence:!!((exactCorrect||looseCorrect)&&(exactWrong||looseWrong))
  };
}
function judgeToKey(a,options){
  const t=String((a==null?'':a)).trim();
  const map=judgeOptionMap(options);
  if(/^[A-Ba-b]$/.test(t))return t.toUpperCase();
  // 判断题只接受 A/B 或明确的对错符号；C/D/E 等选择题答案不再静默接受。
  if(/^[C-Gc-g]$/.test(t))return '';
  if(isJudgeCorrectToken(t))return map.correctKey;
  if(isJudgeWrongToken(t))return map.wrongKey;
  return '';
}
function validateQuestion(q){
  if(!q.question)return'缺少题干';
  if(['single','multiple'].includes(q.type)&&!q.options.length)return'选择题缺少选项';
  if(q.type==='judge'){
    const map=judgeOptionMap(q.options||[]);
    const keys=(q.options||[]).map(o=>o.key);
    if(!keys.length)return'判断题缺少正确/错误选项';
    if(!q.answer.length)return'缺少答案';
    if(q.answer.some(a=>!keys.includes(a)))return'判断题答案无法映射到正确/错误';
    if(q.answer.length>1)return'判断题出现多个答案';
    if(!map.confidence&&!(keys.includes('A')&&keys.includes('B')))return'判断题选项含义疑似不明确';
  }
  if(!q.answer.length)return isTextType(q.type)?'缺少参考答案':'缺少答案';
  const keys=q.options.map(o=>o.key);
  if(['single','multiple'].includes(q.type)&&q.answer.some(a=>!keys.includes(a)))return'答案超出选项范围';
  if(q.type==='single'&&q.answer.length>1)return'单选题出现多个答案';
  if(q.type==='multiple'&&q.answer.length===1)return'多选题只有一个答案';
  if(['single','multiple','judge'].includes(q.type)&&/(?:^|[\s。？！?])A\s*[^\s]{1,40}$/.test(q.question||'')&&q.options.some(o=>o.key==='B')&&!q.options.some(o=>o.key==='A'))return'题干疑似混入A选项';
  if(/【\s*(?:答案|正确答案|参考答案)|(?:答案|正确答案|参考答案)\s*(?:\:|：)/.test(q.question||''))return'题干残留答案标记';
  if((q.options||[]).some(o=>String(o.text||'').length>240||/【?\s*(?:答案|正确答案)|\b\d{1,3}\s*[、.．:：].+【?\s*答案/.test(o.text||'')))return'选项疑似粘连';
  return'正常';
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function answerDisplay(ans){return (ans||[]).join(isTextTypeValueList(ans)?'；':'')}
function isTextTypeValueList(ans){return (ans||[]).some(x=>String(x).length>1&&!/^[A-G1-9]$/.test(String(x)))}
function same(a,b){return JSON.stringify([...a].sort())===JSON.stringify([...b].sort())}
function sameAnswerForQuestion(q,chosen,answer){
  if(isTextType(q.type)){
    const user=normalizeTextAnswerForCompare((chosen||[]).join('；'));
    return !!user&&(answer||[]).some(a=>normalizeTextAnswerForCompare(a)===user);
  }
  return same(chosen,answer);
}
function getWrongEntries(bid=activeBank().id){const v=state.wrongBook[bid]||[];if(!Array.isArray(v))return[];return v.map(x=>typeof x==='string'?{id:x,wrongCount:1,rightCount:0,lastWrongAt:'',lastCorrectAt:'',status:'未掌握'}:{id:x.id,wrongCount:Number(x.wrongCount||0),rightCount:Number(x.rightCount||0),lastWrongAt:x.lastWrongAt||'',lastCorrectAt:x.lastCorrectAt||'',status:x.status||'未掌握'}).filter(x=>x.id)}
function setWrongEntries(entries,bid=activeBank().id){state.wrongBook[bid]=entries}
function addWrong(id){const bid=activeBank().id;const arr=getWrongEntries(bid);let e=arr.find(x=>x.id===id);if(!e){e={id,wrongCount:0,rightCount:0,lastWrongAt:'',lastCorrectAt:'',status:'未掌握'};arr.push(e)}e.wrongCount++;e.rightCount=0;e.lastWrongAt=now();e.status=e.wrongCount>=2?'未掌握':'复习中';setWrongEntries(arr,bid)}
function markRight(id){const bid=activeBank().id;const arr=getWrongEntries(bid);let e=arr.find(x=>x.id===id);if(!e)return;e.rightCount++;e.lastCorrectAt=now();e.status=e.rightCount>=2?'已掌握':'复习中';setWrongEntries(arr,bid)}
function removeWrong(id){const bid=activeBank().id;setWrongEntries(getWrongEntries(bid).filter(x=>x.id!==id),bid)}
function makeAnswerDetail(q,chosen,ok,score,totalScore){return {questionId:q.id,question:short(q.question,120),type:q.type,category:q.category||'',chosen:[...chosen],answer:[...q.answer],correct:!!ok,score:ok?score:0,fullScore:score,time:now()}}
function addWrongOnExam(id,isWrong){if(isWrong)addWrong(id);else markRight(id)}
function defaultBank(){
  const qb=window.questionBank||{meta:{title:'内置题库（按需加载）'},questions:[]};
  const qs=Array.isArray(qb.questions)?qb.questions:[];
  return {id:'study',name:qs.length?((qb.meta&&qb.meta.title)||'默认题库'):'内置题库（待加载）',createdAt:now(),updatedAt:now(),questions:qs.map(normalizeQuestion),builtInLazy:!qs.length};
}
function filteredQuestions(source,type,order,limit){
  let qs=[...activeBank().questions];
  if(source==='wrong'){const ids=new Set(getWrongEntries(activeBank().id).filter(e=>e.status!=='已掌握').map(e=>e.id));qs=qs.filter(q=>ids.has(q.id))}
  if(source==='favorite'){const ids=new Set(getFavoriteIdsV27(activeBank().id));qs=qs.filter(q=>ids.has(q.id))}
  if(type&&type!=='all'){const t=type==='multi'?'multiple':type;qs=qs.filter(q=>q.type===t)}
  if(order==='random')qs=shuffle(qs);
  if(limit==='half'){qs=qs.slice(0,Math.max(1,Math.ceil(qs.length/2)))}else if(limit&&limit!=='all'){qs=qs.slice(0,Number(limit))}
  return qs;
}
function getPracticeAnswerStateV26(id){practice.answerState=practice.answerState||{};return practice.answerState[id]||{chosen:[],answered:false,revealed:false,correct:null};}
function setPracticeAnswerStateV26(id,next){practice.answerState=practice.answerState||{};practice.answerState[id]={...getPracticeAnswerStateV26(id),...next};}
function recordPracticeAnswer(q,chosen,ok){
  const current=getPracticeAnswerStateV26(q.id);if(current.answered)return;
  practice.answered++;if(ok){practice.correct++;markRight(q.id)}else{practice.wrong++;addWrong(q.id)}
  setPracticeAnswerStateV26(q.id,{chosen:[...chosen],answered:true,revealed:false,correct:!!ok,answeredAt:now()});
  practice.details.push(makeAnswerDetail(q,chosen,ok,scoreOf(q),scoreOf(q)));
}
function getFavoriteIdsV27(bid=activeBank().id){state.favorites=state.favorites||{};return Array.isArray(state.favorites[bid])?state.favorites[bid]:[];}
function setFavoriteIdsV27(ids,bid=activeBank().id){state.favorites=state.favorites||{};state.favorites[bid]=[...new Set((ids||[]).filter(Boolean))];}
function isFavoriteV27(id,bid=activeBank().id){return getFavoriteIdsV27(bid).includes(id);}
function toggleFavoriteV27(id,bid=activeBank().id){const ids=getFavoriteIdsV27(bid);if(ids.includes(id))setFavoriteIdsV27(ids.filter(x=>x!==id),bid);else setFavoriteIdsV27([...ids,id],bid);saveSilent();toast(ids.includes(id)?'已取消收藏':'已加入收藏','ok');}

function scoreOf(q){return 1}
const bank=defaultBank(); state.banks=[bank];
function select(scope,source,type,order,limit) {
  view={id:bank.id, questions:scope};
  try {return filteredQuestions(source,type,order,limit)} finally {view=null}
}
function grade(q,keys){return sameAnswerForQuestion(q,keys,q.answer)}
function record(session,q,keys){
  practice=session;
  try {recordPracticeAnswer(q,keys,grade(q,keys))} finally {practice=null}
}
return {bank,TYPE_LABEL,select,grade,record,validateQuestion,getWrongEntries,removeWrong,addWrongOnExam,
  toggleFavoriteV27,isFavoriteV27,getFavoriteIdsV27,normalizeText,answerDisplay,shuffle,esc,now,makeAnswerDetail};
}
