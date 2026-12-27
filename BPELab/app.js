"use strict";
const $=s=>document.querySelector(s);
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const chips=(symbols,mask=new Set())=>'<span class="chips">'+symbols.map((x,i)=>'<span class="sym '+(mask.has(i)?'marked':'')+'">'+esc(x)+'</span>').join('')+'</span>';
const ruleText=([a,b])=>chips([a,b])+' → '+chips([a+b]);
const stage=$('#exercise'),corpus=$('#corpus'),word=$('#word'),k=$('#k');
const storage='nlp-bpe-session-1';
let session;
function save(){try{localStorage.setItem(storage,JSON.stringify(session))}catch{}}
function info(){
  const n=BPE.words(corpus.value).length;
  $('#size').textContent=n+(n===1?' parola':' parole')+' nel corpus';
  $('#issue').textContent='';
}
$('#guide').onclick=()=>$('#modal').showModal();
$('#close').onclick=()=>$('#modal').close();
$('#minus').onclick=()=>k.stepDown();
$('#plus').onclick=()=>k.stepUp();
$('#clear').onclick=()=>{corpus.value=word.value='';info();corpus.focus()};
$('#example').onclick=()=>{
  corpus.value='low low low low low lowest lowest newer newer newer newer newer newer wider wider wider new new';
  word.value='lower';k.value=8;info()
};
$('#form').oninput=info;
$('#form').onsubmit=event=>{
  event.preventDefault();
  const words=BPE.words(corpus.value),target=word.value.trim().normalize('NFC');
  const alphabet=new Set(words.join(''));
  const unknown=[...new Set([...target].filter(c=>!alphabet.has(c)))];
  let err='';
  if(!words.length)err='Inserisci almeno una parola nel corpus.';
  else if(/_/u.test(corpus.value+target))err='Il simbolo _ è riservato. Scrivi le parole senza il marcatore finale.';
  else if(new Set(words).size>100)err='Scegli al massimo 100 parole distinte.';
  else if(/\s/u.test(target))err='Inserisci una sola parola da tokenizzare.';
  else if(unknown.length)err='Caratteri assenti dal corpus: '+unknown.join(', ')+'. Scegli una parola che usi solo i caratteri presenti.';
  if(err){$('#issue').textContent=err;return}
  session={text:corpus.value,target,k:Number(k.value),rules:[],step:'words',draft:{}};
  render()
};
function setup(){
  $('#setup').hidden=false;stage.hidden=true;stage.replaceChildren();
  corpus.value=session.text;word.value=session.target;k.value=session.k;
  info();window.scrollTo(0,0)
}
function message(text,css='bad'){
  const output=$('#feedback');output.className='notice '+css;output.textContent=text;
}
function table(rows,pair=[]){
  return '<div class="scroll"><table><thead><tr><th>Parola</th><th>Freq.</th><th>Simboli attuali</th></tr></thead><tbody>'+
    rows.map(({word,weight,symbols})=>{
      const mask=new Set();
      for(let i=0;i<symbols.length-1;i++)if(symbols[i]===pair[0]&&symbols[i+1]===pair[1]){mask.add(i);mask.add(i+1)};
      return '<tr><td><code>'+esc(word)+'</code></td><td>'+weight+'</td><td>'+chips(symbols,mask)+'</td></tr>'
    }).join('')+'</tbody></table></div>'
}
function render(){
  save();
  const {step,rules,text,target}=session;
  $('#setup').hidden=true;stage.hidden=false;
  const initial=BPE.train(text),rows=BPE.replay(initial,rules),freq=BPE.pairs(rows);
  const alphabet=[...new Set(initial.flatMap(x=>x.symbols))];
  const vocab=[...new Set([...alphabet,...rules.map(x=>x.join(''))])];
  let before=initial;
  const history=rules.map(r=>{
    const n=BPE.pairs(before).get(r.join(' '));
    before=BPE.replay(before,[r]);
    return '<li>'+ruleText(r)+' <small>('+n+')</small></li>'
  }).join('');
  const title={words:'Frequenze delle parole',pairs:'Fusione '+(rules.length+1)+' di '+session.k,test:'Tokenizza la parola',result:'Riepilogo dell’esercizio'};
  stage.innerHTML='<div class="row heading"><h1>'+title[step]+'</h1><button id="edit" class="outline">Modifica corpus</button></div>'+
    '<div class="layout"><div class="card" id="sheet"></div><aside class="card"><h2>Regole apprese</h2>'+
    (history?'<ol class="history" aria-label="Fusioni e frequenze">'+history+'</ol>':'<p class="small">Qui vedrai le fusioni che scegli, in ordine.</p>')+
    (step==='words'?'':'<div class="split"><h3>Vocabolario · '+vocab.length+' simboli</h3>'+chips(vocab)+'</div>')+
    (target?'<div class="split"><h3>Parola da tokenizzare</h3><code>'+esc(target)+'</code></div>':'')+
    '<div class="split"><button id="back" class="link">← '+(rules.length?'Annulla ultima fusione':'Torna ai conteggi')+'</button></div></aside></div>';
  $('#edit').onclick=setup;
  $('#back').parentElement.hidden=step==='words';
  if(step==='result'&&target)$('#back').textContent='← Riprova la tokenizzazione';
  $('#back').onclick=()=>{
    if(step==='result'&&target)session.step='test';
    else if(rules.length){rules.pop();session.step='pairs'}
    else session.step='words';
    session.draft={};render()
  };
  if(step==='words')counts(rows,null);
  else if(step==='pairs')counts(rows,freq);
  else finish(rows);
  window.scrollTo(0,0)
}
function counts(rows,freq){
  const sheet=$('#sheet'),{text,draft,rules,target}=session;
  const keys=freq?[...new Set(rows.flatMap(({symbols:s})=>s.slice(1).map((b,i)=>s[i]+' '+b)))]:rows.map(x=>x.word);
  const expected=freq||new Map(rows.map(x=>[x.word,x.weight]));
  const max=expected.values().next().value;
  sheet.innerHTML=(freq?
    '<h2>Quale coppia unisci?</h2><p>Scegli la coppia con la frequenza più alta. Puoi contare tutte le coppie o verificare solo quella scelta.</p><div id="rows">'+table(rows)+'</div><h3>Frequenze delle coppie</h3><p class="small">Seleziona una coppia per evidenziarla nel corpus. Inserisci il conteggio nel campo accanto.</p>':
    '<h2>Quante volte compare ogni parola?</h2><p class="mono corpus">'+esc(text)+'</p><p>Inserisci la frequenza di ciascuna forma contando anche le ripetizioni.</p>')+
    '<div class="counts">'+keys.map((key,i)=>'<div>'+(freq?'<button class="pick" aria-pressed="false" id="pick'+i+'">'+chips(key.split(' '))+'</button>':'<label for="n'+i+'"><code>'+esc(key)+'</code></label>')+'<input type="number" min="1" placeholder="Freq." aria-label="Frequenza di '+esc(key)+'" id="n'+i+'" value="'+esc(draft[i]||'')+'"></div>').join('')+'</div>'+
    '<div id="selection" class="mono"></div><div id="feedback" role="status"></div>'+
    '<div class="footer"><button class="primary" id="next">'+(freq?'Conferma fusione →':'Verifica frequenze →')+'</button>'+
    (freq?'<button class="outline" id="verify">Verifica conteggi</button>':'')+'<button class="link" id="hint">Indizio</button><button class="link" id="reveal">Mostra conteggi</button></div>';
  let chosen=-1;
  function select(i){
    if(chosen>=0)$('#pick'+chosen).setAttribute('aria-pressed','false');
    chosen=i;$('#pick'+i).setAttribute('aria-pressed','true');
    const pair=keys[i].split(' ');
    $('#selection').innerHTML='Fusione scelta &nbsp; '+ruleText(pair);
    $('#feedback').textContent='';
    $('#rows').innerHTML=table(rows,pair)
  }
  keys.forEach((key,i)=>{
    const input=$('#n'+i);
    input.oninput=()=>{draft[i]=input.value;input.removeAttribute('aria-invalid');save()};
    if(freq){
      $('#pick'+i).onclick=()=>select(i);
      input.onfocus=()=>select(i)
    }
  });
  function verify(all){
    let errors=0,total=0;
    keys.forEach((key,i)=>{
      const inp=$('#n'+i),bad=(all||inp.value!=='')&&Number(inp.value)!==expected.get(key);
      total+=Number(inp.value);
      inp.setAttribute('aria-invalid',bad);if(bad)errors++
    });
    if(errors)message(freq?'Controlla i campi evidenziati ('+errors+'). Moltiplica le occorrenze per la frequenza della riga.':'Hai contato '+total+' occorrenze su '+BPE.words(text).length+'. Ricontrolla i campi evidenziati.');
    else if(all)message('Conteggi corretti. Seleziona una coppia con la frequenza massima.','ok');
    return !errors
  }
  if(freq)$('#verify').onclick=()=>verify(true);
  $('#hint').onclick=()=>{
    if(!freq)return message('Totale da raggiungere: '+BPE.words(text).length+'. Ogni parola va contata una volta per ogni sua apparizione.','hint');
    if(chosen<0)return message('Scegli una coppia per vedere come calcolarne la frequenza.','hint');
    const [a,b]=keys[chosen].split(' '),parts=[];
    for(const row of rows){
      const n=row.symbols.filter((s,i)=>s===a&&row.symbols[i+1]===b).length;
      if(n)parts.push(row.word+' ('+n+' × '+row.weight+')')
    }
    message('Somma i contributi di '+parts.join(' + ')+'.','hint')
  };
  $('#reveal').onclick=()=>{
    keys.forEach((key,i)=>{const input=$('#n'+i);draft[i]=input.value=expected.get(key);input.removeAttribute('aria-invalid')});
    const winners=[...expected].filter(([key,n])=>n===max).map(([key])=>key);
    message(freq?'Massimo '+max+'. '+(winners.length>1?'Puoi scegliere fra ':'Scegli ')+winners.join(', ')+'.':'Le frequenze sommano a '+BPE.words(text).length+'. Ora puoi passare alle coppie.','hint');save()
  };
  $('#next').onclick=()=>{
    if(!freq){if(verify(true)){session.step='pairs';session.draft={};render()}return}
    if(chosen<0)return message('Seleziona una coppia nella lista per unirla.');
    if(!verify(false))return;
    const key=keys[chosen],value=freq.get(key);
    if(!$('#n'+chosen).value)return message('Scrivi la frequenza della coppia che hai scelto.');
    if(value!==max)return message('La frequenza '+value+' è corretta, ma esiste una coppia più frequente. Riprova.');
    rules.push(key.split(' '));session.draft={};
    if(rules.length===session.k||!BPE.pairs(BPE.replay(rows,[rules.at(-1)])).size)session.step=target?'test':'result';
    render()
  }
}
function finish(rows){
  const {rules,target,step,draft}=session,sheet=$('#sheet');
  const stages=target?BPE.tokenize(target,rules):[];
  const trace='<h3>Applicazione delle regole</h3>'+stages.map((s,i)=>'<div class="trace"><span>'+(i?esc(rules[i-1].join(' + ')):'Inizio')+'</span>'+chips(s)+(i&&s.length===stages[i-1].length?'<small>Saltata</small>':'')+'</div>').join('');
  if(rules.length<session.k)sheet.innerHTML='<p class="notice hint">Non ci sono più coppie adiacenti. Hai eseguito '+rules.length+' fusioni sulle '+session.k+' richieste.</p>';
  if(step==='test'){
    sheet.innerHTML+='<h2>Come segmenti «'+esc(target)+'»?</h2><p>Applica le regole in ordine. Separa i token con spazi e includi il marcatore finale.</p>'+chips(stages[0])+
      '<label for="answer">La tua segmentazione</label><input id="answer" type="text" spellcheck="false" placeholder="Separa i simboli con uno spazio"><div id="feedback" role="status"></div><div class="footer"><button id="check" class="primary">Verifica</button><button id="solve" class="outline">Mostra passaggi</button></div><div id="trace"></div>';
    $('#answer').value=draft.ans||'';
    $('#answer').oninput=e=>{draft.ans=e.target.value;save()};
    $('#answer').onkeydown=e=>{if(e.key==='Enter')$('#check').click()};
    $('#check').onclick=()=>{
      let guess=$('#answer').value.normalize('NFC').trim().split(target.includes('|')?/\s+/u:/[\s|]+/u).filter(Boolean);
      if(guess.join('')!==target+'_')return message('Rileggendo i tuoi token devi ottenere '+target+'_. Controlla lettere e marcatore finale.');
      if(guess.join(' ')!==stages.at(-1).join(' '))return message('Le lettere sono giuste. Controlla in che ordine hai applicato le fusioni.');
      session.step='result';save();render()
    };
    $('#solve').onclick=()=>{$('#trace').innerHTML=trace}
  }else{
    sheet.innerHTML+='<h2>'+(target?'Segmentazione corretta':'Fusioni completate')+'</h2>';
    if(target)sheet.innerHTML+='<div class="notice ok">'+chips(stages.at(-1))+'</div>'+trace;
    sheet.innerHTML+='<h3>Corpus finale</h3>'+table(rows)+
    '<div class="footer"><button id="again" class="primary">Cambia corpus</button><button id="retry" class="outline">Rifai l’esercizio</button></div>';
    $('#again').onclick=setup;$('#retry').onclick=()=>{session.rules=[];session.draft={};session.step='words';render()}
  }
}
info();
try{session=JSON.parse(localStorage.getItem(storage));if(session?.step)render()}catch{session=null;stage.hidden=true;$('#setup').hidden=false}
