"use strict";
// Ogni tentativo resta nel browser. Il worker isola la regex dalla UI.
function startEngine() {
  const script = new Blob([String.raw`
    const base = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
    async function init(source) {
      importScripts(base + "pyodide.js");
      const py = await loadPyodide({indexURL:base});
      py.runPython(source);
      const answer = py.globals.get("answer");
      onmessage = ({data:{id, message}}) => {
        try {
          postMessage({id, result:JSON.parse(answer(message))});
        } catch (error) {
          postMessage({id, result:{error:"Controlla il pattern e la sostituzione."}});
        }
      };
      postMessage({ready:true});
    }
    onmessage = event => init(event.data).catch(err => {
      console.error(err);
      postMessage({failed:true});
    });
  `], {type:'text/javascript'});
  const url = URL.createObjectURL(script);
  const worker = new Worker(url);
  URL.revokeObjectURL(url);
  const pending = new Map();
  let sequence = 0;
  let timeout;
  function stop(message) {
    clearTimeout(timeout);
    worker.terminate();
    for (const resolve of pending.values()) resolve({error:message});
    pending.clear();
    engine = null;
  }
  const ready = new Promise((resolve,reject) => {
    const limit = setTimeout(()=>failed(),45000);
    function failed(){
      clearTimeout(limit);
      stop("Caricamento non riuscito.");
      reject(Error("Python non disponibile"));
    }
    worker.onerror=failed;
    worker.onmessage=({data})=>{
      if(data.failed)return failed();
      if(data.ready){
        clearTimeout(limit);
        resolve();
        return;
      }
      pending.get(data.id)?.(data.result);
      pending.delete(data.id);
      if(!pending.size)clearTimeout(timeout);
    };
    worker.postMessage(pythonSource);
  });
  return async (path,params) => {
    await ready;
    return new Promise(resolve=>{
      const id=++sequence;
      if(!pending.size)timeout=setTimeout(()=>stop("La regex richiede troppo tempo. Semplifica le ripetizioni e riprova."),2500);
      pending.set(id,resolve);
      worker.postMessage({id,message:JSON.stringify([path,params])});
    });
  };
}
let engine=null;
function request(path,params={}){
  if(!engine)engine=startEngine();
  return engine(path,params)
}
