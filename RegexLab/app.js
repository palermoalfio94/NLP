"use strict";
const $=s=>document.querySelector(s), esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const shapes={book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',check:'m5 12 4 4L19 6',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',go:'M4 12h16m-6-6 6 6-6 6',bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM9 21h6',eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',train:'M4 4h16v16H4zM8 9l2 2 5-5M8 16h8',repeat:'M3 11a9 9 0 1 1 2 7M3 5v6h6',exam:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',close:'M6 6l12 12M6 18 18 6',flag:'M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg>';
const num=n=>String(n).padStart(2,'0');
const groups=['Classi e alternative','Quantificatori e ancore','Parole e sostituzioni','Gruppi e lookahead','Tokenizzazione NLP'];
const modes=['Allenamento','Da ripassare','Simulazione'];
let db,mode=0,active,openGroup,rev=0,timer,exam=null;
let state={done:[],review:[],draft:{},at:1};
try{Object.assign(state,JSON.parse(localStorage.getItem('regexlab25-v1')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('regexlab25-v1',JSON.stringify(state))}catch{if($('#storage'))$('#storage').textContent='Salvataggio locale non disponibile.'}};
const byId=id=>db[id-1];
function el(tag,css='',html=''){let e=document.createElement(tag);e.className=css;e.innerHTML=html;return e}
function btn(label,fn,css=''){let e=el('button',css,label);e.onclick=fn;return e}
function visible(s){return s.replace(/^ +| +$/g,v=>'·'.repeat(v.length)).replaceAll('\n','↵')}
function results(t,res,mode){
 if(mode==='sub')return '<div class="mono">'+esc(visible(res.out))+'</div>';
 if(!res.spans.length)return '<span class="small">Nessuna corrispondenza</span>';
 return '<div class="tokens">'+res.spans.map(([a,b])=>'<span class="token">'+esc(a===b?'∅':visible(t.slice(a,b)))+'</span>').join('')+'</div>'
}
function highlight(t,spans){
 let end=0,html='';
 for(let [a,b] of spans){html+=esc(t.slice(end,a))+'<mark>'+esc(a===b?'∅':t.slice(a,b))+'</mark>';end=b}
 return html+esc(t.slice(end))
}
function header(){
 const nav=$('#nav');nav.replaceChildren();
 modes.forEach((name,i)=>nav.append(btn(icon(['train','repeat','exam'][i])+name+(i===1&&state.review.length?' ('+state.review.length+')':''),()=>change(i),i===mode?'active':'')));
 $('#guide').hidden=mode===2;$('#guide').style.display=mode===2?'none':'inline-flex';
}
function sidebar(){
 header();
 const side=$('#side');side.replaceChildren();
 const count=state.done.length;
 const block=el('div','stats','<div class="row"><h2>Il tuo percorso</h2><strong>'+count+' / 25</strong></div><div class="track"><div style="width:'+count*4+'%"></div></div><div class="small">'+count*4+'% completato</div>');
 block.onclick=()=>side.classList.toggle('expanded');side.append(block);
 groups.forEach((g,i)=>{
  let list=db.slice(i*5,i*5+5).filter(e=>mode!==1||state.review.includes(e.id));
  if(!list.length)return;
  let d=el('details');d.open=i===openGroup||mode===1;
  let s=el('summary','',icon('right')+g+'<small>'+list.filter(e=>state.done.includes(e.id)).length+'/'+list.length+'</small>');
  d.append(s);
  s.onclick=()=>{if(mode===0&&!d.open){for(let x of document.querySelectorAll('details'))x.open=false;openGroup=i}};
  for(let e of list){
   let done=state.done.includes(e.id), review=state.review.includes(e.id);
   let b=btn('<span class="number">'+(done?icon('check').replace('<svg','<svg class="passed"'):num(e.id))+'</span>'+esc(e.title)+(review?icon('flag'):''),()=>show(e.id),'lesson'+(e.id===active?' current':''));
   if(e.id===active)b.setAttribute('aria-current','step');
   d.append(b)
  }
  side.append(d)
 })
}
function change(m){
 mode=m;clearTimeout(timer);rev++;
 if(m===2){renderExam();return}
 $('#side').style.display='';
 show(m===1?state.review[0]:state.at)
}
function sample(e){
 return '<div class="example"><div class="sample"><div class="label">Testo di partenza</div><div class="mono">'+esc(e.text)+'</div></div><div class="sample"><div class="label">'+(e.predict?'Pattern da interpretare':e.mode==='sub'?'Risultato atteso':'Corrispondenze attese')+'</div><div id="target"></div></div></div>'
}
function fields(e,ans){
 const field=(title,key,prefix,placeholder)=>'<label for="'+key+e.id+'">'+title+'</label><div class="field"><span>'+prefix+'</span><input id="'+key+e.id+'" maxlength="240" autocomplete="off" spellcheck="false" placeholder="'+placeholder+'" value="'+esc(ans[key]||'')+'"></div>';
 return field(e.predict?'La tua previsione':'La tua regex','pat',e.predict?'→':'r"',''+(e.predict?'Es. uno; due; tre':'Scrivi il pattern senza virgolette…'))+(e.mode==='sub'?field('Sostituzione','rep','↳','Testo sostitutivo, senza virgolette…'):'')
}
function read(e){return {id:e.id,pat:$('#pat'+e.id).value,rep:$('#rep'+e.id)?.value||''}}
function remember(id){if(!state.review.includes(id))state.review.push(id);save();sidebar()}
function show(id){
 clearTimeout(timer);rev++;active=id;openGroup=Math.floor((id-1)/5);$('#side').classList.remove('expanded');
 if(mode===0){state.at=id;save()}
 sidebar();const stage=$('#stage');stage.replaceChildren();
 if(!id){stage.innerHTML='<div class="card"><h1>Ripasso completato</h1><p>Qui ritrovi gli esercizi sbagliati, quelli per cui hai aperto la soluzione e quelli che hai segnato a mano. Risolvili senza aiuti per rimuoverli.</p></div>';stage.firstChild.append(btn('Torna agli esercizi',()=>change(0),'primary actions'));return}
 const e=byId(id),ans=state.draft[id]||{};
 const card=el('section','card');
 card.innerHTML='<div class="row"><div class="eyebrow">Esercizio '+num(id)+' / 25</div><div class="source">'+icon('book')+'Lez. '+e.ref.replace(' · ',' · Slide ')+'</div></div><h1>'+esc(e.title)+'</h1><p class="prompt">'+esc(e.prompt)+'</p>'+sample(e)+fields(e,ans)+'<div class="row"><div class="note">'+icon('code')+'Python '+(e.mode==='sub'?'re.sub': 're.finditer')+'</div><div class="note">'+(e.mode==='sub'?'· indica uno spazio':'')+'</div></div><div id="live"></div><div class="actions"></div><div id="report" aria-live="polite"></div><div id="help"></div>';
 stage.append(card);
 $('#target').innerHTML=e.predict?'<code>'+esc(e.given)+'</code>':'';
 let alive=()=>stage.contains(card),assisted=false;
 if(!e.predict)request('solution',{id}).then(r=>{if(alive())$('#target').innerHTML=results(e.text,r.expected,e.mode)}).catch(()=>fail());
 const tools=el('div','tools'),check=btn(icon('check')+'Verifica',()=>verify(true),'primary');
 card.querySelector('.actions').append(check,tools);
 const hint=btn(icon('bulb')+'Indizio',()=>help(false)),sol=btn(icon('eye')+'Soluzione',()=>help(true));
 tools.append(hint,sol);
 function fail(){if(alive())$('#report').innerHTML='<div class="panel bad">Controlla la connessione e ricarica la pagina.</div>'}
 async function help(full){
  let dest=$('#help');
  if(dest.dataset.kind===String(full)){dest.innerHTML='';dest.dataset.kind='';return}
  try{
   let r=await request(full?'solution':'hint',{id});if(!alive())return;
   dest.dataset.kind=String(full);
   if(full){assisted=true;remember(id)}
   dest.innerHTML='<div class="panel"><h3>'+icon(full?'eye':'bulb')+(full?'Soluzione commentata':'Un indizio')+'</h3>'+(full?'<code>'+esc(r.pattern)+'</code>'+(r.rep!==null?'<div>Sostituzione <code>'+esc(JSON.stringify(r.rep))+'</code></div>':'')+(e.predict?results(e.text,r.expected,'find'):'')+'<p>'+esc(r.why)+'</p>':esc(r.hint))+'</div>';
   if(full)dest.firstChild.append(btn('Riprova senza soluzione',()=>{delete state.draft[id];save();show(id)},'outline actions'))
  }catch{fail()}
 }
 async function verify(final){
  clearTimeout(timer);let version=++rev;const values=read(e),rep=$('#report'),live=$('#live');
  if(!values.pat.trim()){rep.innerHTML=final?'<div class="panel bad">Scrivi prima la tua risposta.</div>':'';live.innerHTML='';return}
  try{
   const r=await request('check',values);if(!alive()||version!==rev)return;
   if(r.error){live.innerHTML='';rep.innerHTML='<div class="panel bad"><h3>Controlla la sintassi</h3>'+esc(r.error)+'</div>';if(final)remember(id);return}
   const t=r.text||e.text;
   if(!e.predict){
    let x=r.actual;
    if(t!==e.text){
     let prev=await request('solution',{id});if(!alive()||version!==rev)return;
     x=prev.expected
    }
    live.innerHTML='<div class="live"><div class="label">Anteprima · '+x.spans.length+' match</div><div class="mono">'+highlight(e.text,x.spans)+'</div>'+(e.mode==='sub'?'<div class="small">Dopo la sostituzione</div>'+results(e.text,x,e.mode):'')+'</div>'
   }
   if(!final){rep.innerHTML='';return}
   if(r.ok){
    if(!assisted){
     if(!state.done.includes(id))state.done.push(id);
     state.review=state.review.filter(x=>x!==id);save();sidebar()
    }
    rep.innerHTML='<div class="panel good"><h3>'+icon('check')+'Risposta corretta</h3>'+(assisted?'Hai consultato la soluzione. Riprova senza aiuti per completare l’esercizio.':e.predict?'Hai individuato tutte le corrispondenze.':'Hai superato l’esempio e i test aggiuntivi.')+'</div>';
    request('solution',{id}).then(r=>{if(alive()&&version===rev)rep.firstChild.append(el('p','',esc(r.why)))}).catch(()=>{});
    if(e.predict)rep.firstChild.append(el('div','mono',highlight(e.text,r.expected.spans)));
    if(mode===1&&!assisted)rep.firstChild.append(btn(state.review.length?'Prossimo da ripassare':'Termina il ripasso',()=>show(state.review[0]),'outline actions'))
    else if(!assisted&&id===25)rep.firstChild.append(btn('Vai alla simulazione',()=>change(2),'outline actions'))
   }else{
    remember(id);
    let feedback=e.predict?'Rileggi il pattern da sinistra a destra. Controlla anche le ripetizioni e l’ordine dei risultati.':(t!==e.text?'L’esempio iniziale funziona. Controlla questo caso aggiuntivo.':'Confronta le corrispondenze con quelle richieste.');
    if(id===1&&values.pat.includes('|')&&values.pat.includes('['))feedback='Dentro le quadre anche | può essere riconosciuto come carattere. Prova a toglierlo.';
    if(id===12&&t.includes('other'))feedback='Verifica se il pattern trova anche parti di altre parole oppure perde le parole a inizio frase.';
    rep.innerHTML='<div class="panel bad"><h3>Da correggere</h3><p>'+esc(feedback)+'</p>'+(e.predict?'':'<div class="mono">'+highlight(t,r.actual.spans)+'</div><div class="label">Hai ottenuto</div>'+results(t,r.actual,e.mode)+'<div class="label">Risultato atteso</div>'+results(t,r.expected,e.mode))+'</div>'
   }
  }catch{fail()}
 }
 for(let input of card.querySelectorAll('input')){
  input.oninput=()=>{state.draft[id]=read(e);save();rev++;clearTimeout(timer);$('#report').innerHTML='';$('#live').innerHTML='';if(!e.predict)timer=setTimeout(()=>verify(false),320)};
  input.onkeydown=ev=>{if(ev.key==='Enter')verify(true)}
 }
 const pager=el('div','pager'),list=mode===1?state.review.slice():db.map(x=>x.id),pos=list.indexOf(id);
 let back=btn(icon('left')+'Precedente',()=>show(list[pos-1])),next=btn('Successivo'+icon('right'),()=>show(list[pos+1]));
 back.disabled=pos<=0;next.disabled=pos<0||pos===list.length-1;
 const flag=btn(icon('flag')+(state.review.includes(id)?'Rimuovi dal ripasso':'Segna per il ripasso'),()=>{
  if(state.review.includes(id)){state.review=state.review.filter(x=>x!==id);save();show(mode===1?state.review[0]:id)}
  else{remember(id);flag.innerHTML=icon('flag')+'Rimuovi dal ripasso'}
 });
 pager.append(back,flag,next);stage.append(pager,el('div','bottom',icon('lock')+'<span id="storage">Progressi salvati in questo browser</span>'));
 if(ans.pat&&!e.predict)verify(false);
 if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
}

function renderExam(){
 header();$('#side').style.display='none';
 if(!exam){
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  exam={ids:[pick([3,5,7,9,10,11]),pick([13,14,15,16,17,18,19,20]),pick([21,22,23,24,25])],answers:{},grades:null}
 }
 let obj=exam,stage=$('#stage');
 const box=el('div','card','<div class="eyebrow">Simulazione dello scritto</div><h1>Tre domande sulle regex</h1><p>Prova di allenamento basata sulle slide. Scrivi la risposta e motiva le tue scelte. Dopo la consegna Python verifica le risposte pratiche. Confronta la tua spiegazione con quella proposta.</p>');
 stage.replaceChildren(box);
 for(let [i,id] of obj.ids.entries()){
  let e=byId(id),ans=obj.answers[id]||{};
  let section=el('section','exam','<h2>Domanda '+(i+1)+'</h2><h3>'+esc(e.title)+'</h3><p class="prompt">'+esc(e.prompt)+'</p>'+sample(e).replace('id="target"','id="goal'+id+'"')+fields(e,ans)+'<label for="reason'+id+'">Spiega il ragionamento</label><textarea id="reason'+id+'" placeholder="Come funziona il pattern? Quali casi esclude?">'+esc(ans.reason||'')+'</textarea>');
  box.append(section);
  request('solution',{id}).then(r=>{
   if(!stage.contains(section))return;
   $('#goal'+id).innerHTML=e.predict?'<code>'+esc(e.given)+'</code>':results(e.text,r.expected,e.mode);
   if(obj.grades){
    let g=obj.grades[i],ok=g.ok;
    section.append(el('div','panel '+(ok?'good':'bad'),'<h3>'+(ok?'Parte pratica corretta':'Da ripassare')+'</h3>'+(g.error?esc(g.error):'')+'<code>'+esc(r.pattern)+'</code>'+(r.rep!==null?'Sostituzione <code>'+esc(JSON.stringify(r.rep))+'</code>':'')+(e.predict?results(e.text,r.expected,'find'):'')+esc(r.why)+'<p class="small">Lez. '+e.ref.replace(' · ',' · Slide ')+'</p>'))
   }
  }).catch(()=>section.append(el('p','panel bad','Controlla la connessione e ricarica la pagina.')));
  for(let f of section.querySelectorAll('input,textarea')){
   f.disabled=!!obj.grades;
   f.oninput=()=>{obj.answers[id]={...read(e),reason:$('#reason'+id).value}}
  }
 }
 if(obj.grades){
  box.insertBefore(el('div','panel','<h2>Parte pratica · '+obj.grades.filter(x=>x.ok).length+' / 3</h2>Le spiegazioni aperte sono da autovalutare. Gli errori sono nella sezione Da ripassare.'),box.querySelector('.exam'));
  box.append(btn('Nuova simulazione',()=>{exam=null;renderExam();window.scrollTo(0,0)},'primary'))
 }else{
  let submit=btn('Consegna e confronta le risposte',async()=>{
   submit.disabled=true;
   try{
    let scores=[];
    for(let id of obj.ids){
     let a=obj.answers[id];
     scores.push(a?.pat.trim()?await request('check',a):{ok:false,error:'Risposta mancante.'})
    }
    obj.grades=scores;
    scores.forEach((g,i)=>{if(!g.ok&&!state.review.includes(obj.ids[i]))state.review.push(obj.ids[i])});save();
    if(mode===2){renderExam();window.scrollTo(0,0)}
   }catch{submit.disabled=false;box.append(el('p','panel bad','Controlla la connessione e ricarica la pagina.'))}
  },'primary');
  box.append(submit)
 }
}
$('#guide').innerHTML=icon('book')+'Prontuario';
$('#guide').onclick=()=>{
 const modal=$('dialog'),body=modal.firstElementChild;
 body.innerHTML='<div class="row"><h2>Prontuario delle lezioni 1 e 2</h2></div><p class="small">Scrivi direttamente il pattern. In Python corrisponde al contenuto di una stringa raw.</p>';
 body.firstChild.append(btn(icon('close')+'Chiudi',()=>modal.close()));
 for(let [s,t] of [
 ['[aA]','Un carattere fra a e A. Il simbolo | qui sarebbe letterale.'],
 ['[a-z]  [^0-9]','Una minuscola inglese oppure, nel secondo esempio, un carattere diverso dalle cifre ASCII.'],
 ['cat|dog','Un’alternativa fra due sequenze.'],
 ['?   *   +','Zero o una volta, zero o più, una o più. Si applicano all’elemento precedente.'],
 ['.   ' + '\\.','Il punto è un carattere qualsiasi tranne il ritorno a capo. Con il backslash diventa un punto letterale.'],
 ['^   $','Inizio e fine della stringa. ^ all’inizio di una classe nega la classe.'],
 ['\\d  \\w  \\s','Cifra, carattere di parola, spazio bianco. Le varianti maiuscole indicano il complemento.'],
 ['(...)   (?:...)','Gruppo catturante e gruppo senza cattura.'],
 ['\\1   \\2','Richiamo al primo o secondo gruppo nel pattern o nella sostituzione.'],
 ['(?=X)  (?!X)','Controlla se segue X o se non segue X, senza consumarlo.'],
 ['\\b','Confine di parola. Approfondimento Python per la slide 32.'],
 ['re.sub','Il campo sostituzione accetta testo letterale e richiami ai gruppi. Per un singolo spazio, premi la barra spaziatrice.'],
 ['·   ∅','Nei risultati, il punto mediano indica uno spazio ai margini e ∅ un match di lunghezza zero.']
 ])body.append(el('div','ref','<code>'+esc(s)+'</code><span>'+esc(t)+'</span>'));
 modal.showModal()
};
request('lessons').then(data=>{db=data;change(0)}).catch(()=>$('#stage').textContent='Impossibile caricare Python. Verifica la connessione a Internet e ricarica la pagina.');
