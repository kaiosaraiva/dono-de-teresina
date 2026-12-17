import {CASAS,PINOS} from "./dados.js";
import {fmt,custoResgate,limpo} from "./motor.js";
import {h,aviso,bipe} from "./util.js";

export function celular(raiz,fb,uid){
  let c=null,pub=null,online=true,saldoAntes=null,pendente=false;
  const enviar=q=>{if(!online)return aviso("Sem internet.");fb.push("pedidos/"+uid,q).catch(e=>aviso(e.message))};
  const bt=(t,q,at={})=>h("button",{onclick:()=>enviar(q),...at},t);
  const nomeRua=i=>CASAS[i].n;

  function render(){
    if(document.activeElement?.closest?.(".cel form")){pendente=true;return}
    pendente=false; // não apaga o que está sendo digitado
    const sair=h("button",{class:"sec",onclick:()=>fb.sair()},"Sair");
    if(!c||!pub)return raiz.replaceChildren(h("div",{class:"noite centro"},h("h1",{},"Dono de Teresina"),h("p",{},"Aguardando o tablet começar a partida."),sair));
    const eu=pub.jogadores?.[uid],vez=pub.vez===uid&&!pub.fim,outros=Object.entries(pub.jogadores||{}).filter(([u,j])=>u!==uid&&!j.fora);
    const props=limpo(c.props),div=c.dividas?.[0],of=c.oferta;
    const el=h("div",{class:"cel"},
      h("div",{class:"box centro"},h("span",{html:eu?PINOS[eu.pino].s:""}),h("h2",{},eu?.nome||""),h("div",{class:"saldo"},fmt(c.saldo)),
        h("p",{},vez?"🎯 É a sua vez!":"Vez de "+(pub.jogadores?.[pub.vez]?.nome||"")),h("small",{},pub.msg||""),
        c.preso&&h("p",{},"Você está na Cadeia."),c.habeas?h("p",{},"Habeas Corpus: "+c.habeas):null));
    if(pub.fim)el.append(h("div",{class:"box"},h("h2",{},"Fim de jogo"),pub.fim.map((r,i)=>h("p",{},`${i+1}º ${r.nome}: ${fmt(r.total)}`))));
    if(pub.desfazer&&!vez)el.append(h("div",{class:"box"},h("p",{},"Desfazer a última jogada no tablet?"),bt("Confirmar",{tipo:"confirma"})));
    if(div)el.append(h("div",{class:"box"},h("h3",{},"Pagamento: "+fmt(div.v)),h("p",{},div.motivo+(div.para?" → "+(pub.jogadores[div.para]?.nome||""):" → banco")),
      bt("Pagar (Pix)",{tipo:"pagar"},{disabled:c.saldo<div.v}),
      c.saldo<div.v&&h("p",{},"Venda casas, hipoteque ou negocie na sua vez. Se não der:"),
      c.saldo<div.v&&h("button",{class:"sec",onclick:()=>confirm("Declarar falência? O jogo termina.")&&enviar({tipo:"falir"})},"Declarar falência")));
    if(vez&&c.fase==="comprar")el.append(h("div",{class:"box"},h("h3",{},nomeRua(c.pos)+" está à venda"),bt("Comprar por "+fmt(CASAS[c.pos].preco),{tipo:"comprar"},{disabled:c.saldo<CASAS[c.pos].preco}),bt("Não comprar",{tipo:"passar"},{class:"sec"})));
    if(vez&&c.preso&&c.habeas&&c.fase==="rolar")el.append(bt("Usar Habeas Corpus",{tipo:"habeas"}));
    if(of){
      const txt=(l,v,hc)=>[...(l||[]).map(nomeRua),v?fmt(v):null,hc?"Habeas Corpus":null].filter(Boolean).join(", ")||"nada";
      el.append(h("div",{class:"box"},h("h3",{},"Proposta de "+(pub.jogadores[of.de]?.nome||"")),h("p",{},"Você recebe: "+txt(of.dou,of.pago,of.hc)),h("p",{},"Você entrega: "+txt(of.quero,of.peco)),
        bt("Aceitar",{tipo:"responder",aceito:true}),bt("Recusar",{tipo:"responder",aceito:false},{class:"sec"})));
    }

    el.append(h("div",{class:"box"},h("h3",{},"Minhas propriedades"),Object.keys(props).length?Object.entries(props).map(([i,p])=>{
      const k=CASAS[i],n=p.casas||0;
      return h("details",{class:"item",style:"border-color:"+(k.cor||"#4a6fd0")},h("summary",{},k.n+(n?(n===5?" · hotel":" · "+n+" casa(s)"):"")+(p.hip?" · hipotecada":"")),
        h("p",{},k.t==="emp"?`Lucro: soma dos dados × ${fmt(k.mult)}`:`Aluguel: ${k.alug.map(fmt).join(" / ")} (sem casa, 1 a 4 casas, hotel). Casa: ${fmt(k.casa)}`),
        h("p",{},"Hipoteca: "+fmt(k.hip)+" · Resgate: "+fmt(custoResgate(i))),
        k.t==="rua"&&bt("Construir",{tipo:"construir",i},{disabled:!vez}),n?bt("Vender 1 (metade do valor)",{tipo:"vender",i},{class:"sec"}):null,
        p.hip?bt("Resgatar",{tipo:"resgatar",i},{disabled:!vez}):bt("Hipotecar",{tipo:"hipotecar",i},{class:"sec"}));
    }):h("p",{},"Nenhuma ainda.")));

    if(vez&&outros.length){
      const sel=()=>h("select",{},outros.map(([u,j])=>h("option",{value:u},j.nome)));
      // digita o valor cheio em reais; mostra ao lado como ficou
      const num=t=>{const e=h("input",{type:"text",inputmode:"numeric",placeholder:t,autocomplete:"off"});e.oninput=()=>{const d=e.value.replace(/\D/g,"").slice(0,9);e.value=d?(+d).toLocaleString("pt-BR"):""};return e};
      const mil=e=>{const v=+e.value.replace(/\D/g,"");return v%1000?null:v/1000};
      const errado=()=>aviso("Use valores de mil em mil. Ex.: 50.000");
      const para=sel(),valor=num("Valor em R$ (ex.: 50.000)");
      el.append(h("form",{class:"box",onsubmit:e=>{e.preventDefault();document.activeElement.blur();if(!mil(valor))return errado();enviar({tipo:"transferir",para:para.value,v:mil(valor)})}},h("h3",{},"Fazer um Pix"),para,valor,h("button",{},"Enviar")));
      const com=sel(),pago=num("Eu pago em R$"),peco=num("Eu peço em R$"),hc=h("input",{type:"checkbox"});
      const marcar=ids=>ids.map(i=>({i,c:h("input",{type:"checkbox"})}));
      const dou=marcar(Object.keys(props)),quero=marcar(CASAS.map((k,i)=>i).filter(i=>(CASAS[i].t==="rua"||CASAS[i].t==="emp")&&!props[i]).map(String));
      const lista=l=>l.map(x=>h("label",{},x.c,nomeRua(x.i))),marcados=l=>l.filter(x=>x.c.checked).map(x=>x.i);
      el.append(h("details",{class:"box"},h("summary",{},"Propor troca, compra ou venda"),h("form",{onsubmit:e=>{e.preventDefault();document.activeElement.blur();if(mil(pago)===null||mil(peco)===null)return errado();enviar({tipo:"propor",para:com.value,dou:marcados(dou),quero:marcados(quero),pago:mil(pago),peco:mil(peco),hc:hc.checked});aviso("Proposta enviada.")}},
        "Com quem",com,h("h3",{},"Eu entrego"),lista(dou),c.habeas?h("label",{},hc,"Meu Habeas Corpus"):null,pago,h("h3",{},"Eu quero"),h("small",{},"Pergunte na mesa quem é o dono."),h("details",{},h("summary",{},"Escolher propriedades"),lista(quero)),peco,h("button",{},"Enviar proposta"))));
    }
    el.append(h("div",{class:"box"},h("h3",{},"Histórico"),(c.hist||[]).map(x=>h("p",{},(x.v>0?"+ ":"− ")+fmt(Math.abs(x.v))+" · "+x.motivo))),sair);
    const abertos=[...raiz.querySelectorAll("details[open]>summary")].map(x=>x.textContent);
    el.querySelectorAll("details").forEach(d=>d.open=abertos.includes(d.firstChild.textContent));
    raiz.replaceChildren(el);
  }
  const solta=()=>setTimeout(()=>pendente&&render());
  raiz.addEventListener("focusout",solta);
  render();
  return [
    ()=>raiz.removeEventListener("focusout",solta),
    fb.ouvir("carteiras/"+uid,v=>{c=v;if(v&&saldoAntes!==null&&v.saldo!==saldoAntes){bipe();navigator.vibrate?.(120)}saldoAntes=v?.saldo??null;render()}),
    fb.ouvir("publico",v=>{pub=v;render()}),
    fb.ouvir("players/"+uid,p=>{if(!p?.ativo)fb.sair()}),
    fb.ouvir(".info/connected",v=>{online=!!v})
  ];
}
