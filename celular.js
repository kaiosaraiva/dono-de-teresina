import {CASAS,pino} from "./dados.js";
import {cartaNaTela,suaVez,limparTela} from "./efeitos.js";
import {CONQ} from "./conquistas.js";
import {fmt,custoResgate,limpo} from "./motor.js";
import {h,aviso,bipe,prefs} from "./util.js";
import {cartao} from "./carta.js";
import {VERSAO} from "./versao.js";

// grupos de propriedades: cores em ordem do tabuleiro, empresas por último
const NOMES_COR={"#3c9a4a":"Verde","#c93030":"Vermelho","#2c7fd0":"Azul","#d6559a":"Rosa","#8a4fc4":"Roxo","#178f82":"Turquesa","#e2761b":"Laranja","#c9a20d":"Amarelo"};
const TOTAL={};CASAS.forEach(k=>{if(k.t==="rua"||k.t==="emp"){const g=k.t==="emp"?"emp":k.cor;TOTAL[g]=(TOTAL[g]||0)+1}});
const ORDEM_G=[...Object.keys(TOTAL).filter(k=>k!=="emp"),"emp"];
const chaveG=i=>CASAS[i].t==="emp"?"emp":CASAS[i].cor;
const agrupar=ids=>ORDEM_G.map(g=>({g,nome:g==="emp"?"Empresas":NOMES_COR[g]||"Grupo",cor:g==="emp"?"#27408b":g,total:TOTAL[g],ids:ids.map(Number).filter(i=>chaveG(i)===g).sort((a,b)=>a-b).map(String)})).filter(x=>x.ids.length);
const corDe=i=>CASAS[i].cor||"#27408b";
const estadoDe=x=>x?(x.hip?"hipotecada":x.casas?(x.casas>=5?"hotel":x.casas+(x.casas>1?" casas":" casa")):""):"";

