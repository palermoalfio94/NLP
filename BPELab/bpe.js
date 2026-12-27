"use strict";
const BPE = (() => {
  function words(text) {
    return text.normalize('NFC').trim().split(/\s+/u).filter(Boolean);
  }
  function train(text) {
    const counts = new Map();
    for (const word of words(text)) counts.set(word,(counts.get(word)||0)+1);
    return Array.from(counts,([word,weight])=>({word,weight,symbols:[...word,'_']}));
  }
  function merge(symbols,[left,right]) {
    const next=[];
    for (let i=0;i<symbols.length;i++) {
      if (symbols[i]===left && symbols[i+1]===right) {
        next.push(left+right);
        i++;
      } else next.push(symbols[i]);
    }
    return next;
  }
  function replay(initial,rules) {
    return rules.reduce((rows,rule)=>rows.map(row=>({...row,symbols:merge(row.symbols,rule)})),initial);
  }
  function pairs(rows) {
    const counts=new Map();
    for(const {symbols,weight} of rows){
      for(let i=1;i<symbols.length;i++){
        const pair=symbols[i-1]+' '+symbols[i];
        counts.set(pair,(counts.get(pair)||0)+weight);
      }
    }
    return new Map([...counts].sort((a,b)=>b[1]-a[1]));
  }
  function tokenize(word,rules) {
    const stages=[[...word,'_']];
    for(const rule of rules) stages.push(merge(stages.at(-1),rule));
    return stages;
  }
  return {words,train,merge,replay,pairs,tokenize};
})();
if(typeof module!=='undefined')module.exports=BPE;
