"use strict";
const LM = (() => {
  const START='<s>', END='</s>';
  const tokens=s=>s.normalize('NFC').toLowerCase().replace(/[.,!?;:…«»“”"]/gu,' ').trim().split(/\s+/u).filter(Boolean);
  function train(text,n){
    if(![2,3].includes(n))throw Error('Scegli bigrammi o trigrammi.');
    const vocab=new Set([END]), rows=[],counts=new Map();
    for(let line of text.split(/\r?\n/)){
      if(!line.trim())continue;
      let m=line.trim().match(/^(\d+)\s*[×x*]\s+(.+)$/u);
      const f=m?Number(m[1]):1;
      if(!Number.isSafeInteger(f)||f<1||f>100000)throw Error('Usa frequenze intere da 1 a 100.000.');
      const w=tokens(m?m[2]:line);
      if(!w.length||w.some(x=>x.includes('<')||x.includes('>')))throw Error('Inserisci parole senza marcatori. Il sito aggiunge inizio e fine.');
      if(rows.length>=100||w.length>120)throw Error('Usa al massimo 100 righe e 120 parole per riga.');
      const seq=[...Array(n-1).fill(START),...w,END];
      rows.push({seq,f});
      for(let i=n-1;i<seq.length;i++){
        const key=seq.slice(i-n+1,i).join(' '),word=seq[i];
        vocab.add(word);
        if(!counts.has(key))counts.set(key,{total:0,next:new Map()});
        const entry=counts.get(key);
        entry.total+=f;entry.next.set(word,(entry.next.get(word)||0)+f)
      }
    }
    if(!rows.length)throw Error('Scrivi almeno una frase nel corpus.');
    return {rows,vocab,counts,n}
  }
  function event(model,previous,w,smooth=false){
    const history=[...Array(model.n-1).fill(START),...previous].slice(1-model.n);
    const key=history.join(' '),entry=model.counts.get(key);
    const joint=entry?.next.get(w)||0,total=entry?.total||0;
    const num=joint+(smooth?1:0),den=total+(smooth?model.vocab.size:0);
    const oov=[...history,w].find(v=>v!==START&&!model.vocab.has(v));
    return {history,key,w,joint,total,num,den,oov,p:oov||!den?null:num/den}
  }
  function sentence(model,words,smooth=false){
    return [...words,END].map((w,i)=>event(model,words.slice(Math.max(0,i-model.n+1),i),w,smooth))
  }
  function parse(s){
    const x=s.trim().replaceAll(/\s/g,'').replaceAll(',','.');
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?:\/\d+)?$/.test(x))return NaN;
    const [a,b=1]=x.split('/').map(Number);
    return b>0?a/b:NaN
  }
  function score(events){
    if(events.some(e=>e.oov))return null;
    const zero=events.findIndex(e=>e.p===0);
    if(zero>=0)return {p:0,log:-Infinity,pp:Infinity,zero};
    if(events.some(e=>e.p===null))return null;
    const log=events.reduce((a,e)=>a+Math.log(e.p),0);
    return {p:events.reduce((a,e)=>a*e.p,1),log,pp:Math.exp(-log/events.length),zero}
  }
  return {START,END,tokens,train,event,sentence,parse,score};
})();
if(typeof module!=='undefined')module.exports=LM;
