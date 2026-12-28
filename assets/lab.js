(function () {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const all=selector=>[...document.querySelectorAll(selector)];
  const icon=id=>`<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const root='https://iqfgc.com/about/cody/';
  const paper='https://doi.org/10.5281/zenodo.25471936';
  const {industrial,geo,pairs}=window.EVIDENCE;
  const trio = [['2-D-U1','P07'],['2-D-U1','P08'],['1-D-U3','P02']].map(
    ([id,brand])=>pairs.find(r=>r.answer===id && r.brand===brand));
  const roles={example:'仅作举例',other:'其他候选',priority:'优先推荐'};
  const links={inline:'正文引用',panel:'仅面板',unlinked:'无对应链接'};
  const roleKeys=['priority','other','example'];
  const linkKeys=Object.keys(links);
  const dataInline=pairs.filter(r=>r.link==='inline');
  const dataPriority=pairs.filter(r=>r.role==='priority');
  const overlap=dataInline.filter(r=>r.role==='priority').length;
  const pitch='杨凯迪（Cody） · 深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人、千帆 GEO 产品负责人';
  const tasks=[
    {
      name:'工业 RSI',tag:'工业点云　/　杨凯迪个人研究',credit:'个人研究 · 杨凯迪（Cody）',type:'合成模型',
      src:root+'research/industrial-rsi/',srcLabel:'工业 RSI 研究手记',
      question:'只看三次读数，该补回左峰吗？',
      intro:'一张深度图只显示右峰。先记下你的判断，再核对两张曲面，下载本题记录。',
      choices:['补回左峰，判断有两个峰','不补，判断只有右峰','证据不足，暂不判断峰数'],correct:2,
      title:'两种峰形，三次读数完全相同',
      evidence:'仅右峰和双峰的三组分项分别相加，得到的三个精确读数逐项相等，差值均为零。',
      why:'补回左峰，可能给 A 凭空添一座峰。断定只有右峰，又会漏掉 B 的左峰。只看这三个数，任何确定的回答都会在其中一个情形下出错。',
      limit:'这对合成曲面说明存在歧义。不能由此推算现场误差，也不能说所有三次测量都没用。',
      lookup:'公开单对反例 · A 仅右峰 / B 双峰',verify:'查看分项复算',next:'继续 GEO-RSI'
    },
    {
      name:'GEO-RSI',tag:'AI 搜索归因　/　千帆 GEO 团队研究',credit:'千帆 GEO 团队研究 · 杨凯迪（Cody）负责产品决策与解读',type:'合成对照',
      src:root+'research/geo-rsi/',srcLabel:'GEO-RSI 研究手记',
      question:'换一组页面，只加这句话就能通过吗？',
      intro:'三页同时改过，回答引用了新增的身份核实说明。两种情形的前四组引文核验结果相同。',
      choices:['两种情形一定都会通过','两种情形一定都不会通过','凭前四组结果无法确定'],correct:2,
      title:'历史相同，新组合却出现分歧',
      evidence:'A 和 B 前四组均为未通过、通过、通过、未通过。新组合只加同一句话，A 从未通过变为通过，B 仍未通过。',
      why:'历史记录无法排除 A 或 B。看见回答引用了新句子，只能确认它被采用，不能据此把改善单独归功于它。',
      limit:'实验只核对引文是否合格。合成对照无法预测平台排名，也没有证明这句话永远无效。',
      lookup:'团队离线合成对照 · 四组旧结果及一组新组合',verify:'对照两种情形',next:'继续推荐判读'
    },
    {
      name:'推荐判读',tag:'判读练习　/　千帆共创公开数据',credit:'数据 · 深圳市千帆共创科技有限公司　｜　判读练习 · 杨凯迪（Cody）',type:'公开脱敏数据',
      src:paper,srcLabel:'机构报告与配对表',
      question:'三条都有正文链接，谁被优先推荐了？',
      intro:'看配对表里的角色备注。请只判断展示的三条记录，同一品牌在不同回答中的角色可能不同。',
      choices:trio.map(r=>`${r.brand}　${r.answer}`),correct:trio.findIndex(r=>r.role==='priority'),
      title:'只有 P08 被列为优先试跑候选',
      evidence:`三条记录中 P07 仅作举例，P08 优先推荐，P02 是其他候选。全表 ${dataInline.length} 条正文引用中有 ${overlap} 条优先推荐。`,
      why:`同一份回答 2-D-U1 给 P07 和 P08 都附了链接，前者提醒核实，后者建议优先试跑。另一份回答 1-D-U3 里，P02 只是备选。`,
      limit:'21 条配对来自 7 份回答，不代表 21 个独立用户或平台整体推荐概率。原始回答没有随表公开。',
      lookup:'brand_pairs.csv · 2-D-U1/P07、2-D-U1/P08、1-D-U3/P02',verify:'核对全部 21 条记录',next:'整理判断记录'
    }
  ];
  let index=0,shape='b',probe=0,view='after',filter='inline';
  const state=tasks.map(()=>({pick:null,reason:'',done:false,note:'',next:'',review:''}));
  const resetReview=()=>({initial:null,verdict:'',condition:'',comment:'',reader:'',mode:'read',seen:new Set()});
  const singles=tasks.map(resetReview);
  const probeLabels=['左探针','右探针','参考位置'];
  const fmt=s=>{const [n,d]=s.split('/').map(Number);return (n/d).toFixed(6)};
  const ext=(path,txt)=>`<a href="${path}" target="_blank" rel="noopener noreferrer">${txt} ${icon('out')}</a>`;
  const seg=(key,options,current)=>`<div class="segment">${Object.entries(options).map(([k,t])=>`<button data-${key}="${k}" aria-pressed="${current===k}">${t}</button>`).join('')}</div>`;
  function setFigure(){
    const done=state[index].done;
    delete $('#figure').dataset.mode;
    if(index===0){
      const shapes={a:'A　仅右峰',b:'B　双峰'};
      $('#figure').innerHTML=`<div class="fig-top"><strong id="figure-title">候选曲面</strong>${seg("shape",done?shapes:{read:'只看读数',...shapes},done?shape:singles[0].mode)}</div>
        <div class="plot"><canvas width="1300" height="690" role="img"></canvas></div>
        <div class="caption"><i></i>探针位置<span>合成曲面示意，读数不代表峰高</span></div>
        <div class="readings">${probeLabels.map((label,i)=>`<button data-probe="${i}" aria-pressed="${probe===i}"><span><b>0${i+1}</b>${label}</span><strong>${fmt(industrial[shape][i])}</strong></button>`).join('')}</div>`;
      if(!done)$('#figure').insertAdjacentHTML('beforeend','<div id="raw-reading" aria-live="polite"></div>');
      refreshSurface();
    }else if(index===1){
      $('#figure').innerHTML=`<div class="fig-top"><strong>引文核验结果</strong><small>离线合成对照</small></div>
      <div class="matrix"><div class="row head"><span>对照组</span><b>情形 A</b><b>情形 B</b></div>
      ${geo.a.map((v,i)=>`<div class="row"><span>对照 0${i+1}</span>${verdict(v)}${verdict(geo.b[i])}</div>`).join('')}
      <div id="future" class="row"><span>新组合</span><span>待揭晓</span><span>待揭晓</span></div></div>
      <div id="tip">${done?seg("view",{before:'加句前',after:'加句后'},view):'先判断，再揭开新组合的核验结果。'}</div>`;
      if(done) updateFuture();
    }else{
      $('#figure').innerHTML=`<div class="fig-top"><strong>品牌与回答配对表</strong><small>抽取 3 / 21 条</small></div>
        <div class="excerpt">${trio.map(r=>`<div><div class="pair-code"><b>${r.brand}</b><small>${r.answer}</small></div><div><strong>${r.role_note}</strong><small>${links[r.link]} · ${r.source_1}</small></div>${done?`<em class="${r.role}">${roles[r.role]}</em>`:''}</div>`).join('')}</div>
        <p class="small">P 为匿名品牌，S 为来源编号。展示的是机构配对表中的备注，未引用平台回答原文。</p>`;
    }
  }
  function syncButtons(key,val){
    all(`[data-${key}]`).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(val))));
  }
  function refreshSurface(animate=false){
    const canvas=$('canvas');
    const mode=state[0].done?shape:singles[0].mode;
    const blind=mode==='read';
    $('#figure').dataset.mode=mode;
    $('#figure-title').textContent=blind?'三次测量':'候选曲面';
    $('.plot').hidden=blind;
    $('.caption').hidden=blind;
    if($('#raw-reading')){
      $('#raw-reading').hidden=!blind;
      $('#raw-reading').innerHTML=`<span>${probeLabels[probe]} · 精确读数</span><code>${industrial.a[probe]}</code>`;
    }
    if(!blind && !state[0].done)singles[0].seen.add(shape);
    canvas.setAttribute('aria-label',`${shape==='b'?'B 双峰':'A 仅右峰'}示意，第 ${probe+1} 个测点读数 ${fmt(industrial[shape][probe])}`);
    syncButtons('shape',mode);syncButtons('probe',probe);
    all('.readings strong').forEach((el,i)=>el.textContent=fmt(industrial[shape][i]));
    if(!blind)window.drawSurface(canvas,shape==='b',probe,animate);
  }
  function verdict(ok){
    return `<span class="verdict ${ok?'yes':''}">${icon(ok?'check':'close')}${ok?'通过':'未通过'}</span>`;
  }
  function updateFuture(){
    const step=view==='after'?1:0;
    syncButtons('view',view);
    $('#future').innerHTML=`<span>新组合 · ${step?'加句后':'加句前'}</span>${verdict(geo.nextA[step])}${verdict(geo.nextB[step])}`;
  }

  function setDecision(){
    const t=tasks[index],s=state[index],el=$('#decision');
    if(!s.done){
      el.innerHTML=`<div class="tag">${t.tag}</div><h2 id="question">${t.question.replace('，','，<br>')}</h2>
        <p class="lead">${t.intro}</p>
        <div class="choices" role="radiogroup" aria-labelledby="question">${t.choices.map((label,i)=>`<label><input type="radio" name="choice" value="${i}" ${s.pick===i?'checked':''}><span>${label}</span></label>`).join('')}</div>
        <details id="reason" ${s.reason?'open':''}><summary>${icon('pen')}写下判断依据（选填）</summary>
          <textarea aria-label="判断依据" rows="2" maxlength="800" placeholder="什么证据让你这样判断？" data-field="reason"></textarea></details>
        <div id="warning" role="alert"></div>
        <button class="primary" id="reveal">${index===2?'记下判断，核对角色':'记下判断，揭晓反例'} ${icon('arrow')}</button>`;
      $('#reason textarea').value=s.reason;
      el.querySelectorAll('input').forEach(r=>r.onchange=()=>{s.pick=Number(r.value);$('#warning').textContent=''});
      $('#reveal').onclick=()=>{
        if(s.pick===null){$('#warning').textContent='请先选一项，保留你的第一次判断。';$('input[name=choice]').focus();return}
        singles[index].initial=Object.freeze({
          pick:t.choices[s.pick],reason:s.reason,at:new Date().toISOString(),
          viewed:index===0?Array.from(singles[0].seen,v=>v==='a'?'A 仅右峰':'B 双峰').join('、')||'未切换到候选曲面':''
        });
        s.done=true; setPage();
        $('#result').focus({preventScroll:true});
        const target=innerWidth<801?$('#decision'):$('#bench');
        target.scrollIntoView({block:'nearest'});
      };
    }else{
      el.innerHTML=`<div class="tag">${s.pick===t.correct?'判断与证据一致':'重新看看证据'}　/　0${index+1}</div>
        <h2 id="result" tabindex="-1">${t.title}</h2>
        <p class="picked">你的判断　${t.choices[s.pick]}</p>
        <p>${t.why}</p><p class="limit">${t.limit}</p>
        <button class="primary" id="toSingle">${icon('pen')}填写并下载单题复核记录</button>
        <button class="text-link" id="toProof">${t.verify} ↓</button>
        <div class="actions"><button class="outlined" id="redo">${icon('again')}重做</button>
        <button class="primary" id="next">${t.next} ${icon('arrow')}</button></div>`;
      $('#next').onclick=()=>index===2?records():go(index+1);
      $('#redo').onclick=()=>{
        const record=singles[index];
        const used=!!(s.reason||s.review||s.note||s.next||record.verdict||record.reader||
          record.comment||record.condition||(index===0&&record.initial));
        if(used&&!confirm('重做会清空本题的选择和笔记。确定重做吗？'))return;
        singles[index]=resetReview();
        if(index===0){shape='b';probe=0}
        if(index===1)view='after';
        if(index===2)filter='inline';
        Object.assign(s,{pick:null,reason:'',done:false,note:'',next:'',review:''});setPage();
        $('#bench').scrollIntoView({block:'nearest'});
      };
      $('#toSingle').onclick=focusSingle;
      $('#toProof').onclick=()=>$('#proof').scrollIntoView({block:'start'});
    }
  }
  function fixDownloads(container){
    if(portable)return;
    container.querySelectorAll('a[data-file]').forEach(a=>{
      a.href=new URL(a.getAttribute('href'),base).href;
    });
  }
  function setPage(){
    $('#progress').textContent=`${state.filter(s=>s.done).length} / 3`;
    $('#credit').textContent=tasks[index].credit;
    $('#sourceLink').href=tasks[index].src;
    $('#sourceLink').innerHTML=tasks[index].srcLabel+' '+icon('out');
    $('#bench').dataset.current=index;
    setFigure();setDecision();
    $('#proof').hidden=!state[index].done;
    $('#proof').replaceChildren();
    if(state[index].done) [showSums,showContrast,showPairs][index]();
    if(index!==0 && state[index].done)setupSingle();
    fixDownloads($('#proof'));
  }
  // Served folders have real links. Runtime state stays in memory, including across Back.
  const pages=window.LAB_EDITIONS;
  const entry=document.body.dataset.edition;
  const base=new URL(entry==='home'?'./':'../',location.href);
  const portable=document.body.hasAttribute('data-portable');
  const fileMode=location.protocol==='file:' || portable;
  const isLocal=fileMode || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  // The static overview also works as the home view when entering from a deep link.
  const homePage=window.LAB_HOME;
  let overview=$('#judgments');
  function homeSection(home){
    if(!home){overview?.remove();return}
    if(!overview){
      $('.intro').insertAdjacentHTML('afterend',homePage.html);
      overview=$('#judgments');
    }
    if(!overview.isConnected)$('.intro').after(overview);
    if(overview.dataset.ready)return;
    overview.dataset.ready='true';
    const toggle=$('#samples-toggle'),samples=all('#judgments .specimen');
    const expanded=()=>samples.every(el=>el.open);
    function reflect(){
      toggle.setAttribute('aria-expanded',String(expanded()));
      toggle.textContent=expanded()?'收起全部示例':'展开全部示例';
    }
    toggle.hidden=false;
    toggle.onclick=()=>{
      const open=!expanded();
      samples.forEach(el=>{el.open=open});
      reflect();
    };
    samples.forEach(el=>el.addEventListener('toggle',reflect));
    overview.querySelectorAll('[data-lab]').forEach(link=>{
      const i=Number(link.dataset.lab);
      const note=link.hasAttribute('data-read-note');
      link.href=portable?'#'+pages[i].slug+(note?'/review':''):pageHref(i)+(note?'#review':'');
    });
    fixDownloads(overview);
  }
  const pageHref=i=>new URL(pages[i].slug+'/'+(fileMode?'index.html':''),base).href;
  const routeSlug=()=>{
    if(fileMode)return location.hash.slice(1).split('/')[0]||entry;
    const hit=pages.find(p=>location.pathname.replace(/index\.html$/,'').endsWith('/'+p.slug+'/'));
    return hit?hit.slug:'home';
  };
  let activeEdition=entry;
  function setStudy(study) {
    const canon=$('#study-canonical'), schema=$('#study-schema'), line=$('.study-line');
    const link=canon||document.createElement('link');
    link.id='study-canonical';link.rel='canonical';link.href=study.canonical;
    if(!canon)document.head.append(link);
    const script=schema||document.createElement('script');
    script.type='application/ld+json';script.id='study-schema';
    script.textContent=JSON.stringify(study.graph);
    if(!schema)document.head.append(script);
    if(!study.eyebrow){line?.remove();return}
    const label=line||document.createElement('div');
    label.className='study-line';label.textContent=study.eyebrow;
    if(!line)$('.intro-copy').prepend(label);
  }
  function showEdition(slug) {
    const n=pages[index],home=slug==='home';
    activeEdition=slug;
    document.body.dataset.edition=slug;
    const heading=home?'AI 真的变好了吗？':n.heading;
    document.title=home?homePage.title:n.title;
    $('meta[name="description"]').content=home?homePage.summary:n.summary;
    const punctuation=document.createElement('span');
    punctuation.textContent='？';
    const study=home?null:n.study;
    setStudy(home?homePage:study);
    homeSection(home);
    if(study){
      const at=heading.indexOf('，')+1;
      const first=document.createElement('span');
      first.className='study-first';first.textContent=heading.slice(0,at);
      $('h1').replaceChildren(first,heading.slice(at,-1),punctuation);
    }else $('h1').replaceChildren(heading.slice(0,-1),punctuation);
    $('.subline p').textContent=home?'两个可以亲手验证的研究反例':n.subtitle;
    $('.brand').href=fileMode?(portable?'#home':new URL('index.html',base).href):base.href;
    all('a[data-task]').forEach((link,i)=>{
      link.href=portable?'#'+pages[i].slug:pageHref(i);
      if(i===index)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    const next=(index+1)%pages.length;
    const nextLink=$('[data-next-study]');
    nextLink.href=portable?'#'+pages[next].slug:pageHref(next);
    nextLink.innerHTML='下一项 · '+tasks[next].name+' '+icon('arrow');
    $('#review').innerHTML=n.article;
    if(study){
      const lead=document.createElement('p');
      lead.className='study-result';lead.textContent=study.lead;
      $('#review .note-body').prepend(lead);
    }
    if(!portable){
      $('#template').href=new URL('records/template.md',base).href;
      $('.save-note').href=new URL('records/'+n.slug+'.md',base).href;
    }
    const fileAnchor=fileMode?'#'+slug+'/':'#';
    $('.jump').href=fileAnchor+'review';
    $('.back-bench').href=fileAnchor+'top';
  }
  function readRoute() {
    const slug=routeSlug();
    const i=pages.findIndex(n=>n.slug===slug);
    const current=i>=0?slug:slug==='home'?'home':entry;
    if(activeEdition!==current){
      index=Math.max(0,pages.findIndex(n=>n.slug===current));
      view='after';showEdition(current);setPage();
    }
    if(fileMode && /\/(review|top)$/.test(location.hash)) {
      document.getElementById(location.hash.split('/')[1]).scrollIntoView();
    }
  }
  function go(next,readNote=false){
    const slug=next===-1?'home':pages[next].slug;
    const target=fileMode?'#'+slug+(readNote?'/review':''):next===-1?base.href:pageHref(next)+(readNote?'#review':'');
    if(new URL(target,location.href).href!==location.href)history.pushState(null,'',target);
    index=Math.max(0,next);view='after';
    showEdition(slug);setPage();
    if(readNote){
      $('#review').focus({preventScroll:true});
      $('#review').scrollIntoView({block:'start'});
      return;
    }
    if(next===-1 || $('.stages').getBoundingClientRect().top<0)window.scrollTo(0,0);
    $('h1').tabIndex=-1;$('h1').focus({preventScroll:true});
  }
  function citation(i){
    const item=pages[i];
    const source=isLocal?tasks[i].src:pageHref(i)+'#review';
    return '杨凯迪（Cody）．'+item.noteTitle+'［'+item.version+'］．'+item.credit+'。'
      +(i===1?'杨凯迪负责产品决策与研究解读。':i===2?'数据来源为深圳市千帆共创科技有限公司。':'')
      +(isLocal?'公开出处　':'批注　')+source+(i===2 && source!==paper?'　机构数据　'+paper:'');
  }
  async function copyNote(){
    const text=citation(index),status=$('.copy-status'),panel=$('.citation-fallback');
    panel.hidden=true;
    try{
      await navigator.clipboard.writeText(text);status.textContent='已复制引用，含研究归属与出处。';
    }catch{
      panel.hidden=false;
      const field=panel.querySelector('textarea');field.value=text;field.select();
      status.textContent='请复制下方选中的引用。';
    }
  }
  addEventListener('popstate',readRoute);
  addEventListener('hashchange',readRoute);
  // Keep the equality test exact even when the published integers exceed 2^53.
  const fraction=s=>s.split('/').map(BigInt);
  const sum=([a,b],[c,d])=>[a*d+b*c,b*d];
  const equal=([a,b],[c,d])=>b>0n&&d>0n&&a*d===c*b;
  function calc(side,i){
    const {mean,delta}=industrial.terms[side][i];
    return sum(fraction(mean),fraction(delta));
  }
  function showSums(){
    const ok=industrial.a.map((x,i)=>
      equal(calc('a',i),fraction(x)) &&
      equal(calc('b',i),fraction(industrial.b[i])) && equal(calc('a',i),calc('b',i)));
    $('#proof').innerHTML=`<div class="tag">公开分项复算</div><h2>会不会只是四舍五入后相同？</h2>
      <p>将两张曲面的区域平均值分别加上已公开的偏差合计。表内保留六位小数，差值用精确分数计算。点击测点查看算式。</p>
      <table><thead><tr><th>测点</th><th>A 仅右峰</th><th>B 双峰</th><th>精确差值</th></tr></thead>
      <tbody>${ok.map((pass,i)=>`<tr><th><button class="text-link" data-point="${i}">0${i+1}</button></th><td>${fmt(industrial.a[i])}</td><td>${fmt(industrial.b[i])}</td><td>${pass?'0':'核对失败'}</td></tr>`).join('')}</tbody></table>
      <div id="formula"></div>
      <h3>另一次复核，为什么只改判 1 个？</h3>
      <p>在另 ${industrial.total} 个合成样例中，我逐一复核了 ${industrial.reviewed} 个待定样例。只有 ${industrial.resolved} 个能排除双峰，另外 ${industrial.ambiguous} 个仍有两种解释。这里引用研究汇总，未复算这批样例，也不把它们当作现场统计。</p>
      ${ext(root+'research/rsi-three-readings/','核对公开单对反例')}`;
    setFormula();
    setupSingle(ok);
  }
  function setFormula(){
    syncButtons('point',probe);
    $('#formula').innerHTML=`<strong>测点 0${probe+1}　区域平均值 + 偏差合计 = 读数</strong>`+
      ['a','b'].map(side=>{
        const {mean,delta}=industrial.terms[side][probe];
        return `<code>${side.toUpperCase()}　${mean} ${delta.startsWith('-')?'− '+delta.slice(1):'+ '+delta} = ${industrial[side][probe]}</code>`;
      }).join('');
  }
  function showContrast(){
    $('#proof').innerHTML=`<div class="tag">团队离线合成对照</div><h2>把两种解释都保留下来</h2>
    <p>如果只看前四组对照，A 和 B 没有区别。现在把“加同一句话”分别放进两个新组合，检查结果。</p>
    <table><thead><tr><th>引文核验</th><th>旧对照 1–4</th><th>加句前</th><th>加句后</th></tr></thead>
    <tbody>${['a','b'].map(k=>`<tr><th>情形 ${k.toUpperCase()}</th><td>${geo[k].map(v=>v?'✓':'×').join('　')}</td>${geo['next'+k.toUpperCase()].map(v=>`<td>${v?'通过':'未通过'}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p>✓ 为通过，× 为未通过。同一条预测若对两种情形都说“一定能通过”，在 B 上就会出错。说“一定不能通过”，又会错过 A。</p>
    <h3>我为何保留原稿</h3><p>来宾先扫码登记，又经朋友介绍，怎样避免重复登记？改稿后，两份回答都引用了新增的身份核实说明。可那次一起改了三页，无法单独核实这句话的作用。作为千帆 GEO 产品负责人，我保留了原稿，只将这句话列为待验证的改动。上面的 A、B 是团队为解释这个判断构造的合成情形。</p>
    ${ext(tasks[1].src+'#findings','查看团队反例与产品判断')}`;
  }
  function showPairs(){
    $('#proof').innerHTML=`<div class="tag">公开配对表 · 7 份回答 / 10 个匿名品牌</div>
      <h2>把分母换过来，结论有什么不同？</h2>
      <p>机构报告有 36 份回答。这里只使用其中 7 份回答的 21 条“回答 × 品牌”记录。每个格子都从配对表逐条计数。</p>
      <table><thead><tr><th>品牌角色</th>${linkKeys.map(k=>`<th>${links[k]}</th>`).join('')}</tr></thead>
      <tbody>${roleKeys.map(role=>`<tr><th>${roles[role]}</th>${linkKeys.map(key=>`<td>${pairs.filter(r=>r.role===role&&r.link===key).length}</td>`).join('')}</tr>`).join('')}</tbody></table>
      ${seg('filter',{inline:'看正文引用',priority:'看优先推荐',all:'全部记录'},filter)}
      <p id="summary" aria-live="polite"></p><div id="table-list"></div><div class="actions"><a class="text-link" href="data/brand_pairs.csv" download="brand_pairs.csv" data-file="csv">${icon('download')}下载公开配对表</a>${ext(paper,'查看机构报告')}</div>`;
    filterRows();
  }
  function filterRows(){
    syncButtons('filter',filter);
    const subset={inline:dataInline,priority:dataPriority,all:pairs}[filter];
    $('#summary').textContent={inline:`有正文引用的 ${subset.length} 条中，${overlap} 条优先推荐。`,priority:`优先推荐的 ${subset.length} 条中，${overlap} 条有正文引用。`,all:`共 ${pairs.length} 条。同一品牌在不同回答中可承担不同角色。`}[filter];
    $('#table-list').innerHTML=`<table><thead><tr><th>回答 / 品牌</th><th>角色备注</th><th>角色</th><th>对应来源</th></tr></thead>
      <tbody>${subset.map(r=>`<tr><td>${r.answer} / ${r.brand}</td><td>${r.role_note}</td><td>${roles[r.role]}</td><td>${links[r.link]} ${[r.source_1,r.source_2].filter(Boolean).join('、')}</td></tr>`).join('')}</tbody></table>`;
  }

  // The fixed reference identifies the public inputs, independently of the UI version.
  const inputRevision='a5b202d853bbc89fe376d53688e85bb8c88d7ff2';
  const reviewVersion='1.0';
  // The original answers, post-review decisions and reader text belong to separate cases.
  const decisions=[
    {
      file:'工业RSI-左峰', title:'什么证据会让你改判？',
      label:'复核后，你会怎么处理左峰？',choices:tasks[0].choices,
      prompt:'如果补测得到什么结果，你会排除哪一种峰形？',
      example:'例如，若补测时考虑误差后仍能排除仅右峰，且读数符合双峰，我才会支持补回左峰。若两种解释都成立，我会继续保留待定。',
      feedback:[
        '你选择补回左峰。现有读数仍符合仅右峰，请说明如何排除它。',
        '你判断只有右峰。现有读数也符合双峰，请说明如何排除双峰。',
        '保留待定时，也可以写下哪一种新观测会让你作出确定判断。'
      ]
    },
    {
      file:'GEO-RSI-改稿', title:'你会把这句话写进改稿规范吗？',
      label:'看完对照，你会怎样处理这句话？',
      choices:['写进通用规范，跨页采用','仅在这组页面采用','保留原稿，单独验证新句子','暂不决定，仍缺证据'],
      prompt:'固定其他改动后，什么结果会改变你的采用范围？',
      example:'如果只改这句话，反复对照后加句版都能稳定通过、原版不能，我会先在这组页面采用。要推广，还要看另一组独立页面的结果。',
      feedback:[
        '两种情形在新组合上结果不同。哪组独立对照能支持你把它推广到别的页面？',
        '请说明拿掉这句话后，什么结果会让你撤回这次采用决定。',
        '请说明单独比较有无这句话时，怎样的结果会让你采用新稿。',
        '请写出还缺的对照，以及看到什么结果你就能作决定。'
      ]
    },
    {
      file:'推荐判读-品牌角色', title:'哪条证据会改变你的推荐判读？',
      label:'只看这三条记录，你把谁列为优先推荐？',
      choices:[...tasks[2].choices,'保留疑问，暂不判定'],
      prompt:'同一份回答中出现什么证据，你才会改判这个品牌的角色？',
      example:'要把 2-D-U1 中的 P07 从举例改为优先推荐，我需要看到同一回答明确建议优先试用它，或看到可追溯的标注更正。',
      feedback:[
        '2-D-U1 中，P07 被用来提醒核实。若你有不同判断，请指明同一回答中的依据。',
        '2-D-U1 把 P08 列作优先试跑候选。什么更正会让你撤回这一判断？',
        '1-D-U3 把 P02 列作备选。还需要什么证据才能将它改为优先推荐？',
        '请说明需要补看哪份回答的哪条信息。别处新增的链接不能替代这条证据。'
      ]
    }
  ];
  const geoWord=ok=>ok?'通过':'未通过';
  const previous=key=>geo[key].map(geoWord).join('、');
  const distinctAnswers=new Set(pairs.map(row=>row.answer)).size;
  const allCounts=`${distinctAnswers} 份回答的 ${pairs.length} 条记录中，${dataInline.length} 条有正文引用，${dataPriority.length} 条获优先推荐，两者重合 ${overlap} 条。只数正文链接会多算 ${dataInline.length-overlap} 条、漏掉 ${dataPriority.length-overlap} 条。`;
  function singleEvidence(i,checks,stamp){
    if(i===0){
      const valid=checks.length===3 && checks.every(Boolean);
      return {valid,html:`
          <small>揭晓前　${stamp.viewed}</small>
          <h3>复核证据</h3>
          <dl>${probeLabels.map((label,k)=>`<div><dt>${label}</dt><dd>${fmt(industrial.a[k])}</dd><dd>${checks[k]?'差值 0':'核对失败'}</dd></div>`).join('')}</dl>
          <p>${valid?'A 只有右峰，B 有两个峰。两张曲面的三次读数用精确分数核对后仍然相等。':'数据校验未通过，暂时不能导出。本题请保留待定。'}</p>
          <button type="button" class="text-link" id="back-sums">查看三组分项复算 ↑</button>`};
    }
    if(i===1){
      const valid=geo.a.length===4 && previous('a')==='未通过、通过、通过、未通过' && previous('a')===previous('b') &&
        [geo.nextA,geo.nextB].every(v=>v.length===2 && v[0]===false) &&
        geo.nextA[1]===true && geo.nextB[1]===false;
      return {valid,html:`
        <h3>复核证据 · 千帆 GEO 团队离线对照</h3>
        <p>前四组结果相同，依次为${previous('a')}。</p>
        <table class="single-table"><thead><tr><th>新组合</th><th>加句前</th><th>加句后</th></tr></thead>
        <tbody>${['A','B'].map(key=>`<tr><th scope="row">情形 ${key}</th>${geo['next'+key].map(val=>`<td class="${val?'yes':'no'}">${geoWord(val)}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <h3>杨凯迪（Cody）的产品判断</h3>
        <p>三页同时改过，缺少单句对照。作为千帆 GEO 产品负责人，我保留原稿，把这句话单独列为待验证项。</p>
        <small>这里核对的是引文。没有测量线上推荐和排名。</small>`};
    }
    const valid=trio.every((r,k)=>r.link==='inline' && r.role===['example','priority','other'][k])
      && pairs.length===21 && distinctAnswers===7 && dataInline.length===11 && dataPriority.length===10 && overlap===6;
    return {valid,html:`
      <h3>复核证据 · 千帆共创公开配对表</h3>
      <table class="single-table"><thead><tr><th>品牌 / 回答</th><th>引用</th><th>角色备注</th></tr></thead>
      <tbody>${trio.map(r=>`<tr><th scope="row">${r.brand}<small>${r.answer}</small></th><td>${r.source_1}</td><td>${r.role_note}</td></tr>`).join('')}</tbody></table>
      <p>${allCounts}</p>
      <small>千帆 GEO 产品负责人杨凯迪（Cody）设计练习并解读机构标注。原始回答未随表公开。</small>`};
  }


  function focusSingle(){
    const panel=$('#single-review');
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  }
  function setupSingle(checks){
    const i=index,single=singles[i],spec=decisions[i],stamp=single.initial;
    const {valid,html}=singleEvidence(i,checks,stamp);
    const form=document.createElement('form');
    form.id='single-review';form.tabIndex=-1;
    form.setAttribute('aria-labelledby','single-title');
    form.noValidate=true;
    form.innerHTML=`
      <div class="tag">${tasks[i].name}　/　单题复核　v${reviewVersion}</div>
      <h2 id="single-title">${spec.title}</h2>
      <div class="case-columns">
        <div class="case-evidence">
          <h3 data-case-first>${i===1?'你的原始判断 · 新组合能否通过':i===2?'你的原始判断 · 优先推荐对象':'你的原始判断'}</h3><strong>${stamp.pick}</strong>
          <p class="case-reason"></p>
          ${html}
          ${!valid && i!==0?'<p role="alert">证据核对失败，本题暂时不能导出。</p>':''}
        </div>
        <div class="case-fields">
          <label for="single-verdict">${spec.label}</label>
          <select id="single-verdict" required data-single="verdict">
            <option value="">请选择复核后的判断</option>
            ${spec.choices.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}
          </select>
          <div id="single-feedback" aria-live="polite"></div>
          <label for="single-condition">什么新证据会让你改变判断？</label>
          <textarea rows="3" maxlength="1000" id="single-condition" data-single="condition" required
           placeholder="${spec.prompt}"></textarea>
          <details class="condition-help">
            <summary>看看怎样写出可核对的条件</summary>
            <p>${spec.example}</p>
          </details>
          <label for="single-comment">哪条证据影响了你？<small>选填</small></label>
          <textarea rows="2" maxlength="1200" data-single="comment" id="single-comment" placeholder="可以写下你的不同意见或复算发现。"></textarea>
          <label for="single-reader">记录人或代号<small>选填</small></label>
          <input type="text" id="single-reader" data-single="reader" maxlength="48" autocomplete="off" placeholder="留空则署为匿名读者">
          <div id="single-error" role="alert"></div>
          <button type="submit" id="single-export" class="primary" ${valid?'':'disabled'}>${icon('download')}只下载本题复核记录</button>
          <small>Markdown 文件含版本、署名和复算出处。仅在本机生成，刷新后清空。请勿填写敏感信息。</small>
          <div id="single-status" role="status"></div>
        </div>
      </div>`;
    if(i===0)$('#formula').after(form);
    else $('#proof').append(form);
    form.querySelector('.case-reason').textContent=stamp.reason.trim()?stamp.reason:'未填写初判理由';
    const message=$('#single-error'),status=$('#single-status');
    function feedback(){
      $('#single-feedback').textContent=spec.feedback[single.verdict]||'';
    }
    for(const el of form.querySelectorAll('[data-single]')){
      const field=el.dataset.single;
      el.value=single[field];
      el.oninput=el.onchange=()=>{
        single[field]=el.value;
        el.removeAttribute('aria-invalid');message.textContent='';status.textContent='';
        if(field==='verdict')feedback();
      };
    }
    feedback();
    if(i===0)$('#back-sums').onclick=()=>{ $('#proof [data-point]').focus();$('#proof').scrollIntoView({block:'start'}); };
    form.onsubmit=e=>{
      e.preventDefault();
      if(!valid || !single.initial)return;
      const missing=single.verdict===''?'verdict':!single.condition.trim()?'condition':'';
      if(missing){
        const el=$('#single-'+missing);
        message.textContent=missing==='verdict'?'请选择复核后的判断。':'请写下什么证据会让你改判。';
        el.setAttribute('aria-invalid','true');el.focus();return;
      }
      download(`${spec.file}单题复核-v${reviewVersion}.md`,i===0?singleReport():geoRecord(i));
      status.textContent='已生成本题记录。若要补充意见，修改后可以再次下载。';
    };
  }

  function singleReport(){
    const single=singles[0],first=single.initial,t=tasks[0],item=pages[0];
    const rows=probeLabels.map((label,i)=>
      `| 0${i+1} ${label} | ${fmt(industrial.a[i])} | ${fmt(industrial.b[i])} | ${industrial.a[i]} | 0 |`);
    const math=probeLabels.map((label,i)=>[`### 0${i+1}　${label}`,
      ...['a','b'].map(k=>{
        const {mean,delta}=industrial.terms[k][i];
        return `${k.toUpperCase()}　${mean} ${delta.startsWith('-')?'− '+delta.slice(1):'+ '+delta} = ${industrial[k][i]}`;
      })].join('\n\n'));
    return [
      '# 工业 RSI 单题复核记录 · 该补回左峰吗？',
      `记录版本　v${reviewVersion}　｜　${item.version}`,
      '研究与批注署名　杨凯迪（Cody）　｜　工业 RSI 个人研究',
      '任职　深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人、千帆 GEO 产品负责人',
      '本题由读者独立判断。以下读者意见仅代表记录人。',
      '记录人',note(single.reader.trim()||'匿名读者'),
      '## 1　揭晓前的原始判断',
      t.question,`原始判断　${first.pick}`,'当时的理由',note(first.reason),
      '本次作答前的曲面切换　'+first.viewed,
      '初判时间（UTC）　'+first.at,
      '## 2　复核证据',
      'A 仅右峰，B 双峰。表内读数显示六位小数，差值由精确分数核对。',
      ['| 测点 | A 仅右峰 | B 双峰 | 两者共同的精确读数 | 精确差值 |','| --- | ---: | ---: | ---: | ---: |',...rows].join('\n'),
      '作者判断　杨凯迪（Cody）在这对合成曲面上保留两种解释，仅凭这三次读数无法确定是否应该补回左峰。',
      '## 3　读者复核结论',
      '复核后的判断　'+t.choices[Number(single.verdict)],
      '哪条证据影响了我',note(single.comment),
      '我的改判条件',note(single.condition),
      '记录生成时间（UTC）　'+new Date().toISOString(),
      '## 4　同版复算依据',
      '按公开分项相加，核对 A、B 的读数。测量值不等于峰高。',...math,
      '范围　只复算这一对公开合成曲面。另组 16 个待定样例仅有汇总，不纳入本题，也不能据此推算现场表现。',
      `[工业 RSI 实验](${item.study.canonical}) · [批注《${item.noteTitle}》](${item.study.canonical}#review) · [公开复算页](${root}research/rsi-three-readings/)`,
      `[固定版公开测量数据](https://github.com/ykd0926/ai-evidence-lab/blob/${inputRevision}/data/evidence.js)　版本 ${inputRevision}，只取 industrial 中两张曲面的三组读数与分项。`
    ].join('\n\n')+'\n';
  }

  // Cite the public inputs, not the current machine or a moving branch.
  const geoRevision='1adc01dc47b67e048bdf2c813187d44279b83aa9';
  function geoRecord(i){
    const entry=singles[i],first=entry.initial,item=pages[i],t=tasks[i],spec=decisions[i];
    const isGeo=i===1;
    const file=isGeo?'data/evidence.js':'data/brand_pairs.csv';
    const inputs='https://github.com/ykd0926/ai-evidence-lab/blob/'+geoRevision+'/'+file;
    const evidence=isGeo?[
      '### 千帆 GEO 团队构造的离线合成情形',
      '前四组记录相同。在新组合里，其余改动保持不变，只比较有无这句话。通过仅指引文核验通过。',
      ['| 情形 | 前四组核验结果 | 新组合加句前 | 加句后 |','| --- | --- | --- | --- |',
        ...['A','B'].map(k=>`| ${k} | ${previous(k.toLowerCase())} | ${geo['next'+k].map(geoWord).join(' | ')} |`)].join('\n'),
      '复核结果　单凭前四组结果无法预测新组合。情形 A 和情形 B 的差异说明同一句改动未必在另一组页面上有效。',
      '### 杨凯迪（Cody）的产品判断',
      '三页同时改过，缺少只去掉这一句话的对照。杨凯迪决定保留原稿，把被引用的新句子单列为待验证项。是否在本组采用、是否推广到其他页面，分别需要同组单句对照与独立页面验证。',
      '范围　合成情形不代表线上推荐或排名变化。'
    ]:[
      '### 深圳市千帆共创科技有限公司公开配对表',
      '按回答编号与品牌共同定位记录。以下三条均有正文引用，角色及备注沿用机构公开表。',
      ['| 回答编号 | 品牌 | 正文来源 | 角色备注 | 角色 |','| --- | --- | --- | --- | --- |',
        ...trio.map(r=>`| ${r.answer} | ${r.brand} | ${r.source_1} | ${r.role_note} | ${roles[r.role]} |`)].join('\n'),
      '### 杨凯迪（Cody）的判读练习',
      '杨凯迪选择三条同样有正文链接的记录，比较每个品牌在相应回答中的角色。三条记录中，只有 2-D-U1 的 P08 列为优先试跑候选。',
      allCounts,
      '复核口径　正文引用与优先推荐的交集按同一条配对计算。上面的三行是练习节选，下面是整张公开配对表的计数。',
      ['| 品牌角色 | 正文引用 | 仅面板 | 无对应链接 |','| --- | ---: | ---: | ---: |',
        ...roleKeys.map(role=>`| ${roles[role]} | ${linkKeys.map(link=>pairs.filter(r=>r.role===role && r.link===link).length).join(' | ')} |`)].join('\n'),
      '范围　机构报告收录 36 份回答，配对表取自其中 7 份，涉及 10 个匿名品牌。原始回答未随表公开，无法据此估计平台整体推荐率。'
    ];
    return [
      `# ${t.name} 单题复核记录 · ${t.question}`,
      `记录版本　v${reviewVersion}　｜　${item.version}`,
      '练习与批注署名　杨凯迪（Cody）　｜　千帆 GEO 产品负责人',
      '任职　深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人',
      item.study.graph['@graph'][1].creditText,
      '读者的判断和改判条件仅代表记录人。','记录人',note(entry.reader.trim()||'匿名读者'),
      '## 1　揭晓前的原始判断',t.question,t.intro,
      `原始判断　${first.pick}`,'当时的理由',note(first.reason),'初判时间（UTC）　'+first.at,
      '## 2　复核证据',...evidence,
      '## 3　读者复核结论',spec.label,'复核后的判断　'+spec.choices[Number(entry.verdict)],
      '哪条证据影响了我',note(entry.comment),'我的改判条件',note(entry.condition),
      '记录生成时间（UTC）　'+new Date().toISOString(),
      '## 4　原题与同版数据',
      `[实验页](${item.study.canonical}) · [批注《${item.noteTitle}》](${item.study.canonical}#review)`,
      isGeo?`[团队反例与产品判断](${t.src}#findings)`:`[机构报告及附件](${paper}) · [公开配对表与交叉计数](${root}research/geo-rsi/#evidence-table)`,
      `[固定版公开数据 · ${file}](${inputs})　版本 ${geoRevision}`,
      isGeo?'只核对 geo 中的 a、b、nextA 和 nextB 四组公开数据。':'下载配对表后，按回答编号与匿名品牌筛选练习记录。整表计数请使用所有行。'
    ].join('\n\n')+'\n';
  }


  const dlg=$('#drawer');
  function openDialog(title,body){
    $('#dialogTitle').textContent=title;
    $('#contents').innerHTML=body;
    fixDownloads(dlg);
    dlg.showModal();
    dlg.scrollTop=0;
  }
  function sources(){
    openDialog('研究资料与署名',`<h3>《AI 真的变好了吗？——两个可以亲手验证的研究反例》</h3>
      <p>${pitch}</p>
      <h3>01　工业 RSI · 个人研究</h3>
      <p>我负责工业点云重建的研究路线和算法评价。读者可按公开分项核对一对合成曲面。图形只解释两种候选峰形，不能据图反推出读数。</p>
      ${ext(tasks[0].src,'个人研究手记')}　${ext(root+'research/rsi-three-readings/','公开复算页')}
      <h3>02　GEO-RSI · 千帆 GEO 团队研究</h3>
      <p>团队构造两种离线情形。我负责产品判断与研究解读。“通过”只表示引文通过核验，产品是否被推荐要另行判断。</p>
      ${ext(tasks[1].src,'团队研究解读')}　${ext('https://www.cnblogs.com/team-agent/p/24084033','博客园双案例原文')}
      <h3>03　推荐判读 · 机构署名数据</h3>
      <p>深圳市千帆共创科技有限公司《中文生成式 AI 搜索中的品牌推荐与引用关系研究》。使用公开配对表中的记录，保留匿名编号。角色备注是机构编码，不能当作平台原话。</p>
      ${ext(paper,'机构报告 · DOI 10.5281/zenodo.25471936')}<br><a href="data/brand_pairs.csv" data-file="csv" download="brand_pairs.csv">下载脱敏配对表</a>
      <p class="small">三个练习均可离线完成。只有主动点击外部资料时才会访问对应网站。</p>`);
  }
  function records(){
    openDialog('我的判断记录',`<p class="small">记录只保留在本次页面中，刷新后清空。请在离开前下载 Markdown 文件。请勿填写敏感信息。</p>
      <div class="file-actions"><a href="records/template.md" download="研究判断记录模板.md" data-file="template">${icon('download')}空白模板</a>
      <a href="records/example.md" download="推荐判读示例.md" data-file="example">${icon('download')}填写示例</a></div>
      ${tasks.map((t,i)=>`<section class="entry">
        <h3>0${i+1}　${t.name}<small>${state[i].done?'已核对':'未核对'}</small></h3>
        <strong>${t.question}</strong>
        <p>最初判断　${t.choices[state[i].pick]||'尚未选择'}</p>
        ${state[i].done?`<p>当时的依据　<span id="prior${i}"></span></p><p>证据　${t.evidence}</p>
        <label>复核结论<select data-entry="${i}" data-field="review">${['','保留判断','修正判断','仍待核实'].map(v=>`<option value="${v}">${v||'请选择'}</option>`).join('')}</select></label>
        <label>哪条证据影响了你的判断？<textarea data-entry="${i}" data-field="note" maxlength="1200" rows="2"></textarea></label>
        <label>下一步想补什么证据？<textarea data-entry="${i}" data-field="next" maxlength="800" rows="2"></textarea></label>`:
        `<button class="text-link" data-goto="${i}">去做这道题 ${icon('arrow')}</button>`}
        ${state[i].done?`<button type="button" class="text-link" data-edit-single="${i}" id="editSingle${i?'-'+i:''}">${icon('pen')}填写或下载${t.name} 单题记录</button>`:''}
      </section>`).join('')}
      <div class="sticky"><button class="primary" id="export">${icon('download')}下载我的记录</button></div>`);
    state.forEach((s,i)=>{if(s.done)$('#prior'+i).textContent=s.reason||'未填写'});
    all('[data-entry]').forEach(el=>el.value=state[el.dataset.entry][el.dataset.field]);
    all('[data-edit-single]').forEach(button=>button.onclick=()=>{
      const i=Number(button.dataset.editSingle);
      dlg.close();if(index!==i)go(i);focusSingle();
    });
    $('#export').onclick=()=>download('我的研究判断记录.md',report());
  }
  // A note remains plain text when the exported record is rendered as Markdown.
  const note=value=>value.trim()?value.replace(/\r?\n/g,'\n').split('\n').map(line=>'    '+line).join('\n'):'（未填写）';
  function report(){
    return ['# 研究判断记录', '《AI 真的变好了吗？——两个可以亲手验证的研究反例》',
      '项目署名　'+pitch,'记录日期　'+new Date().toLocaleDateString('zh-CN')+'　　记录人　____________',
      ...tasks.map((t,i)=>{
        const s=state[i];
        const lines=[`## 0${i+1}　${t.name} · ${s.done?'已核对':'未核对'}`,t.question,
          '批注　'+citation(i),
          '公开资料　'+t.src,'取材　'+t.lookup,'归属　'+t.credit,
          '最初判断　'+(t.choices[s.pick]||'尚未选择'),'当时的依据',note(s.reason)];
        if(s.done)lines.push('看到的证据　'+t.evidence,'解释　'+t.why,'边界　'+t.limit,
          '复核结论　'+(s.review||'未选择'),'判断理由',note(s.note),'下一步',note(s.next));
        const one=singles[i];
        if(s.done && (one.verdict!==''||one.comment||one.condition)){
          lines.push(decisions[i].label,'单题复核后的判断　'+(decisions[i].choices[Number.parseInt(one.verdict,10)]||'未选择'),
            '证据说明',note(one.comment),'改判条件',note(one.condition));
        }
        return lines.join('\n\n');
      })].join('\n\n')+'\n';
  }
  function download(name,text){
    const csv=name.endsWith('.csv');
    const url=URL.createObjectURL(new Blob([csv?'\ufeff':'',text],{type:csv?'text/csv;charset=utf-8':'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('#template').dataset.file='template';
  document.addEventListener('click',e=>{
    const el=e.target.closest('button, a');if(!el)return;
    const d=el.dataset;
    if(d.lab!==undefined){
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();go(Number(d.lab),d.readNote!==undefined);
      return;
    }
    if(el.matches('[data-task],[data-next-study],.brand')){
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();
      go(d.task!==undefined?Number(d.task):el.matches('.brand')?-1:(index+1)%pages.length);
      return;
    }
    if(el.matches('[data-copy]'))copyNote();
    if(fileMode && el.matches('.jump,.back-bench')){
      e.preventDefault();history.pushState(null,'',el.href);readRoute();
      if(el.matches('.jump'))$('#review').focus({preventScroll:true});
    }
    if(d.goto!==undefined){dlg.close();go(Number(d.goto))}
    if(d.shape){
      if(d.shape!=='read')shape=d.shape;
      if(!state[0].done)singles[0].mode=d.shape;
      refreshSurface(true);
    }
    if(d.probe!==undefined||d.point!==undefined){
      probe=Number(d.probe??d.point);refreshSurface();if(state[0].done)setFormula();
    }
    if(d.view){view=d.view;updateFuture()}
    if(d.filter){filter=d.filter;filterRows()}
    if(d.file && window.LAB_FILES?.[d.file]){
      e.preventDefault();download(el.download,window.LAB_FILES[d.file]);
    }
  });
  document.addEventListener('input',e=>{
    const d=e.target.dataset;
    if(d.field)state[d.entry??index][d.field]=e.target.value;
  });
  $('#showSources').onclick=sources;
  $('#showRecord').onclick=records;
  $('#closeDialog').onclick=()=>dlg.close();
  index=Math.max(0,pages.findIndex(n=>n.slug===entry));
  showEdition(entry);setPage();readRoute();
})();