const novoNeg=()=>({com:"",dou:[],quero:[],pago:"",peco:"",hc:false});
export function celular(raiz,fb,uid){
  let c=null,pub=null,pens=null,perfil=null,resVisto=undefined,tinhaDiv=false,contra=false,online=true,saldoAntes=null,pendente=false,aba="inicio",lado="livres",vendo=null,vendoN=null,neg=novoNeg(),cneg=null,ofKey="",vezAntes=null,enviado=0,trava=null;
  const acender=async()=>{try{if(prefs().acesa&&document.visibilityState==="visible"&&(!trava||trava.released))trava=await navigator.wakeLock.request("screen")}catch{}};
  document.addEventListener("visibilitychange",acender);acender();
  const enviar=q=>{if(!online)return aviso("Sem internet.");fb.push("pedidos/"+uid,q).catch(e=>aviso(e.message))};
  const bt=(t,q,at={})=>h("button",{onclick:()=>enviar(q),...at},t);
  const nomeRua=i=>CASAS[i].n;

  const num=t=>{const e=h("input",{type:"text",inputmode:"numeric",placeholder:t,autocomplete:"off"});e.oninput=()=>{const d=e.value.replace(/\D/g,"").slice(0,9);e.value=d?(+d).toLocaleString("pt-BR"):""};return e};
  const mil=e=>{const v=+e.value.replace(/\D/g,"");return v%1000?null:v/1000};
  const errado=()=>aviso("Use valores de mil em mil. Ex.: 50.000");
  const reais=k=>k?(k*1000).toLocaleString("pt-BR"):"";
  const lerOculto=()=>{try{return localStorage.getItem("saldoOculto")==="1"}catch{return false}};
  const gravaOculto=v=>{try{localStorage.setItem("saldoOculto",v?"1":"0")}catch{}};
  const estat=()=>{const e=perfil?.stats||{},jg=e.jogos||0,v=e.vitorias||0;
    const li=(t,x)=>h("p",{class:"lanc"},h("span",{},t),h("b",{},x));
    return h("div",{class:"box"},h("h3",{},"📊 Suas estatísticas"),li("Partidas jogadas",jg),li("Vitórias","🏆 "+v),li("Aproveitamento",jg?Math.round(100*v/jg)+"%":"—"),li("Melhor sequência de vitórias",e.melhorSeq||0),
      li("Maior patrimônio em uma partida",e.picoMax?fmt(e.picoMax):"—"),li("Mais propriedades de uma vez",e.maxProps||0),li("Mais empresas de uma vez",e.maxEmp||0),li("Falências ou desistências",e.falencias||0),conquistas(e))};
  const conquistas=e=>{const got=CONQ.filter(c=>e.conq?.[c.id]||c.ok(e)).length;
    return h("div",{class:"conqs"},h("h3",{},"🏅 Conquistas ("+got+"/"+CONQ.length+")"),CONQ.map(c=>{const d=e.conq?.[c.id],on=!!d||c.ok(e);
      return h("div",{class:"conq"+(on?" on":"")},h("span",{class:"ic"},on?c.ic:"🔒"),h("div",{},h("b",{},c.nome),h("small",{},c.desc),d?h("small",{class:"data"},"Desde "+new Date(d).toLocaleDateString("pt-BR")):null))}))};
  function render(){
    const ae=document.activeElement;if(ae&&["INPUT","SELECT","TEXTAREA"].includes(ae.tagName)&&ae.closest(".cel")){pendente=true;return}
    pendente=false; // não apaga o que está sendo digitado
    const sair=h("button",{class:"sec",onclick:()=>fb.sair()},"Sair");
    if(!c||!pub)return raiz.replaceChildren(h("div",{class:"noite centro"},h("img",{class:"logo entrada",src:"logo.svg",alt:"Dono de Teresina"}),h("p",{},"Aguardando o tablet começar a partida."),estat(),sair));
    const eu=pub.jogadores?.[uid],vez=pub.vez===uid&&!pub.fim,outros=Object.entries(pub.jogadores||{}).filter(([u,j])=>u!==uid&&!j.fora);
    const props=limpo(c.props),div=c.dividas?.[0],of=c.oferta,oculto=lerOculto();
    const dinheiro=v=>oculto?"R$ ••••••":fmt(v);
    const el=h("div",{class:"cel"},h("img",{class:"logo topo",src:"logo.svg",alt:"Dono de Teresina"}),
      h("div",{class:"box centro"},h("span",{html:eu?pino(eu.pino,eu.nome):""}),h("h2",{},eu?.nome||""),h("div",{class:"saldo"},oculto?"R$ ••••••":fmt(c.saldo),h("button",{class:"olho",title:oculto?"Mostrar saldo":"Esconder saldo",onclick:()=>{gravaOculto(!oculto);render()}},oculto?"🙈":"👁️")),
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
    if(pub.fim)el.append(h("div",{class:"box"},h("h2",{},"Fim de jogo"),h("p",{class:"centro"},"⏱️ "+Math.max(0,Math.round((pub.durMs||0)/60000))+" min · "+(pub.rodada||1)+" rodadas"),pub.fim.filter(r=>r.bot).map(r=>h("small",{class:"botfim"},"🤖 "+r.nome.replace(" 🤖","")+": "+r.props+" propriedades · maior aluguel "+fmt(r.maxAl))),(pub.conqNovas||[]).map(x=>h("p",{class:"conqnovas"},"🏅 "+x.nome+" desbloqueou: "+x.c.join(", "))),pub.fim.map((r,i)=>h("p",{},r.fora?`${r.nome}: saiu da partida`:`${["🥇","🥈","🥉"][i]||i+1+"º"} ${r.nome}: ${fmt(r.total)} (saldo ${fmt(r.saldo)} + bens ${fmt(r.bens)})`))));
    if(pub.desfazer&&!vez)el.append(h("div",{class:"box"},h("p",{},"Desfazer a última jogada no tablet?"),bt("Confirmar",{tipo:"confirma"})));
    if(div&&!tinhaDiv)aba="pix"; // dívida nova: leva direto para a aba Pix
    tinhaDiv=!!div;
    const credor=div?(div.para?(pub.jogadores[div.para]?.nome||""):"o Banco"):"";
    if(div)el.append(h("div",{class:"box divida"},h("h3",{},"💸 Você deve "+fmt(div.v)),h("p",{},div.motivo+" → "+credor),h("p",{},"Faça o Pix na aba Pix: escolha para quem e digite o valor certo."),
      c.saldo<div.v&&h("p",{},"Saldo insuficiente: venda casas, hipoteque ou negocie. Se não der:"),
      c.saldo<div.v&&h("button",{class:"sec",onclick:()=>confirm(div.para?"Declarar falência? Você sai da partida e entrega todo o seu dinheiro e suas propriedades a quem você deve.":"Declarar falência? Você sai da partida e suas propriedades voltam para o banco.")&&enviar({tipo:"falir"})},"Declarar falência")));
    if(vez&&c.fase==="comprar")el.append(h("div",{class:"box"},h("h3",{},nomeRua(c.pos)+" está à venda"),h("div",{class:"slot"},cartao(c.pos)),bt("Comprar por "+fmt(CASAS[c.pos].preco),{tipo:"comprar"},{disabled:c.saldo<CASAS[c.pos].preco}),bt("Não comprar",{tipo:"passar"},{class:"sec"})));
    if(vez&&c.preso&&c.habeas&&c.fase==="rolar")el.append(bt("Usar Habeas Corpus",{tipo:"habeas"}));
    if(vez&&c.preso&&c.fase==="rolar"&&c.saldo>=(c.fianca??50))el.append(bt("Pagar a fiança agora ("+fmt((c.fianca??50))+")",{tipo:"fianca"}));
    if(!of)contra=false;
    if(of){
      if(of.contra)contra=false;
      if(contra&&!pens)pens=setInterval(()=>{if(contra&&c?.oferta)enviar({tipo:"pensando"});else{clearInterval(pens);pens=null}},10000);
      if(aba!=="negocios")el.append(h("div",{class:"box faixa"},h("span",{},"🤝 "+(pub.jogadores?.[of.de]?.nome||"Alguém")+(of.contra?" fez uma contraproposta":" te fez uma proposta")),h("button",{onclick:()=>{aba="negocios";render()}},"Ver")));
    }

    const paginas={inicio:h("div"),ativos:h("div"),pix:h("div"),negocios:h("div"),perfil:h("div")};
    paginas.perfil.append(estat());
    const nomeDe=u=>pub.jogadores?.[u]?.nome||"";
    const aqui=()=>{document.activeElement?.blur?.();render()};
    // ---- blocos "Você recebe" (azul) e "Você entrega" (roxo)
    const itens=(ids,v,hc)=>[...(ids||[]).map(i=>h("div",{class:"item",style:"--c:"+corDe(i)},nomeRua(i))),hc?h("div",{class:"item",style:"--c:#8884"},"🔓 Habeas Corpus"):null,v?h("div",{class:"din"},fmt(v)):null].filter(Boolean);
    const caixa=(cls,tit,ids,v,hc)=>{const it=itens(ids,v,hc);return h("div",{class:"lado "+cls},h("h4",{},tit),it.length?it:h("p",{class:"nada"},"Nada"))};
    const cartaoProposta=of=>{const j=pub.jogadores?.[of.de]||{};
      return h("div",{class:"box proposta"},
        h("div",{class:"cab"},h("span",{html:j.pino?pino(j.pino,j.nome||""):""}),h("div",{},h("b",{},j.nome||"Alguém"),h("small",{},of.contra?"fez uma contraproposta":"te fez uma proposta"))),
        caixa("recebe","⬇ Você recebe",of.dou,of.pago,of.hc),caixa("entrega","⬆ Você entrega",of.quero,of.peco,false),
        h("div",{class:"tres"+(of.contra?" dois":"")},bt("Aceitar",{tipo:"responder",aceito:true}),bt("Recusar",{tipo:"responder",aceito:false},{class:"sec"}),
          of.contra?null:h("button",{class:"sec",onclick:()=>{contra=!contra;if(contra){cneg={com:of.de,dou:(of.quero||[]).map(String),quero:(of.dou||[]).map(String),pago:reais(of.peco),peco:reais(of.pago),hc:false};enviar({tipo:"pensando"})}render()}},contra?"Cancelar":"Contrapropor")))};
    const cartaoEnviada=e=>h("div",{class:"box proposta enviada"},h("div",{class:"cab"},h("span",{},"⏳"),h("div",{},h("b",{},"Aguardando "+nomeDe(e.para)),h("small",{},e.contra?"sua contraproposta":"sua proposta"))),
      caixa("entrega","⬆ Você dá",e.dou,e.pago,e.hc),caixa("recebe","⬇ Você recebe",e.quero,e.peco,false),
      h("button",{class:"sec largo",onclick:()=>enviar({tipo:"cancelar"})},"Cancelar proposta"));
    // ---- formulário de negócio (propor e contrapropor)
    function formNeg(st,o){
      const bots=pub.bots||{},vend=Object.values(pub.vendidas||{}).map(String),meus=Object.keys(props);
      const donos={};Object.entries(bots).forEach(([u,b])=>Object.keys(limpo(b.props)).forEach(i=>donos[i]=u));
      const bot=st.com&&bots[st.com]&&!bots[st.com].fora?bots[st.com]:null,botProps=bot?limpo(bot.props):{};
      const prop=i=>CASAS[i].t==="rua"||CASAS[i].t==="emp";
      let opcoes=!st.com?[]:bot?Object.keys(botProps):vend.filter(i=>!props[i]&&!donos[i]&&prop(i));
      opcoes=[...new Set([...opcoes,...st.quero])];
      st.dou=st.dou.filter(i=>meus.includes(i));st.quero=st.quero.filter(i=>opcoes.includes(i));
      const k=x=>{const v=+String(x).replace(/\D/g,"");return v%1000?null:v/1000};
      const dinheiro=(rot,chave)=>{const e=num(rot);e.value=st[chave];const f=e.oninput;e.oninput=()=>{f();st[chave]=e.value;resumo()};return e};
      const tog=(l,i)=>{const p=l.indexOf(i);p>=0?l.splice(p,1):l.push(i);aqui()};
      const item=(l,i,est,ver)=>h("div",{class:"selrow"},h("button",{type:"button",class:"sel"+(l.includes(i)?" on":""),style:"--c:"+corDe(i),onclick:()=>tog(l,i)},h("span",{},nomeRua(i)),est?h("small",{},est):null),ver?h("button",{type:"button",class:"ver",title:"Ver cartão",onclick:()=>{vendoN=vendoN===i?null:i;aqui()}},"🔍"):null);
      const grade=(l,ids,estado,ver)=>agrupar(ids).map(x=>h("div",{},h("div",{class:"grp pq",style:"--c:"+x.cor},h("i"),h("b",{},x.nome)),h("div",{class:"selgrid"},x.ids.map(i=>item(l,i,estado(i),ver)))));
      const resumoEl=h("div",{class:"resumo"});
      const txt=(ids,v,hc)=>{const p=[...ids.map(nomeRua),k(v)?fmt(k(v)):null,hc?"Habeas Corpus":null].filter(Boolean);return p.length?p.join(" + "):"nada"};
      function resumo(){resumoEl.textContent="Você dá: "+txt(st.dou,st.pago,st.hc)+"  ·  Você recebe: "+txt(st.quero,st.peco,false)}
      const limite=o.limite&&(c.propMax??3)<99&&(c.prop||0)>=(c.propMax??3);
      const enviarNeg=()=>{
        if(!st.com)return aviso("Escolha com quem negociar.");
        if(limite)return aviso("Suas propostas desta vez acabaram.");
        const pago=k(st.pago),peco=k(st.peco);if(pago===null||peco===null)return errado();
        if(!st.dou.length&&!st.quero.length&&!pago&&!peco&&!st.hc)return aviso("Escolha o que entra no negócio.");
        document.activeElement?.blur?.();o.envia({dou:[...st.dou],quero:[...st.quero],pago,peco,hc:st.hc})};
      const topo=[h("h3",{},o.titulo),o.sub?h("small",{},o.sub):null,o.limite?h("small",{},"Propostas nesta vez: "+(c.prop||0)+" de "+((c.propMax??3)>=99?"∞":(c.propMax??3))):null];
      if(!o.fixo)topo.push(h("h4",{class:"rot"},"Com quem?"),h("div",{class:"chips"},outros.map(([u,j])=>h("button",{type:"button",class:"chip"+(st.com===u?" on":""),onclick:()=>{st.com=u;st.quero=[];vendoN=null;aqui()}},h("span",{html:pino(j.pino,j.nome)}),j.nome))));
      if(!st.com){topo.push(h("p",{class:"nada"},"Escolha com quem você quer negociar."));return h("div",{class:"box negocio"},topo)}
      const dou=h("div",{class:"lado entrega"},h("h4",{},"⬆ Você dá"),meus.length?grade(st.dou,meus,i=>estadoDe(props[i]),false):h("p",{class:"nada"},"Você ainda não tem propriedades."),
        c.habeas?h("button",{type:"button",class:"chip"+(st.hc?" on":""),onclick:()=>{st.hc=!st.hc;aqui()}},"🔓 Meu Habeas Corpus"):null,
        dinheiro("Dinheiro que você dá (R$)","pago"));
      const rec=h("div",{class:"lado recebe"},h("h4",{},"⬇ Você recebe"),
        opcoes.length?grade(st.quero,opcoes,i=>bot?estadoDe(botProps[i]):"",true):h("p",{class:"nada"},bot?"Esse bot ainda não tem propriedades.":"Nenhuma propriedade de outros jogadores à venda ainda."),
        bot?null:h("small",{},"Os donos são secretos. Pergunte na mesa quem tem."),
        vendoN&&opcoes.includes(vendoN)?h("div",{class:"slot"},cartao(vendoN),h("button",{type:"button",class:"sec",onclick:()=>{vendoN=null;aqui()}},"Fechar cartão")):null,
        dinheiro("Dinheiro que você recebe (R$)","peco"));
      resumo();
      return h("div",{class:"box negocio"},topo,dou,rec,h("div",{class:"resumo-box"},h("small",{},"Resumo"),resumoEl),h("button",{class:"largo",type:"button",onclick:enviarNeg},o.botao||("Enviar proposta para "+nomeDe(st.com))))
    }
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
    const cabG=(x,txt)=>h("div",{class:"grp",style:"--c:"+x.cor},h("i"),h("b",{},x.nome),h("small",{},txt));
    const chave=(v,t)=>h("button",{class:lado===v?"":"sec",onclick:()=>{lado=v;render()}},t);
    paginas.ativos.append(h("div",{class:"chaves"},chave("livres","Disponíveis ("+livres.length+")"),chave("meus","Meus ("+qtd+")")),
      lado==="livres"?h("div",{},livres.length?agrupar(livres).map(x=>h("div",{},cabG(x,x.ids.length+(x.ids.length>1?" livres":" livre")),x.ids.map(livre))):h("div",{class:"box"},"O banco não tem mais nada à venda."))
      :qtd?h("div",{},agrupar(Object.keys(props)).map(x=>h("div",{},cabG(x,x.ids.length+" de "+x.total+(x.ids.length===x.total?" ✓ completo":"")),h("div",{class:"baralho"},x.ids.map(i=>minha([i,props[i]])))))):h("div",{class:"box"},"Você ainda não tem ativos."));
    paginas.inicio.append(h("div",{class:"box"},h("h3",{},"Extrato"),(c.hist||[]).length?(c.hist||[]).map(x=>h("p",{class:"lanc "+(x.v>0?"mais":"menos")},h("span",{},x.motivo),h("b",{},(x.v>0?"+ ":"− ")+dinheiro(Math.abs(x.v))))):h("p",{},"Sem movimentação ainda.")),sair,h("p",{class:"centro"},"Versão "+VERSAO));

    // propriedades dos bots são públicas (eles não têm celular); as dos outros jogadores continuam secretas
    const botsPub=Object.values(pub.bots||{}).filter(b=>!b.fora),donoBot={};
    botsPub.forEach(b=>Object.keys(limpo(b.props)).forEach(i=>donoBot[i]=b.nome));
    const soNaVez=t=>h("div",{class:"box"},t+" só na sua vez.");
    const sel=()=>h("select",{},outros.map(([u,j])=>h("option",{value:u},j.nome)));
    if((vez||div)&&(outros.length||div)){
      const para=h("select",{},div?h("option",{value:""},"Escolha o destinatário…"):null,div?h("option",{value:"banco"},"🏦 Banco"):null,outros.map(([u,j])=>h("option",{value:u},j.nome)));
      const valor=num("Valor em R$ (ex.: 50.000)");
      if(div){valor.classList.add("errado");valor.addEventListener("input",()=>valor.classList.toggle("errado",mil(valor)!==div.v))}
      paginas.pix.append(h("form",{class:"box",onsubmit:e=>{e.preventDefault();document.activeElement.blur();
        if(div&&!para.value)return aviso("Escolha para quem enviar o Pix.");
        if(!mil(valor))return errado();enviar({tipo:"transferir",para:para.value,v:mil(valor)})}},
        h("h3",{},"Fazer um Pix"),div?h("p",{class:"devo"},"Você deve "+fmt(div.v)+" · "+div.motivo+" → "+credor):null,"Para",para,valor,h("button",{class:"largo"},"Enviar Pix")));
    }else paginas.pix.append(soNaVez("Pix"));

    const listaBots=()=>botsPub.length?botsPub.map(b=>{const ps=Object.entries(limpo(b.props));
      return h("div",{class:"box"},h("h3",{},"🤖 "+b.nome.replace(" 🤖",""),h("small",{class:"nivel"}," · "+({facil:"fácil",medio:"médio",dificil:"difícil"}[b.nivel]||"médio"))),ps.length?ps.map(([i,x])=>h("div",{},h("button",{class:"linha-bot",style:"--c:"+(CASAS[i].cor||"#27408b"),onclick:()=>{vendo=vendo===i?null:i;render()}},h("span",{},CASAS[i].n),h("small",{},(x.hip?"hipotecada":"")+(x.casas?(x.hip?" · ":"")+(x.casas>=5?"hotel":x.casas+(x.casas>1?" casas":" casa")):""))),vendo===i?h("div",{class:"slot"},cartao(i)):null)):h("p",{},"Ainda sem propriedades."))}):[];
    if(of)paginas.negocios.append(cartaoProposta(of));
    if(of&&contra&&cneg)paginas.negocios.append(formNeg(cneg,{titulo:"Contraproposta para "+nomeDe(of.de),sub:"Ela substitui a proposta recebida.",fixo:true,botao:"Enviar contraproposta",envia:x=>{enviar({tipo:"contrapropor",...x});contra=false;aviso("Contraproposta enviada.","info");render()}}));
    if(c.enviada)paginas.negocios.append(cartaoEnviada(c.enviada));
    if((vez||div)&&outros.length)paginas.negocios.append(formNeg(neg,{titulo:"Propor negócio",limite:true,envia:x=>{enviar({tipo:"propor",para:neg.com,...x});neg=novoNeg();aviso("Proposta enviada.","info");render()}}));
    else paginas.negocios.append(soNaVez("Trocas, compras e vendas"),...listaBots());
    const abas=h("nav",{class:"abas"},[["inicio","🏠","Início"],["ativos","🃏","Ativos"],["pix","💸","Pix"],["negocios","🤝","Negócios"],["perfil","📊","Perfil"]].map(([k,ic,t])=>h("button",{class:(aba===k?"ativa":"")+(k==="pix"&&div?" pulsa":"")+(k==="negocios"&&of?" alerta":""),onclick:()=>{aba=k;document.activeElement.blur();pendente=false;render()}},h("span",{},ic),t)));
    el.append(paginas[aba],abas);
    if(pub.pausada&&!pub.fim)el.append(h("div",{class:"pausatela"},h("h1",{},"⏸ Partida pausada"),h("p",{},"Aguarde o tablet continuar.")));
    const abertos=[...raiz.querySelectorAll("details[open]>summary")].map(x=>x.textContent);
    el.querySelectorAll("details").forEach(d=>d.open=abertos.includes(d.firstChild.textContent));
    raiz.replaceChildren(el);
  }
  const solta=()=>setTimeout(()=>pendente&&render());
  raiz.addEventListener("focusout",solta);
  render();
  return [
    ()=>raiz.removeEventListener("focusout",solta),
    ()=>{limparTela();clearInterval(pens);document.removeEventListener("visibilitychange",acender);trava?.release()},
    fb.ouvir("carteiras/"+uid,v=>{c=v;{const kk=v?.oferta?JSON.stringify(v.oferta):"";if(kk&&kk!==ofKey){aviso("🤝 "+(pub?.jogadores?.[v.oferta.de]?.nome||"Alguém")+(v.oferta.contra?" fez uma contraproposta.":" te fez uma proposta."),"info");bipe();navigator.vibrate?.([150,80,150])}ofKey=kk}if(v&&saldoAntes!==null&&v.saldo!==saldoAntes){bipe();navigator.vibrate?.(120)}saldoAntes=v?.saldo??null;render()}),
    fb.ouvir("publico",v=>{
      pub=v;
      const r=v?.resultado; // faixa de resposta à proposta que eu fiz
      if(r){if(resVisto!==undefined&&r.n!==resVisto&&r.de===uid)aviso(r.contra?"↩️ "+r.nome+" fez uma contraproposta.":r.ok?"✅ Negócio fechado com "+r.nome+"!":"❌ "+r.nome+" recusou a proposta.",r.contra?"info":r.ok?"ok":"");resVisto=r.n}
      else if(resVisto===undefined)resVisto=0;
      render();
      const vezAgora=v&&!v.fim?v.vez:null;
      if(vezAgora===uid&&vezAntes!==uid)suaVez();
      vezAntes=vezAgora;
      cartaNaTela(v&&v.carta&&v.carta.por===uid?v.carta:null,()=>enviar({tipo:"virar"}));
    }),
    fb.ouvir("players/"+uid,p=>{if(!p?.ativo)return fb.sair();perfil=p;render()}),
    fb.ouvir(".info/connected",v=>{online=!!v})
  ];
}
