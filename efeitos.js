import {h,bipe,prefs} from "./util.js";
import {fmt} from "./motor.js";
let caixa=null,chave=null,dispensada=null;
// carta de Sorte ou Revés: sai virada; um toque em qualquer lugar vira (nos dois aparelhos)
export function cartaNaTela(c,virar,auto){
  if(!c||c.n===dispensada){if(!c){caixa?.remove();caixa=chave=null}return}
  if(chave!==c.n){
    caixa?.remove();chave=c.n;
    caixa=h("div",{class:"sobre"},h("div",{class:"cartasr"},h("div",{class:"lado-sr costas"},h("b",{},"SORTE"),h("span",{},"?"),h("b",{},"REVÉS")),h("div",{class:"lado-sr aberta"})),h("p",{class:"dica"}));
    document.body.append(caixa);
  }
  const carta=caixa.firstChild,frente=carta.lastChild,dica=caixa.lastChild,minha=caixa;
  if(c.aberta){
    const tipo=c.tipo==="reves"?"REVÉS":c.tipo==="sorte"?"SORTE":"SORTE OU REVÉS";
    frente.className="lado-sr aberta "+c.tipo;
    frente.replaceChildren(h("b",{},tipo),h("span",{},c.tipo==="reves"?"👎":c.tipo==="sorte"?"👍":"👍👎"),h("p",{},c.texto),c.v?h("b",{class:"valor"},fmt(c.v)):"");
    if(!carta.classList.contains("virada")){bipe();requestAnimationFrame(()=>requestAnimationFrame(()=>carta.classList.add("virada")))}
    dica.textContent="Toque para fechar";
    const desde=Date.now();
    if(auto&&!carta.dataset.auto){carta.dataset.auto=1;setTimeout(()=>{if(caixa===minha){dispensada=c.n;minha.remove();caixa=chave=null}},3200)}
    minha.onclick=()=>{if(Date.now()-desde<700)return;dispensada=c.n;minha.remove();caixa=chave=null};
  }else{
    carta.classList.remove("virada");dica.textContent="Toque em qualquer lugar para virar";
    let tocou=0;
    minha.onclick=()=>{if(Date.now()-tocou<2000)return;tocou=Date.now();virar()};
  }
}
let ultimo=null,sumir;
export function anunciarNaTela(a){
  if(!a)return;
  if(ultimo===null){ultimo=a.id;return} // não repete o que já passou ao abrir
  if(a.id===ultimo)return;
  ultimo=a.id;document.querySelector(".anuncio")?.remove();
  const e=h("div",{class:"anuncio"},(a.textos||[]).map(t=>h("p",{},t)));
  document.body.append(e);clearTimeout(sumir);sumir=setTimeout(()=>e.remove(),4500);
}
export const iniciarAnuncios=a=>{ultimo=a?.id??-1};
export function limparTela(){caixa?.remove();caixa=chave=dispensada=null;document.querySelector(".anuncio")?.remove()}

// sua vez: toque duplo, vibração e faixa grande
export function suaVez(){
  if(prefs().som){bipe();setTimeout(bipe,220);setTimeout(bipe,440)}
  navigator.vibrate?.([300,120,300]);
  const e=h("div",{class:"anuncio vez"},h("p",{},"🎯 Sua vez!"));
  document.body.append(e);setTimeout(()=>e.remove(),2500);
}
