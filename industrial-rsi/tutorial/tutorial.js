'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const by=id=>document.getElementById(id), choice=name=>$('input[name="'+name+'"]:checked')?.value||'';
const value=id=>by(id).value.trim();
const text=(id,s)=>by(id).textContent=s;
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const localDay=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function msg(id,s,bad=false){text(id,s);by(id).classList.toggle('bad',bad)}
function jump(id){by(id).scrollIntoView({block:'start'})}
function save(name,content,type='text/markdown;charset=utf-8'){
 const blob=new Blob([content],{type}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function getFile(key){
 if(key==='kit.zip'){ $('.fallbackLink').click(); return; }
 const {file,bytes,mime}=payloads[key];
 save(file,Uint8Array.from(atob(bytes),ch=>ch.charCodeAt(0)),mime);
}
all('[data-file]').forEach(el=>el.addEventListener('click',()=>getFile(el.dataset.file)));
const popup=by('preview');
function show(title,html){
 text('ptitle',title);by('inside').innerHTML=html;popup.showModal();popup.scrollTo(0,0)
}
by('close').onclick=()=>popup.close();
popup.addEventListener('click',e=>{if(e.target===popup)popup.close()});
by('full').onclick=e=>{
 e.preventDefault();
 show('测量位置与读数 · 点图切换原尺寸','<img alt="两种峰形的原始对照图">');
 const img=$('#inside img');img.src=$('#full img').src;img.onclick=()=>{img.classList.toggle('big');popup.scrollTo(0,0)};
};
function openDetail(id){by(id).open=true;requestAnimationFrame(()=>jump(id))}
by('seeFigure').onclick=()=>openDetail('figure');
all('#toReview,.authorJump').forEach(el=>el.onclick=()=>{by('sample').open=true;requestAnimationFrame(()=>jump('review'))});
if(location.hash==='#review'||location.hash==='#sample')by('sample').open=true;
if(location.hash==='#figure')by('figure').open=true;
let first='',calc=null,risk=false,signed=false,source='内置原件',pending=0,packet=exercise.csv;
const positions=exercise.positions;
const ids=['receive','verify','risk','sign'];
const steps=()=>[!!first,!!calc,risk,signed];
function update(){
 const flags=steps(),total=flags.filter(Boolean).length;
 const help=['先在收件区记录初判。查看示范不会替你填表。','核对两个文件，逐项复算三次读数。','比较两条固定规则在什么情况下会错。','分别签署读数、左峰和自动补峰意见。','已经签署。请下载保存，或打印练习单。'];
 text('meter',total+' / 4');
 text('progressHint',help[flags.includes(false)?flags.indexOf(false):4]);
 all('.rail nav a').forEach((a,i)=>{a.classList.toggle('ok',flags[i]);a.setAttribute('aria-label',a.innerText+(flags[i]?' 已完成':' 未完成'))});
 text('statusline',[first?'初判已保留':'未保留初判',calc?'三项核对通过':'尚未通过复算',risk?'两种后果已核对':'待核对误判风险'].join('　·　'));
}
function restoreDraft(){
 const prior=signed;
 signed=false;by('done').hidden=true;by('paper').replaceChildren();text('signedText','');
 by('attest').checked=false;by('commit').disabled=false;
 msg('signMsg',prior?'内容已更改，原签署已失效。核对后请重新签署。':'',prior);
 update();
}
function focusSection(){
 let id='receive';
 ids.forEach(k=>{if(by(k).getBoundingClientRect().top<innerHeight*.33)id=k});
 all('.rail nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
}
addEventListener('scroll',focusSection,{passive:true});focusSection();
by('initial').onsubmit=e=>{
 e.preventDefault();
 if(first){jump('verify');return}
 if(!choice('first')){msg('firstState','请先选一项。此刻拿不准也可以选。',true);return}
 first=choice('first');
 all('[name=first]').forEach(x=>x.disabled=true);
 msg('firstState','已记录，最终意见可另选。');
 text('lock','前往复算 →');update();jump('verify');
};
const parseRows=(s)=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimEnd().split('\n').map(s=>s.split(','));
const base=exercise.csv.map(parseRows);
const parse=(s)=>s.split('/').map(BigInt);
function equal(a,b){return a[0]*b[1]===a[1]*b[0]}
function plus(x,y){return [x[0]*y[1]+x[1]*y[0],x[1]*y[1]]}
function check(files){
 if(!files||files.length!==2)throw Error('请一次选择 A、B 两份 CSV。');
 const raw=files.map(parseRows).sort((a,b)=>(a[1]?.[0]||'').localeCompare(b[1]?.[0]||''));
 const result=[];
 raw.forEach((rows,i)=>{
  const side='AB'[i];
  if(rows.length!==4||rows[0].join()!==base[i][0].join())throw Error('候选 '+side+' 的表头或行数不符。');
  if(rows[1]?.[0]!==side)throw Error('需要 A 和 B 各一份，请勿重复选取同一候选。');
  result.push(rows.slice(1).map((r,j)=>{
   const stop=s=>{throw Error(side+' · '+positions[j]+s)};
   const ref=base[i][j+1];
   if(r.length!==6||r.slice(0,3).some((v,n)=>v!==ref[n]))stop('的身份、峰形或行序不符。');
   if(r.slice(3).some((v,n)=>v!==ref[n+3]))stop('的分项或读数与公开版本不符。');
   const a=plus(parse(r[3]),parse(r[4]));
   if(!equal(a,parse(r[5]))||!equal(a,parse(exercise.exact[j])))stop('加和与公开读数不符。');
   return a;
  }));
 });
 return result[0].map((a,i)=>{
  const b=result[1][i];
  if(!equal(a,b))throw Error('两份读数不一致。');
  return String(a[0]*b[1]-b[0]*a[1]);
 });
}
function formulas(i){
 return positions.map((pos,j)=>{
  const rows=i===undefined?[0,1]:[i];
  return '<h3>'+pos+' · '+exercise.approx[j]+'</h3>'+rows.map(k=>{
   const row=base[k][j+1];
   return '<code>'+'AB'[k]+'　'+row[3]+(row[4].startsWith('-')?' − ':' + ')+row[4].replace(/^-/,'')+' = '+row[5]+'</code>';
  }).join('')
 }).join('');
}
all('[data-side]').forEach(el=>el.onclick=()=>{
 const i=Number(el.dataset.side);
 show('候选 '+'AB'[i]+' · '+base[i][1][1],'<p class="fine">公开原件　/　区域平均深度加上零点与残差合计</p>'+formulas(i)+'<div class="row"><button id="saveCsv" class="secondary">下载该 CSV</button></div>');
 by('saveCsv').onclick=()=>getFile('AB'[i]);
});
function invalidate(){
 calc=null;by('output').hidden=true;by('goRisk').hidden=true;by('terms').replaceChildren();by('sums').replaceChildren();
 msg('calcMsg','');restoreDraft();
}
by('pick').onclick=()=>by('csv').click();
by('csv').onchange=async e=>{
 const files=[...e.target.files]; e.target.value='';
 if(!files.length)return;
 const key=++pending;invalidate();packet=null;source='本地文件';by('builtin').hidden=false;
 by('run').disabled=true;text('inputLabel','正在核对文件…');
 try{
  if(files.length!==2||files.some(f=>f.size>12000||!/\.csv$/i.test(f.name)))throw Error('请同时选择本例的两份 CSV，每份不超过 12 KB。');
  const next=await Promise.all(files.map(f=>f.text()));
  if(key!==pending)return;
  check(next);packet=next;
  text('inputLabel','本地文件 · A 和 B');msg('calcMsg','已匹配两份公开记录，请点击复算。');
 }catch(err){
  if(key!==pending)return;
  text('inputLabel','本地文件 · 暂停签收');msg('calcMsg',err.message+' 请核对原件后重选。',true);
 }finally{if(key===pending)by('run').disabled=!packet}
};
function useBuiltIn(){
 pending++;invalidate();packet=exercise.csv;source='内置原件';
 by('run').disabled=false;text('inputLabel','内置原件 · A 和 B');by('builtin').hidden=true;
}
by('builtin').onclick=useBuiltIn;
by('run').onclick=()=>{
 if(!packet)return;
 try{
  calc=check(packet);
  by('sums').innerHTML=positions.map((pos,i)=>'<tr><td>'+pos+'</td><td>'+exercise.approx[i]+'</td><td>'+exercise.approx[i]+'</td><td>'+calc[i]+'</td></tr>').join('');
  by('terms').innerHTML=formulas();
  msg('calcMsg','六行分项均与公开读数吻合，三次精确差值均为 0。');
  by('output').hidden=false;by('goRisk').hidden=false;update();
 }catch(err){invalidate();msg('calcMsg',err.message,true)}
};
by('riskForm').onchange=()=>{risk=false;by('riskPass').hidden=true;msg('riskMsg','');restoreDraft()};
by('riskForm').onsubmit=e=>{
 e.preventDefault();
 const a=value('dual'),b=value('single');
 if(!a||!b){msg('riskMsg','请为两种处理各选一个后果。',true);return}
 risk=a==='add'&&b==='miss';
 by('riskPass').hidden=!risk;
 msg('riskMsg',risk?'两处风险都找到了。':a!=='add'?'先看只有右峰的 A。强制交付双峰，会在左侧增加什么？':'再看双峰的 B。只保留右峰会漏掉什么？',!risk);
 update();
};
function ready(){
 if(!first)return '请先在第 01 步记录初判。';
 if(!calc)return '第 02 步还没有有效的复算结果，请核对文件后复算。';
 if(!risk)return '请在第 03 步核对两条规则各自的错误。';
 if(!choice('fit')||!choice('peak')||!choice('auto'))return '请把读数、左峰和自动补峰三栏分别选完。';
 if(choice('fit')!=='两份均吻合')return '请查看三行差值，再判断哪一份与读数相符。';
 if(choice('peak')!=='待定')return '已有读数能排除另一种峰形吗？请重看第 03 步。';
 if(choice('auto')!=='暂缓')return '若 A 为真值，自动补峰会改坏它。请核对操作许可。';
 if(value('gate')!=='exclude')return '改判时请把测量误差考虑在内。只有新的证据排除 A 且支持 B，才支持补峰。';
 if(!value('action'))return '请给接手人留一句可执行的意见。';
 if(!value('signer')||!value('day'))return '请填写自己的姓名或代号，并选择签署日期。';
 if(!by('attest').checked)return '请确认个人练习意见与适用范围后再签署。';
 return '';
}
by('gate').addEventListener('change',()=>{
 by('gateRead').hidden=!value('gate');
 text('gateRead',by('gate').selectedOptions[0].textContent);
});
by('opinion').oninput=e=>{if(e.target.id!=='attest')restoreDraft();else if(signed)restoreDraft()};
by('opinion').addEventListener('change',e=>{if(signed)restoreDraft()});
function report(){
 const sel=id=>value(id)?by(id).selectedOptions[0].textContent:'未选';
 const decision=['fit','peak','auto'].map(k=>choice(k)||'未选');
 return {
  caption:signed?'已签署 · 限本次教学练习':'草稿 · 未签署',
  signer:signed?value('signer'):'未签署',day:signed?value('day'):'—',
  record:'合成样例 01　/　candidate-A.csv · 仅右峰　/　candidate-B.csv · 双峰',
  evidence:calc?source+'，六行分项核对一致，三次精确差值均为 0。':'复算未完成或已失效，不能签收。',
  first:first||'未记录',risk:'一律双峰 → '+sel('dual')+'。一律仅右峰 → '+sel('single')+'。'+(risk?'已复核。':'未通过复核。'),
  final:'读数吻合　'+decision[0]+'　 / 　左峰存在　'+decision[1]+'　 / 　自动补峰　'+decision[2],
  gate:sel('gate'),action:value('action')||'未填写'
 };
}
function protect(v){return v.split('\n').map(x=>'    '+x).join('\n')}
function md(){
 const r=report();
 let lines=['# 点云补全验收单 · '+r.caption,r.record,'数据版本 7217480　/　验收练习 v1.0','研究与示例设计　杨凯迪（Cody） · 工业 RSI 个人研究','## 收件与复算','初判　'+r.first,r.evidence];
 if(calc)lines.push('| 测量位置 | A 与 B 的精确读数 | 约值 | 精确差值 |','|---|---|---:|---:|',...positions.map((p,i)=>'| '+[p,exercise.exact[i],exercise.approx[i],calc[i]].join(' | ')+' |'));
 lines.push('## 复核与处理',r.risk,r.final,'支持补峰的条件　'+r.gate,'接手意见',protect(r.action),'## 签署',protect('签署人　'+r.signer+'　　日期　'+r.day),exercise.limit,exercise.source);
 return lines.join('\n\n').replace(/\|\n\n\|/g,'|\n|')+'\n';
}
function printSheet(){
 const r=report(),words=s=>'<p>'+escape(s).replace(/\n/g,'<br>')+'</p>';
 by('paper').innerHTML='<div class="cap"><strong>工业 RSI　/　个人研究</strong><span>'+r.caption+'</span></div><h1>点云补全验收单</h1>'+words('研究与示例设计　杨凯迪（Cody）　　公开数据 7217480　　练习 v1.0')+
 '<h2>01　收件和初判</h2>'+words(r.record)+words('初判　'+r.first)+'<h2>02　三次读数</h2>'+words(r.evidence)+
 (calc?'<table><tr><th>位置</th><th>两份记录的精确读数</th><th>约值</th><th>A − B</th></tr>'+positions.map((s,i)=>'<tr><td>'+s+'</td><td>'+exercise.exact[i]+'</td><td>'+exercise.approx[i]+'</td><td>'+calc[i]+'</td></tr>').join('')+'</table>':'')+
 '<h2>03　固定处理的后果</h2>'+words(r.risk)+'<h2>04　复核意见</h2>'+words(r.final)+words('支持补峰的条件　'+r.gate)+words('交接意见　'+r.action)+'<div class="signed">签署人　'+escape(r.signer)+'　　　日期　'+escape(r.day)+'</div>'+words(exercise.limit)+'<small>公开复算　https://iqfgc.com/about/cody/research/rsi-three-readings/</small>';
}
window.addEventListener('beforeprint',printSheet);
by('opinion').onsubmit=e=>{
 e.preventDefault();
 const error=ready();
 if(error){msg('signMsg',error+' 若有异议，可先下载未签署草稿。',true);by('signMsg').focus();return}
 signed=true;
 const r=report();
 by('signedText').innerHTML='<h3>已签署 · 教学验收意见</h3><p>'+r.final+'</p><p>交接意见　'+escape(r.action).replace(/\n/g,'<br>')+'</p><p>签署人　'+escape(r.signer)+'　 '+escape(r.day)+'</p>';
 by('done').hidden=false;by('commit').disabled=true;msg('signMsg','已在本机生成，未发送给任何人。');
 by('signMsg').focus();update();
};
by('draft').onclick=()=>{const was=signed;signed=false;const draft=md();signed=was;save('点云补全验收单-未签署草稿.md','\uFEFF'+draft)};
by('getSigned').onclick=()=>{if(signed&&!ready())save('点云补全验收单-'+value('day')+'.md','\uFEFF'+md())};
by('print').onclick=()=>{if(signed&&!ready()){printSheet();window.print()}};
by('reset').onclick=()=>{
 if(!window.confirm('清空本页初判和验收意见，重新练习？已下载的文件会保留。'))return;
 all('form').forEach(f=>f.reset());first='';risk=false;all('[name=first]').forEach(x=>x.disabled=false);
 useBuiltIn();msg('firstState','初判与最终意见分开保存');text('lock','记录初判，去复算 →');
 msg('riskMsg','');msg('signMsg','');by('riskPass').hidden=true;by('gateRead').hidden=true;
 all('details').forEach(d=>d.open=false);by('day').value=localDay();update();jump('receive');
};
by('day').value=localDay();update();
