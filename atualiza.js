import {VERSAO} from "./versao.js";
import {h} from "./util.js";
const ARQUIVOS=["./","index.html","estilo.css","app.js","util.js","dados.js","motor.js","arte.js","carta.js","efeitos.js","tablet.js","celular.js","bot.js","conquistas.js","versao.js","atualiza.js","manifest.json","sw.js","fundo.svg","metalica.svg","logo.svg"];
async function aplicarAtualizacao(e){
  e.target.disabled=true;e.target.textContent="Atualizando…";
  try{
    await Promise.all(ARQUIVOS.map(a=>fetch(a,{cache:"reload"}).then(r=>{if(!r.ok)throw 0})));
    for(const c of await caches.keys())await caches.delete(c);
    location.reload();
  }catch{e.target.disabled=false;e.target.textContent="Não deu. Toque para tentar de novo"}
}
async function verificar(){
  try{
    const r=await fetch("versao.json?t="+Date.now(),{cache:"no-store"});
    if(!r.ok)return;
    const {versao}=await r.json(),botao=document.getElementById("atualizar");
    if(versao!==VERSAO&&!botao)document.body.append(h("button",{id:"atualizar",onclick:aplicarAtualizacao},"🔄 Atualização "+versao+" disponível. Atualizar"));
  }catch{}
}
verificar();
setInterval(verificar,5*60*1000);
document.addEventListener("visibilitychange",()=>document.visibilityState==="visible"&&verificar());
