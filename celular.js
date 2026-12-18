import {CASAS,pino} from "./dados.js";
import {cartaNaTela,suaVez,limparTela} from "./efeitos.js";
import {fmt,custoResgate,limpo} from "./motor.js";
import {h,aviso,bipe,prefs} from "./util.js";
import {cartao} from "./carta.js";
import {VERSAO} from "./versao.js";

export function celular(raiz,fb,uid){
  let c=null,pub=null,online=true,saldoAntes=null,pendente=false,aba="inicio",lado="livres",vendo=null,vezAntes=null,enviado=0,trava=null;
  const acender=async()=>{try{if(prefs().acesa&&document.visibilityState==="visible"&&(!trava||trava.released))trava=await navigator.wakeLock.request("screen")}catch{}};
  document.addEventListener("visibilitychange",acender);acender();
  const enviar=q=>{if(!online)return aviso("Sem internet.");fb.push("pedidos/"+uid,q).catch(e=>aviso(e.message))};
  const bt=(t,q,at={})=>h("button",{onclick:()=>enviar(q),...at},t);
  const nomeRua=i=>CASAS[i].n;

  function render(){
    if(document.activeElement?.closest?.(".cel form")){pendente=true;return}
    pendente=false; // não apaga o que está sendo digitado
    const sair=h("button",{class:"sec",onclick:()=>fb.sair()},"Sair");
    if(!c||!pub)return raiz.replaceChildren(h("div",{class:"noite centro"},h("img",{class:"logo entrada",src:"logo.svg",alt:"Dono de Teresina"}),h("p",{},"Aguardando o tablet começar a partida."),sair));
    const eu=pub.jogadores?.[uid],vez=pub.vez===uid&&!pub.fim,outros=Object.entries(pub.jogadores||{}).filter(([u,j])=>u!==uid&&!j.fora);
    const props=limpo(c.props),div=c.dividas?.[0],of=c.oferta;
    const el=h("div",{class:"cel"},h("img",{class:"logo topo",src:"logo.svg",alt:"Dono de Teresina"}),
      h("div",{class:"box centro"},h("span",{html:eu?pino(eu.pino,eu.nome):""}),h("h2",{},eu?.nome||""),h("div",{class:"saldo"},fmt(c.saldo)),
        h("p",{},vez?"🎯 É a sua vez!":"Vez de "+(pub.jogadores?.[pub.vez]?.nome||"")),h("small",{},pub.msg||""),
        c.preso&&h("p",{},"Você está na Cadeia."),c.habeas?h("p",{},"Habeas Corpus: "+c.habeas):null));
    // jogar os dados e encerrar a vez pelo celular
    if(vez){
      const jogada=(tipo,t,off)=>h("button",{class:"largo grande",disabled:off,onclick:e=>{e.target.disabled=true;enviar({tipo,n:pub.n||0})}},t);
      const dados=Object.values(pub.dados||{}),casaAtual=CASAS[c.pos||0].n;
      el.append(h("div",{class:"box centro"},dados[0]?h("div",{},dados.map(d=>h("span",{class:"dado"},"⚀⚁⚂⚃⚄⚅"[d-1]))):null,h("p",{},"Você está em ",h("b",{},casaAtual)),
        c.fase==="rolar"?jogada("rolar","🎲 Jogar os dados",!!pub.devendo):c.fase==="carta"?h("p",{},"🃏 Toque na tela para virar a carta."):c.fase==="agir"?(pub.extra?jogada("rolar","🎲 Dupla! Jogar os dados",!!pub.devendo):jogada("encerrar","Encerrar a vez",!!pub.devendo)):null,
        pub.devendo?h("small",{},"Aguardando pagamento."):null));
    }
    if(pub.fim)el.append(h("div",{class:"box"},h("h2",{},"Fim de jogo"),pub.fim.map((r,i)=>h("p",{},`${i+1}º ${r.nome}: ${fmt(r.total)}`))));
    if(pub.desfazer&&!vez)el.append(h("div",{class:"box"},h("p",{},"Desfazer a última jogada no tablet?"),bt("Confirmar",{tipo:"confirma"})));
    if(div)el.append(h("div",{class:"box"},h("h3",{},"Pagamento: "+fmt(div.v)),h("p",{},div.motivo+(div.para?" → "+(pub.jogadores[div.para]?.nome||""):" → banco")),
      bt("Pagar (Pix)",{tipo:"pagar"},{disabled:c.saldo<div.v}),
      c.saldo<div.v&&h("p",{},"Venda casas, hipoteque ou negocie na sua vez. Se não der:"),
      c.saldo<div.v&&h("button",{class:"sec",onclick:()=>confirm("Declarar falência? O jogo termina.")&&enviar({tipo:"falir"})},"Declarar falência")));
    if(vez&&c.fase==="comprar")el.append(h("div",{class:"box"},h("h3",{},nomeRua(c.pos)+" está à venda"),h("div",{class:"slot"},cartao(c.pos)),bt("Comprar por "+fmt(CASAS[c.pos].preco),{tipo:"comprar"},{disabled:c.saldo<CASAS[c.pos].preco}),bt("Não comprar",{tipo:"passar"},{class:"sec"})));
    if(vez&&c.preso&&c.habeas&&c.fase==="rolar")el.append(bt("Usar Habeas Corpus",{tipo:"habeas"}));
    if(vez&&c.preso&&c.fase==="rolar"&&c.saldo>=(c.fianca??50))el.append(bt("Pagar a fiança agora ("+fmt((c.fianca??50))+")",{tipo:"fianca"}));
    if(of){
      const txt=(l,v,hc)=>[...(l||[]).map(nomeRua),v?fmt(v):null,hc?"Habeas Corpus":null].filter(Boolean).join(", ")||"nada";
      el.append(h("div",{class:"box"},h("h3",{},"Proposta de "+(pub.jogadores[of.de]?.nome||"")),h("p",{},"Você recebe: "+txt(of.dou,of.pago,of.hc)),h("p",{},"Você entrega: "+txt(of.quero,of.peco)),
        bt("Aceitar",{tipo:"responder",aceito:true}),bt("Recusar",{tipo:"responder",aceito:false},{class:"sec"})));
    }

    const paginas={inicio:h("div"),ativos:h("div"),pix:h("div"),negocios:h("div")};
    const acoes=(i,p)=>{const k=CASAS[i],n=p.casas||0;return h("div",{class:"acoes"},
      k.t==="rua"&&bt("Construir",{tipo:"construir",i},{disabled:!vez}),n?bt("Vender casa",{tipo:"vender",i},{class:"sec"}):null,
      p.hip?bt("Resgatar",{tipo:"resgatar",i},{disabled:!vez}):bt("Hipotecar",{tipo:"hipotecar",i},{class:"sec"}))};
    const minha=([i,p])=>{const n=p.casas||0;return h("div",{class:"slot"},cartao(i,n===5?"Hotel":n?n+" casa(s)":p.hip?"Hipotecada":"Toque para virar"),acoes(i,p))};
    // Ativos: o que o banco ainda tem e o que é meu (sem revelar os donos)
    const vendidas=new Set(Object.values(pub.vendidas||{}).map(String));
    const livres=CASAS.map((k,i)=>String(i)).filter(i=>(CASAS[i].t==="rua"||CASAS[i].t==="emp")&&!vendidas.has(i)&&!props[i]);
    const livre=i=>{const k=CASAS[i];return h("div",{},
      h("button",{class:"linha-ativo",style:"--c:"+(k.cor||"#27408b"),onclick:()=>{vendo=vendo===i?null:i;render()}},h("span",{},k.n+(k.t==="emp"?" (ação)":"")),h("b",{},fmt(k.preco))),
      vendo===i?h("div",{class:"slot"},cartao(i)):null)};
    const qtd=Object.keys(props).length;
    const chave=(v,t)=>h("button",{class:lado===v?"":"sec",onclick:()=>{lado=v;render()}},t);
    paginas.ativos.append(h("div",{class:"chaves"},chave("livres","Disponíveis ("+livres.length+")"),chave("meus","Meus ("+qtd+")")),
      lado==="livres"?h("div",{},livres.length?livres.map(livre):h("div",{class:"box"},"O banco não tem mais nada à venda."))
      :qtd?h("div",{class:"baralho"},Object.entries(props).map(minha)):h("div",{class:"box"},"Você ainda não tem ativos."));
    paginas.inicio.append(h("div",{class:"box"},h("h3",{},"Extrato"),(c.hist||[]).length?(c.hist||[]).map(x=>h("p",{class:"lanc "+(x.v>0?"mais":"menos")},h("span",{},x.motivo),h("b",{},(x.v>0?"+ ":"− ")+fmt(Math.abs(x.v))))):h("p",{},"Sem movimentação ainda.")),sair,h("p",{class:"centro"},"Versão "+VERSAO));

    // propriedades dos bots são públicas (eles não têm celular); as dos outros jogadores continuam secretas
    const botsPub=Object.values(pub.bots||{}).filter(b=>!b.fora),donoBot={};
    botsPub.forEach(b=>Object.keys(limpo(b.props)).forEach(i=>donoBot[i]=b.nome));
    const soNaVez=t=>h("div",{class:"box"},t+" só na sua vez.");
    if(vez&&outros.length){
      const sel=()=>h("select",{},outros.map(([u,j])=>h("option",{value:u},j.nome)));
      const num=t=>{const e=h("input",{type:"text",inputmode:"numeric",placeholder:t,autocomplete:"off"});e.oninput=()=>{const d=e.value.replace(/\D/g,"").slice(0,9);e.value=d?(+d).toLocaleString("pt-BR"):""};return e};
      const mil=e=>{const v=+e.value.replace(/\D/g,"");return v%1000?null:v/1000};
      const errado=()=>aviso("Use valores de mil em mil. Ex.: 50.000");
      const para=sel(),valor=num("Valor em R$ (ex.: 50.000)");
      paginas.pix.append(h("form",{class:"box",onsubmit:e=>{e.preventDefault();document.activeElement.blur();if(!mil(valor))return errado();enviar({tipo:"transferir",para:para.value,v:mil(valor)})}},h("h3",{},"Fazer um Pix"),"Para",para,valor,h("button",{class:"largo"},"Enviar Pix")));
      const com=sel(),pago=num("Eu pago em R$"),peco=num("Eu peço em R$"),hc=h("input",{type:"checkbox"});
      const marcar=ids=>ids.map(i=>({i,c:h("input",{type:"checkbox"})}));
      const dou=marcar(Object.keys(props)),quero=marcar(CASAS.map((k,i)=>i).filter(i=>(CASAS[i].t==="rua"||CASAS[i].t==="emp")&&!props[i]).map(String));
      const lista=l=>l.map(x=>h("label",{},x.c,nomeRua(x.i),donoBot[x.i]?h("small",{}," · "+donoBot[x.i]):"")),marcados=l=>l.filter(x=>x.c.checked).map(x=>x.i);
      paginas.negocios.append(h("form",{class:"box",onsubmit:e=>{e.preventDefault();document.activeElement.blur();if(mil(pago)===null||mil(peco)===null)return errado();enviar({tipo:"propor",para:com.value,dou:marcados(dou),quero:marcados(quero),pago:mil(pago),peco:mil(peco),hc:hc.checked});aviso("Proposta enviada.")}},
        h("h3",{},"Propor negócio"),"Com quem",com,h("h3",{},"Eu entrego"),lista(dou),c.habeas?h("label",{},hc,"Meu Habeas Corpus"):null,pago,h("h3",{},"Eu quero"),h("small",{},"Pergunte na mesa quem é o dono."),h("details",{},h("summary",{},"Escolher propriedades"),lista(quero)),peco,h("button",{class:"largo"},"Enviar proposta")));
    }else{paginas.pix.append(soNaVez("Pix"));paginas.negocios.append(soNaVez("Trocas, compras e vendas"))}
    if(botsPub.length)paginas.negocios.append(...botsPub.map(b=>{const ps=Object.entries(limpo(b.props));
      return h("div",{class:"box"},h("h3",{},"🤖 "+b.nome.replace(" 🤖","")),ps.length?ps.map(([i,x])=>h("div",{},h("button",{class:"linha-bot",style:"--c:"+(CASAS[i].cor||"#27408b"),onclick:()=>{vendo=vendo===i?null:i;render()}},h("span",{},CASAS[i].n),h("small",{},(x.hip?"hipotecada":"")+(x.casas?(x.hip?" · ":"")+(x.casas>=5?"hotel":x.casas+(x.casas>1?" casas":" casa")):""))),vendo===i?h("div",{class:"slot"},cartao(i)):null)):h("p",{},"Ainda sem propriedades."))}));
    const abas=h("nav",{class:"abas"},[["inicio","🏠","Início"],["ativos","🃏","Ativos"],["pix","💸","Pix"],["negocios","🤝","Negócios"]].map(([k,ic,t])=>h("button",{class:aba===k?"ativa":"",onclick:()=>{aba=k;document.activeElement.blur();pendente=false;render()}},h("span",{},ic),t)));
    el.append(paginas[aba],abas);
    const abertos=[...raiz.querySelectorAll("details[open]>summary")].map(x=>x.textContent);
    el.querySelectorAll("details").forEach(d=>d.open=abertos.includes(d.firstChild.textContent));
    raiz.replaceChildren(el);
  }
  const solta=()=>setTimeout(()=>pendente&&render());
  raiz.addEventListener("focusout",solta);
  render();
  return [
    ()=>raiz.removeEventListener("focusout",solta),
    ()=>{limparTela();document.removeEventListener("visibilitychange",acender);trava?.release()},
    fb.ouvir("carteiras/"+uid,v=>{c=v;if(v&&saldoAntes!==null&&v.saldo!==saldoAntes){bipe();navigator.vibrate?.(120)}saldoAntes=v?.saldo??null;render()}),
    fb.ouvir("publico",v=>{
      pub=v;render();
      const vezAgora=v&&!v.fim?v.vez:null;
      if(vezAgora===uid&&vezAntes!==uid)suaVez();
      vezAntes=vezAgora;
      cartaNaTela(v&&v.carta&&v.carta.por===uid?v.carta:null,()=>enviar({tipo:"virar"}));
    }),
    fb.ouvir("players/"+uid,p=>{if(!p?.ativo)fb.sair()}),
    fb.ouvir(".info/connected",v=>{online=!!v})
  ];
}
