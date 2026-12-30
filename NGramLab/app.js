"use strict";
const $=s=>document.querySelector(s);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const defaults='Oggi ho caldo\nOggi ho freddo\nOggi vado al mare\nOggi ho sonno';
const state={text:defaults,n:2,lap:false,h:'Oggi ho',w:'caldo',s:'Oggi ho caldo'};
try{Object.assign(state,JSON.parse(localStorage.getItem('nlp-gram-v1')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('nlp-gram-v1',JSON.stringify(state))}catch{}};
const fmt=v=>Number.isFinite(v)?(v>0&&v<.0001?v.toExponential(5):String(+v.toFixed(7))).replace('.',','):'∞';
const ratio=e=>e.num+'/'+e.den;
const cond=e=>'P('+esc(e.w)+' | '+esc(e.key)+')';
const chip=(x,cls='')=>'<span class="unit '+cls+'">'+esc(x)+'</span>';
const pad=(a,n)=>[...Array(n-1).fill(LM.START),...a];
let model,events,i,part,whole,words,highlight=false;
function setMode(){
  whole=location.hash==='#frase';
  $('#tokenTab').setAttribute('aria-current',whole?'false':'page');
  $('#sentenceTab').setAttribute('aria-current',whole?'page':'false');
  $('#question').textContent=whole?'Quanto è probabile la frase?':'Quale token viene dopo?';
  $('#inputs').innerHTML=whole?'<label>Frase da valutare<input id="s" maxlength="400" value="'+esc(state.s)+'"></label>':
    '<label>Testo già letto<input id="h" maxlength="400" placeholder="Vuoto = inizio frase" value="'+esc(state.h)+'"></label><label>Token da prevedere<input id="w" maxlength="80" placeholder="Es. caldo" value="'+esc(state.w)+'"></label>';
  $('#cases').innerHTML=(whole?[['Completa','Oggi ho caldo'],['Fine anticipata','Oggi ho'],['Coppia mai vista','Oggi ho caldo al mare'],['Parola nuova','Oggi ho fame']]:[['Inizio','|oggi'],['Dopo oggi','oggi|ho'],['Dopo ho','oggi ho|caldo'],['Dopo vado','oggi vado|al'],['Fine frase','oggi ho|</s>']]).map(([t,v])=>'<button type="button" data-case="'+esc(v)+'">'+t+'</button>').join('');
  $('#cases').hidden=state.text!==defaults&&state.text!==defaults+'\nIeri ho caldo';
  $('#order').value=state.n;$('#method').value=Number(state.lap);
  $('#editor').hidden=true;$('#data').hidden=false;$('#edit').hidden=false;
  start()
}
function start(){
  $('#steps').setAttribute('aria-live','polite');
  model=LM.train(state.text,state.n);
  i=0;highlight=false;
  words=LM.tokens(whole?state.s:state.h);
  const target=LM.tokens(state.w);
  const unknown=words.filter(w=>!model.vocab.has(w));
  if(unknown.length && !words.some(w=>w.includes('<')||w.includes('>'))){
    $('#preview').replaceChildren();drawCorpus();
    $('#steps').innerHTML='<div class="notice bad">«'+esc(unknown[0])+'» è fuori dal vocabolario. Il modello usa un vocabolario chiuso. Laplace può correggere una sequenza inedita solo se tutti i token sono noti. Cambia parola o aggiungila al corpus.</div>';
    return
  }
  const bad=whole?(!words.length?'Scrivi una frase da valutare.':''):
    (target.length!==1||target[0]===LM.START?'Scrivi un solo token oppure </s> per verificare la fine.':'');
  if(bad||words.some(w=>w.includes('<')||w.includes('>'))){
    $('#preview').replaceChildren();$('#steps').textContent=bad||'Il sito aggiunge i marcatori automaticamente.';drawCorpus();return
  }
  events=whole?LM.sentence(model,words,state.lap):[LM.event(model,words,target[0],state.lap)];
  part=whole?'counts':'history';render()
}
function drawCorpus(e){
  const n=model.rows.reduce((s,r)=>s+r.f,0);
  $('#meta').textContent=n+' frasi · '+model.vocab.size+' esiti possibili, inclusa la fine';
  $('#lines').innerHTML=model.rows.map(({seq,f},index)=>{
    const paint=[];
    if(highlight&&e)for(let t=model.n-1;t<seq.length;t++){
      if(seq.slice(t-model.n+1,t).join(' ')===e.key){
        for(let j=t-model.n+1;j<t;j++)paint[j]='historyWord';
        if(seq[t]===e.w)paint[t]='targetWord'
      }
    }
    return '<div class="line"><small>'+(f>1?f+'×':String(index+1).padStart(2,'0'))+'</small><div>'+seq.map((w,j)=>chip(w,paint[j]||(w.startsWith('<')?'edge':''))).join('')+'</div></div>'
  }).join('');
  $('#legend').innerHTML=highlight&&e?'Viola: contesto. Verde: seguito richiesto. Per le righe con × considera la frequenza.':'Ogni riga è una frase. Le righe con × pesano quanto la frequenza indicata.';
  $('#extra').hidden=state.text!==defaults;
}
function render(){
  const e=events[i],box=$('#steps');
  const done=part==='end'||part==='product'||part==='pp';
  const seq=[...pad(words,state.n),whole?LM.END:e.w];
  const pos=whole?i+model.n-1:seq.length-1;
  $('#preview').innerHTML='<div class="small">'+(done?'Sequenza completa':whole?'Previsione '+(i+1)+' di '+events.length:'Sequenza da analizzare')+'</div><div class="sequence">'+seq.map((x,j)=>chip(x,done?'':j===pos?'targetWord':part!=='history'&&j>=pos-model.n+1&&j<pos?'historyWord':x.startsWith('<')?'edge':'')).join('<span class="arrow">→</span>')+'</div>';
  drawCorpus(done?null:e);
  let html='';
  if(whole&&(i>0||done)){
    html='<div class="record">'+events.slice(0,part==='end'&&e.p===0?i+1:done?events.length:i).map((a,j)=>'<button data-review="'+j+'" type="button">'+cond(a)+' = '+(a.oov?'OOV':a.den?ratio(a):'0/0')+'</button>').join('')+'</div>'
  }
  if(part==='history'){
    const opts=[...new Set([LM.START,...pad(words,state.n).slice(-1),pad(words,state.n).slice(-2).join(' '),pad(words,state.n).slice(-3).join(' ')])];
    html+='<h3>1. Quale contesto usi per prevedere «'+esc(e.w)+'»?</h3><div class="opts">'+opts.map(o=>'<button type="button" class="outline" data-key="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div>';
  }else if(!done){
    html+='<div class="formula">'+cond(e)+'</div>';
    if(e.oov){
      html+='<div class="notice bad">«'+esc(e.oov)+'» è fuori dal vocabolario (OOV). Laplace distribuisce massa solo sui simboli previsti. Prova con una parola nota o modifica il corpus. Per usare &lt;UNK&gt; dovresti introdurlo anche in addestramento.</div>';
      box.innerHTML=html;bindReview();return
    }
    const label=whole?'Passaggio '+(i+1):part==='counts'?'2. Conta le occorrenze':'3. Calcola la probabilità';
    html+='<h3>'+label+'</h3>';
    if(part==='counts'){
      html+='<p>Conta le occorrenze nel corpus prima di applicare qualsiasi correzione.</p><div class="inputs"><label>C('+esc(e.key)+' '+esc(e.w)+')<input id="joint" inputmode="numeric" autocomplete="off" placeholder="Contesto + token"></label><label>C('+esc(e.key)+')<input id="total" inputmode="numeric" autocomplete="off" placeholder="Solo il contesto"></label></div>'
    }else{
      html+='<p>Hai contato '+e.joint+' occorrenze della sequenza su '+e.total+' del contesto. '+(state.lap?'Applica Laplace con |V| = '+model.vocab.size+'.':'Usa la stima di massima verosimiglianza.')+'</p>'+field('Probabilità', 'Frazione o decimale');
    }
  }else if(part==='product'){
    html+='<h3>Moltiplica le probabilità</h3><p>Usa tutti i fattori, inclusa la fine della frase. Puoi inserire una frazione, un decimale o la notazione scientifica.</p><div class="formula">'+events.map(ratio).join(' × ')+'</div>'+field('Probabilità della frase','Prodotto finale');
  }else if(part==='pp'){
    html+='<h3>Perplexity della frase</h3><p>La probabilità della frase vale '+fmt(LM.score(events).p)+'. Conta le predizioni, poi calcola PP = P(frase) elevata a −1/M.</p><div class="inputs"><label>Numero di eventi M<input id="m" inputmode="numeric" autocomplete="off"></label>'+field('Perplexity','Arrotonda a 3 decimali')+'</div>'
  }else{
    const score=LM.score(events);
    const zero=events.findIndex(x=>x.p===0);
    if(!whole){
      html+='<div class="notice ok"><strong>'+cond(e)+' = '+ratio(e)+' ≈ '+fmt(e.p)+'</strong><p>'+esc(explain(e))+'</p></div>';
      if(e.p>0){
        const pref=LM.sentence(model,words,state.lap).slice(0,-1);
        const s=LM.score(pref);
        if(s&&s.p>0)html+='<h3>Calcolo inverso dai prefissi</h3><p>La probabilità di arrivare fin qui è '+fmt(s.p)+'. Con il nuovo token vale '+fmt(s.p*e.p)+'. Dividendo il secondo valore per il primo ritrovi '+ratio(e)+'. '+(e.w===LM.END?'Qui il secondo valore include la fine della frase.':'Entrambi i prefissi restano aperti.')+'</p>'
      }
      html+='<div class="footer"><button id="toSentence" class="primary">Calcola la frase intera →</button></div>'
    }else if(zero>=0){
      html+='<div class="notice bad"><strong>Probabilità 0 · Perplexity infinita</strong><p>'+cond(events[zero])+' = 0. Il prodotto si annulla qui. Per la frase non servono altri fattori. Un contesto successivo con conteggio nullo avrebbe una stima MLE indefinita.</p></div><div class="footer"><button id="smooth" class="primary">Riprova con Laplace</button></div>';
    }else{
      const before=events.slice(0,-1).reduce((a,r)=>a*r.p,1);
      html+='<div class="notice ok"><strong>Frase completata</strong><p>Prefisso senza fine: '+fmt(before)+'. Moltiplicando per '+ratio(e)+' ottieni P(frase) = '+fmt(score.p)+'.</p><p>PP = '+fmt(score.p)+' elevato a −1/'+events.length+' ≈ '+fmt(score.pp)+'.</p></div><div class="footer"><button id="early" class="outline">Prova a terminare prima</button><button id="toToken" class="link">Torna al prossimo token</button></div>'
    }
  }
  if(!whole&&part==='end'&&!state.lap&&e.p===0)html+='<button type="button" class="outline" id="smooth">Riprova con Laplace</button>';
  if(part!=='end'){
    html+='<div class="notice" role="status" id="feedback"></div><div class="footer">'+(part==='history'?'':'<button id="verify" class="primary" type="button">Verifica →</button>')+'<button id="hint" class="outline">Indizio</button><button id="reveal" class="link">Mostra soluzione</button></div>'
  }
  box.innerHTML=html;bindReview();
  for(const b of box.querySelectorAll('[data-key]'))b.onclick=()=>{
    if(b.dataset.key!==e.key)return tell('Con un modello di ordine '+state.n+' usa gli ultimi '+(state.n-1)+' token prima della parola da prevedere.','bad');
    part='counts';render()
  };
  if($('#verify'))$('#verify').onclick=()=>check(e);
  if($('#hint'))$('#hint').onclick=()=>hint(e,false);
  if($('#reveal'))$('#reveal').onclick=()=>hint(e,true);
  if($('#toSentence'))$('#toSentence').onclick=()=>{state.s=[...words,...(e.w===LM.END?[]:[e.w])].join(' ');if(!state.s)state.s='Oggi ho caldo';save();location.hash='frase'};
  if($('#smooth'))$('#smooth').onclick=()=>{state.lap=true;$('#method').value='1';save();start()};
  if($('#early'))$('#early').onclick=()=>{if(words.length>1){state.s=words.slice(0,-1).join(' ');$('#s').value=state.s;save();start()}else{state.h=words.join(' ');state.w=LM.END;save();location.hash='token'}};
  if($('#toToken'))$('#toToken').onclick=()=>location.hash='token';
}
function bindReview(){
  for(const b of document.querySelectorAll('[data-review]'))b.onclick=()=>{i=Number(b.dataset.review);highlight=false;part='counts';render()}
}
function field(name,ph){return '<label class="value">'+name+'<input id="ans" placeholder="'+ph+'" autocomplete="off"></label>'}
function tell(msg,type='hint'){const el=$('#feedback');el.className='notice '+type;el.textContent=msg}
function explain(e){
  return state.lap?'Laplace dà ('+e.joint+' + 1) / ('+e.total+' + '+model.vocab.size+'). Aggiungi una possibilità per ogni tipo di uscita, compresa la fine.':
    'Dopo «'+e.key+'» ci sono '+e.total+' occasioni di fare una previsione. In '+e.joint+' casi il seguito è «'+e.w+'».'
}
function hint(e,full){
  const s=LM.score(events);
  if(part==='history')return tell(full?'Il contesto è «'+e.key+'». Selezionalo per continuare.':'N include il token previsto. Guarda solo gli ultimi N − 1 token prima di quello verde.');
  if(part==='counts'||part==='prob'){
    highlight=true;drawCorpus(e);
    if(full)return tell('C('+e.key+' '+e.w+') = '+e.joint+', C('+e.key+') = '+e.total+'. '+(e.den?explain(e)+' Risultato: '+ratio(e)+'.':'Con MLE il rapporto 0/0 è indefinito.'));
    return tell(part==='counts'?'Cerca il contesto in viola e poi controlla che cosa lo segue. Se compare più volte nella stessa riga, conta ogni posizione.':'Il denominatore conta le occasioni di prevedere dopo la storia.'+(state.lap?' Aggiungi 1 sopra e |V| sotto.':''))
  }
  if(part==='product')return tell(full?'Il prodotto è '+fmt(s.p)+'. Conserva le frazioni per evitare errori di arrotondamento.':'Moltiplica fra loro tutti i numeratori e poi tutti i denominatori. Dividi i due risultati.');
  if(part==='pp')tell(full?'M = '+events.length+'. PP = '+fmt(s.p)+' elevato a −1/'+events.length+' ≈ '+fmt(s.pp)+'.':'Quante volte hai previsto un token? Conta anche la fine, escludi i simboli iniziali.')
}
function check(e){
  if(part==='counts'){
    const a=$('#joint').value.trim(),b=$('#total').value.trim();
    if(!/^\d+$/.test(a)||!/^\d+$/.test(b))return tell('Inserisci due conteggi interi, anche se uno è zero.','bad');
    if(+a!==e.joint||+b!==e.total){
      highlight=true;drawCorpus(e);
      if(+a===e.joint&&+b===model.rows.reduce((sum,row)=>sum+row.f,0))return tell('Il numeratore è giusto. Hai usato il totale delle frasi. Conta invece quante volte il contesto «'+e.key+'» ha un seguito, anche diverso da «'+e.w+'».','bad');
      if(+a===e.joint)return tell('Numeratore corretto. Per il denominatore conta tutte le volte che «'+e.key+'» ha un seguito, anche diverso da «'+e.w+'».','bad');
      return tell((+b===e.total?'Denominatore corretto. ':'')+'Per il numeratore conta solo i casi in cui «'+e.w+'» segue immediatamente «'+e.key+'».','bad')
    }
    if(!e.den){
      $('#feedback').className='notice bad';$('#feedback').innerHTML='Conteggi corretti. Qui la storia è assente: 0/0 è indefinito. Con Laplace puoi distribuire la massa fra gli esiti noti. <button id="useLaplace" class="outline">Prova Laplace</button>';
      $('#useLaplace').onclick=()=>{$('#method').value='1';state.lap=true;save();start()};return
    }
    part='prob';render();return
  }
  const score=LM.score(events),x=LM.parse($('#ans').value);
  if(part==='pp'&&Number($('#m').value)!==events.length)return tell('Riconta le predizioni: includi </s> una volta ed escludi gli inizi.','bad');
  const expected=part==='prob'?e.p:part==='product'?score.p:score.pp;
  if(part==='product'&&expected===0&&score.zero<0){
    return tell('Il prodotto è troppo piccolo per la precisione numerica. Prova con una frase più breve.','bad')
  }
  const tolerance=part==='product'?Math.min(.00051,expected*.005):Math.min(.00051,expected*.015);
  if(!Number.isFinite(x)||Math.abs(x-expected)>tolerance||(x===0&&expected!==0)||(part!=='pp'&&x>1)||(part==='pp'&&x<1))
    return tell(part==='pp'?'Controlla l’esponente negativo e usa i fattori senza arrotondarli.':part==='product'?'Ricontrolla il prodotto. Puoi usare una frazione esatta.':'Dividi il numeratore per il denominatore. Se il valore è molto piccolo usa una frazione.','bad');
  if(part==='prob'){
    if(!whole||e.p===0)part='end';
    else if(i+1<events.length){i++;part='counts';highlight=false}
    else part='product'
  }else if(part==='product')part='pp';
  else part='end';
  render()
}
function replaceCorpus(text){
  try{LM.train(text,state.n)}catch(err){$('#error').textContent=err.message;return}
  state.text=text;save();setMode()
}
$('#edit').onclick=()=>{$('#editor').hidden=false;$('#data').hidden=true;$('#edit').hidden=true;$('#corpus').value=state.text;$('#error').textContent='';$('#corpus').focus()};
$('#apply').onclick=()=>replaceCorpus($('#corpus').value);
$('#cancel').onclick=()=>replaceCorpus(state.text);
$('#original').onclick=()=>replaceCorpus(defaults);
$('#extra').onclick=()=>replaceCorpus(defaults+'\nIeri ho caldo');
$('#problem').oninput=e=>{
 const id=e.target.id;
 if(['h','w','s'].includes(id))state[id]=e.target.value;
 if(id==='order')state.n=Number(e.target.value);
 if(id==='method')state.lap=e.target.value==='1';
 save();start()
};
$('#problem').onsubmit=e=>e.preventDefault();
$('#steps').onkeydown=ev=>{if(ev.key==='Enter'&&ev.target.tagName==='INPUT'){ev.preventDefault();$('#verify')?.click()}};
$('#restart').onclick=start;
$('#cases').onclick=ev=>{
 const b=ev.target.closest('button[data-case]');if(!b)return;
 const example=b.dataset.case;
 if(whole){state.s=example;$('#s').value=example}
 else{
  [state.h,state.w]=example.split('|');
  $('#h').value=state.h;$('#w').value=state.w
 }
 save();start()
};
$('#help').onclick=()=>$('#guide').showModal();$('#close').onclick=()=>$('#guide').close();
window.addEventListener('hashchange',setMode);setMode();
