import {CASAS,CARTAS,PINOS,pino} from "./dados.js";
import {cartaNaTela,anunciarNaTela,iniciarAnuncios,limparTela} from "./efeitos.js";
import * as M from "./motor.js";
import {arte} from "./arte.js";
import * as B from "./bot.js";
import {CONQ} from "./conquistas.js";
import {cartao} from "./carta.js";
import {VERSAO} from "./versao.js";
import {h,aviso,prefs,salvarPrefs,bipe} from "./util.js";
const EFEITOS={receber:"Receber do banco",pagar:"Pagar ao banco",receber_cada:"Receber de cada jogador",pagar_cada:"Pagar a cada jogador",cadeia:"Ir para a Cadeia",rejogar:"Jogar de novo",habeas:"Habeas Corpus",inicio:"Voltar ao Início",par_impar:"Par recebe, ímpar paga"};

export async function tablet(raiz,fb){
  let s=M.arrumar(await fb.get("banco/partida")),botTimer=null,botErros=0,antes=null,players={},cartas={},online=true,tela="inicio",visto={},passou={},animando=null,ultimosDados="",ocupado=Promise.resolve(),trava=null,zoomAtual="",vezZoom=null,nVez=0,liberaZoom=0,esperaZoom;
  iniciarAnuncios(s?.anuncio);
  let regras={...M.PADRAO,...await fb.get("banco/config")};
  if(!await fb.get("cartas"))await fb.set("cartas",{...CARTAS});
  cartas=M.limpo(await fb.get("cartas"));

  async function salvar(){
    const up={"banco/partida":s};
    if(s){
      up["publico"]={vez:M.atual(s),msg:s.msg,fim:s.fim,desfazer:s.desfazer||null,vendidas:Object.keys(s.props),dados:s.dados,extra:s.extra,fase:s.fase,n:s.n,devendo:s.dividas.length,resultado:s.resultado||null,conqNovas:s.conqNovas||null,pausada:!!s.pausada,rodada:s.rodada||1,durMs:s.durMs||0,
        carta:s.carta?(s.carta.aberta?s.carta:{n:s.carta.n,por:s.carta.por,aberta:false}):null,jogadores:Object.fromEntries(s.ordem.map(u=>[u,{nome:s.j[u].nome,pino:s.j[u].pino,fora:s.j[u].fora,bot:!!s.j[u].bot}])),
        bots:Object.fromEntries(s.ordem.filter(u=>s.j[u].bot).map(u=>[u,{nivel:s.j[u].nivel||"medio",nome:s.j[u].nome,fora:s.j[u].fora,props:Object.fromEntries(Object.entries(s.props).filter(([,x])=>x.dono===u).map(([i,x])=>[i,{casas:x.casas||0,hip:!!x.hip}]))}]))};
      for(const u of s.ordem){
        const p=s.j[u];if(p.bot)continue;
        up["carteiras/"+u]={saldo:p.saldo,hist:p.hist,habeas:p.habeas,preso:p.preso,fianca:s.regras?.fianca??M.FIANCA,prop:p.prop||0,propMax:s.regras?.propostas??3,pos:p.pos,fase:s.fase,
          props:Object.fromEntries(Object.entries(s.props).filter(([,x])=>x.dono===u)),
          dividas:s.dividas.filter(d=>d.de===u),oferta:s.ofertas[u]||null,enviada:(e=>e?{para:e[0],...e[1]}:null)(Object.entries(s.ofertas).find(([,o])=>o.de===u))};
      }
    }else{up.publico=null;up.carteiras=null}
    await fb.update(JSON.parse(JSON.stringify(up)));
  }
  // ao fim da partida, soma jogos, vitórias e recordes no cadastro de cada jogador de verdade
  function contabilizar(){
    s.contado=true;const ups={};s.conqNovas=[];
    s.fim.forEach((r,i)=>{
      const p=s.j[r.uid];if(!p||p.bot)return;
      const ant=players[r.uid]?.stats||{};if(ant.ult===s.id)return;
      const venceu=i===0&&!r.fora,seq=venceu?(ant.seq||0)+1:0,seg=s.fim[1];
      const e={ult:s.id,jogos:(ant.jogos||0)+1,vitorias:(ant.vitorias||0)+(venceu?1:0),falencias:(ant.falencias||0)+(r.fora?1:0),
        picoMax:Math.max(ant.picoMax||0,p.pico||0),maxProps:Math.max(ant.maxProps||0,p.nProps||0),maxEmp:Math.max(ant.maxEmp||0,p.nEmp||0),seq,melhorSeq:Math.max(ant.melhorSeq||0,seq),
        hotel:!!(ant.hotel||p.hotel),negocios:(ant.negocios||0)+(p.neg||0),habeas:(ant.habeas||0)+(p.habUsos||0),maiorAl:Math.max(ant.maiorAl||0,p.maxAl||0),
        semHip:!!(ant.semHip||(venceu&&!p.hipotecou)),dominou:!!(ant.dominou||(venceu&&seg&&!seg.fora&&r.total>=2*seg.total)),conq:{...(ant.conq||{})}};
      const novas=CONQ.filter(c=>!e.conq[c.id]&&c.ok(e));
      novas.forEach(c=>e.conq[c.id]=Date.now());
      if(novas.length)s.conqNovas.push({nome:p.nome,c:novas.map(c=>c.ic+" "+c.nome)});
      ups["players/"+r.uid+"/stats"]=e;
    });
    if(Object.keys(ups).length)fb.update(ups).catch(()=>{});
  }
  // uma jogada por vez; só vale se a regra aceitar
  function jogar(f,desfazivel=true,livre=false){
    return ocupado=ocupado.then(async()=>{
      if(!online)return aviso("Sem internet: jogo pausado.");
      if(s?.pausada&&!livre)return aviso("Partida pausada.");
      const velho=JSON.stringify(s);
      try{f();M.anotar(s);if(s.fim&&!s.contado)contabilizar();if(desfazivel)antes=velho;s.desfazer=false;bipe();render();await salvar()}
      catch(e){s=M.arrumar(JSON.parse(velho));aviso(e.message);render()}
    });
  }
  async function sairDaPartida(uid){if(s&&s.j[uid]&&!s.j[uid].fora)await jogar(()=>M.desistir(s,uid))}

  const bt=(t,f,at={})=>h("button",{onclick:f,...at},t);
  const obra=n=>h("span",{class:"obra",title:n===5?"Hotel":n+" casa(s)",html:`<svg viewBox="0 0 40 40"><path d="M20 2L39 18H34V38H6V18H1z" fill="${n===5?"#dc1f1f":"#111"}" stroke="#fff" stroke-width="2.5"/><text x="20" y="33" text-anchor="middle" font-size="20" font-weight="900" font-family="sans-serif" fill="#fff">${n===5?"H":n}</text></svg>`});

  // os pinos andam casa por casa até a posição real
  function animar(){
    if(animando)return;
    animando=setInterval(()=>{
      let mudou=false;
      for(const u of s?.ordem||[]){
        const alvo=s.j[u].pos,pj=s.j[u];
        if(visto[u]===alvo)delete passou[u];
        if(visto[u]===undefined||visto[u]===alvo)continue;
        // vai para a Cadeia: primeiro anda até a casa (ou os dados), espera um instante e só então é levado
        if(pj.preso&&pj.via!=null&&alvo===10){
          if(visto[u]!==pj.via&&!passou[u]){
            visto[u]=(pj.via-visto[u]+40)%40>12?pj.via:(visto[u]+1)%40;mudou=true;continue}
          passou[u]??=Date.now()+1400;
          if(Date.now()<passou[u]){mudou=true;continue}
        }
        const falta=(alvo-visto[u]+40)%40;
        visto[u]=falta>12||s.j[u].preso?alvo:(visto[u]+1)%40;mudou=true;
      }
      if(!mudou){clearInterval(animando);animando=null}
      else if(tela==="mesa")render();
    },220);
  }
  function mesa(){
    const uid=M.atual(s),p=s.j[uid],dev=s.dividas.length;
    for(const u of s.ordem){if(visto[u]===undefined)visto[u]=s.j[u].pos;if(visto[u]!==s.j[u].pos)animar()}
    const casas=CASAS.map((c,i)=>{
      const [l,col]=i<=10?[11-i,1]:i<=20?[1,i-9]:i<=30?[i-19,11]:[11,41-i];
      const n=s.props[i]?.casas,aqui=s.ordem.filter(u=>!s.j[u].fora&&visto[u]===i);
      // como no tabuleiro de papel: cada lado virado para fora, cantos na diagonal
      const lado=i%10===0?"canto":i<10?"esq":i<20?"cima":i<30?"dir":"baixo";
      return h("div",{class:`casa ${lado} ${c.t}`,style:`grid-area:${l}/${col};--c:${c.cor||"#27408b"};--g:${lado==="canto"?[45,135,225,315][i/10]:0}deg`},
        h("div",{class:"giro"},h("b",{},c.n),h("div",{class:"desenho",html:arte(c,i)}),
          c.preco?h("small",{},M.fmt(c.preco)):c.v?h("small",{},(c.t==="paga"?"Pague ":"Receba ")+c.v+"k"):null),
        n?obra(n):null,
        h("div",{class:"pinos"+(aqui.length>3?" muitos":"")},aqui.map(u=>h("span",{class:u===uid?"davez":"",title:s.j[u].nome,html:pino(s.j[u].pino,s.j[u].nome)}))));
    });
    const rolou=s.dados.join()+s.msg,novo=rolou!==ultimosDados;ultimosDados=rolou;
    const meio=h("div",{class:"meio"});
    if(s.fim){
      const vivos=s.fim.filter(r=>!r.fora),medalha=["🥇","🥈","🥉"],ordemPodio=[1,0,2].filter(i=>vivos[i]),resto=s.fim.filter((r,i)=>i>=3||r.fora);
      meio.append(h("h1",{},"🏆 Fim de jogo"),h("p",{class:"centro"},"⏱️ "+minutos(s.durMs||0)+" · "+(s.rodada||1)+" rodadas"),
        h("div",{class:"podio"},ordemPodio.map(i=>{const r=vivos[i];return h("div",{class:"degrau d"+(i+1)},h("span",{html:pino(s.j[r.uid].pino,r.nome)}),h("b",{},r.nome),h("small",{},M.fmt(r.total)),h("small",{},"saldo "+M.fmt(r.saldo)+" + bens "+M.fmt(r.bens)),h("div",{class:"bloco"},medalha[i]))})),
        h("div",{class:"resto"},s.fim.filter(r=>r.bot).map(r=>h("p",{},"🤖 "+r.nome.replace(" 🤖","")+" ("+({facil:"fácil",medio:"médio",dificil:"difícil"}[r.nivel]||"médio")+"): "+r.props+" propriedades · maior aluguel "+M.fmt(r.maxAl)))),
        (s.conqNovas||[]).length?h("div",{class:"conqnovas"},s.conqNovas.map(x=>h("p",{},"🏅 "+x.nome+" desbloqueou: "+x.c.join(", ")))):null,
        resto.length?h("div",{class:"resto"},resto.map(r=>h("p",{},r.fora?`${r.nome}: saiu da partida`:`${s.fim.indexOf(r)+1}º ${r.nome}: ${M.fmt(r.total)} (saldo ${M.fmt(r.saldo)} + bens ${M.fmt(r.bens)})`))):null,
        bt("Encerrar partida",()=>{s=null;antes=null;tela="inicio";salvar();render()}));
    }else{
      meio.append(h("h2",{},h("span",{html:pino(p.pino,p.nome)})," Vez de "+p.nome+(p.preso?" (na Cadeia)":"")),
        h("div",{},s.dados.map(d=>h("span",{class:"dado"+(novo&&d?" gira":"")},d?"⚀⚁⚂⚃⚄⚅"[d-1]:"?"))),h("p",{},s.msg));
      for(const d of s.dividas)meio.append(h("p",{},`⏳ ${s.j[d.de].nome} precisa pagar ${M.fmt(d.v)} no celular (${d.motivo}).`));
      if(s.fase==="rolar")meio.append(...[bt("🎲 Jogar os dados",()=>jogar(()=>M.jogarDados(s,cartas)),{disabled:!!dev}),p.preso&&p.habeas?bt("Usar Habeas Corpus",()=>jogar(()=>M.pedido(s,uid,{tipo:"habeas"}))):null,p.preso&&p.saldo>=(s.regras?.fianca??M.FIANCA)?bt("Pagar a fiança agora ("+M.fmt(s.regras?.fianca??M.FIANCA)+")",()=>jogar(()=>M.pedido(s,uid,{tipo:"fianca"})),{class:"sec"}):null].filter(Boolean));
      else if(s.fase==="carta")meio.append(h("p",{},"🃏 Toque na tela para virar a carta."));
      else{
        if(s.fase==="comprar")meio.append(h("div",{class:"slot"},cartao(p.pos)),bt("Comprar por "+M.fmt(CASAS[p.pos].preco),()=>jogar(()=>M.pedido(s,uid,{tipo:"comprar"}))),bt("Não comprar",()=>jogar(()=>M.pedido(s,uid,{tipo:"passar"})),{class:"sec"}));
        else meio.append(bt(s.extra?"🎲 Dupla! Jogar os dados":"Encerrar a vez",()=>jogar(()=>s.extra?M.jogarDados(s,cartas):M.encerrar(s)),{disabled:!!dev}));
      }
    }
    const lista=h("div",{class:"placar"},s.ordem.map(u=>h("div",{class:(u===uid?"davez ":"")+(s.j[u].fora?"fora":"")},h("span",{html:pino(s.j[u].pino,s.j[u].nome)}),s.j[u].nome)));
    return h("div",{class:"jogo"},
      h("div",{class:"janela"},h("div",{class:"mesa",style:"transform:"+zoomAtual},casas,h("div",{class:"centro-mesa"},h("img",{class:"logo",src:"logo.svg",alt:"Dono de Teresina"})))),
      s.pausada?h("div",{class:"pausatela"},h("h1",{},"⏸ Partida pausada"),h("p",{},"Os bots estão parados e os celulares foram avisados."),bt("▶ Continuar",()=>jogar(()=>M.pausar(s,false),false,true))):null,
      h("div",{class:"painel"},h("div",{class:"barra"},bt("Menu",()=>{tela="inicio";render()},{class:"sec"}),
        bt("⏸ Pausar",()=>jogar(()=>M.pausar(s,true),false,true),{class:"sec"}),h("span",{class:"relogio"},relogio()),
        bt(s.desfazer?"Aguardando confirmação…":"Desfazer",()=>{if(!antes)return aviso("Nada para desfazer.");s.desfazer=true;salvar();render()},{class:"sec"}),
        h("select",{style:"width:auto",onchange:e=>{const u=e.target.value;if(u&&confirm(s.j[u].nome+" vai desistir? As propriedades voltam para o banco."))sairDaPartida(u);else e.target.value=""}},h("option",{value:""},"Alguém desistiu?"),s.ordem.filter(u=>!s.j[u].fora).map(u=>h("option",{value:u},s.j[u].nome)))),meio,lista));
  }

  function inicio(){
    const viva=s&&!s.fim;
    return h("div",{class:"noite capa"},h("img",{class:"logo",src:"logo.svg",alt:"Dono de Teresina"}),h("div",{class:"botoes"},
      s&&bt("Continuar partida",()=>{tela="mesa";render()}),
      bt(viva?"Nova partida (apaga a atual)":"Nova partida",()=>{if(viva&&!confirm("Apagar a partida atual?"))return;tela="nova";render()}),
      bt("Jogadores",()=>{tela="jogadores";render()}),bt("Configurações",()=>{tela="config";render()}),bt("Sair",()=>fb.sair(),{class:"sec"})),h("small",{},"Versão "+VERSAO));
  }
  const voltar=()=>bt("← Voltar",()=>{tela="inicio";render()},{class:"sec"});

  function novaPartida(){
    const ids=Object.keys(players);
    const linhas=ids.map((u,i)=>{const c=h("input",{type:"checkbox"}),sel=h("select",{},Object.entries(PINOS).map(([k,v])=>h("option",{value:k},v.n)));sel.selectedIndex=i%8;const bola=h("span",{html:pino(sel.value,players[u].nome)});sel.onchange=()=>bola.innerHTML=pino(sel.value,players[u].nome);return {u,c,sel,el:h("div",{class:"item"},h("label",{},c,players[u].nome),h("div",{class:"escolha"},bola,sel))}});
    const NOMES=["Francisco","José","Maria","Ana"],escolhidos=NOMES.map(n=>({n,c:h("input",{type:"checkbox"}),nv:h("select",{},[["facil","Fácil"],["medio","Médio"],["dificil","Difícil"]].map(([v,t])=>h("option",{value:v},t)))})).map(b=>(b.nv.value="medio",b));
    return h("div",{class:"cel"},voltar(),h("div",{class:"box"},h("h2",{},"Quem vai jogar?"),ids.length?linhas.map(l=>l.el):h("p",{},"Cadastre os jogadores primeiro."),
      h("h3",{},"🤖 Bots (jogam sozinhos)"),escolhidos.map(b=>h("div",{class:"item"},h("label",{},b.c,b.n+" 🤖"),b.nv)),
      h("p",{},"De 2 a 8 jogadores. A ordem de jogo é sorteada."),
      bt("Começar",()=>{const e=linhas.filter(l=>l.c.checked),n=escolhidos.filter(b=>b.c.checked).length;
        if(!e.length)return aviso("Escolha pelo menos 1 jogador de verdade.");
        if(e.length+n<2||e.length+n>8)return aviso("Escolha de 2 a 8 jogadores.");
        if(new Set(e.map(l=>l.sel.value)).size<e.length)return aviso("Cada jogador precisa de um pino de cor diferente.");
        const livres=Object.keys(PINOS).filter(k=>!e.some(l=>l.sel.value===k));
        const bots=escolhidos.map((b,k)=>[b,k]).filter(([b])=>b.c.checked).map(([b,k],i)=>({uid:"bot-"+(k+1),nome:b.n+" 🤖",pino:livres[i],bot:true,nivel:b.nv.value}));
        s=M.nova([...e.map(l=>({uid:l.u,nome:players[l.u].nome,pino:l.sel.value})),...bots].sort(()=>Math.random()-.5),regras);antes=null;tela="mesa";visto={};botErros=0;
        fb.del("pedidos").then(salvar);render()})));
  }

  async function novoAcesso(velho){
    const p=players[velho],usuario=prompt("Novo usuário para "+p.nome+" (diferente do antigo):")?.trim().toLowerCase(),senha=usuario&&prompt("Nova senha (mínimo 6):");
    if(!usuario||!senha)return;
    if(!/^[a-z0-9._-]+$/.test(usuario)||usuario==="master")return aviso("Usuário sem espaço nem acento.");
    try{
      const novo=await fb.criar(usuario,senha);
      await fb.set("players/"+novo,{usuario,nome:p.nome,ativo:true});
      if(s?.j[velho]){ // leva a partida junto
        const troca=o=>JSON.parse(JSON.stringify(o).replaceAll(velho,novo));
        s=M.arrumar(troca(s));antes=null;await salvar();await fb.del("carteiras/"+velho);
      }
      await fb.del("players/"+velho);aviso("Novo acesso criado.");
    }catch(e){aviso(e.code==="auth/email-already-in-use"?"Esse usuário já existe.":e.message)}
  }
  function jogadores(){
    const n=h("input",{placeholder:"Nome",required:true}),u=h("input",{placeholder:"Usuário (sem espaço)",autocapitalize:"none",required:true}),se=h("input",{type:"password",placeholder:"Senha (mínimo 6)",minlength:6,required:true,autocomplete:"new-password"});
    const criar=async e=>{e.preventDefault();const usuario=u.value.trim().toLowerCase();
      if(!/^[a-z0-9._-]+$/.test(usuario)||usuario==="master")return aviso("Usuário sem espaço nem acento.");
      try{const id=await fb.criar(usuario,se.value);await fb.set("players/"+id,{usuario,nome:n.value.trim(),ativo:true});aviso("Jogador criado!")}
      catch(err){aviso(err.code==="auth/email-already-in-use"?"Esse usuário já existe.":err.message)}};
    return h("div",{class:"cel"},voltar(),h("form",{class:"box",onsubmit:criar},h("h2",{},"Novo jogador"),n,u,se,h("button",{},"Criar")),
      h("div",{class:"box"},h("h2",{},"Jogadores"),Object.entries(players).map(([id,p])=>h("div",{class:"item"},h("b",{},p.nome)," ("+p.usuario+")",h("br"),h("small",{},"🏆 "+(p.stats?.vitorias||0)+" vitórias em "+(p.stats?.jogos||0)+" partidas"),h("br"),
        bt("Esqueceu a senha",()=>novoAcesso(id),{class:"sec"}),
        bt("Apagar",async()=>{if(!confirm("Apagar "+p.nome+"? Se estiver na partida, conta como desistência."))return;await sairDaPartida(id);await fb.del("players/"+id)},{class:"sec"})))));
  }

  function config(){
    const p=prefs(),muda=(k,v)=>{p[k]=v;salvarPrefs(p);acender()};
    const sel=(k,ops)=>{const e=h("select",{onchange:ev=>muda(k,isNaN(ev.target.value)?ev.target.value:+ev.target.value)},ops.map(([v,t])=>h("option",{value:v},t)));e.value=p[k];return e};
    const liga=(k,t)=>h("label",{},h("input",{type:"checkbox",checked:p[k],onchange:e=>muda(k,e.target.checked)}),t);
    const campos=[["inicial","Dinheiro inicial"],["salario","Salário ao passar pelo Início"],["fianca","Fiança da Cadeia"]].map(([k,t])=>{const e=h("input",{type:"number",min:0,step:1000,inputmode:"numeric",value:regras[k]*1000});return {k,e,el:h("label",{},t+" (R$)",e)}});
    const propSel=h("select",{},[[1,"1"],[2,"2"],[3,"3"],[5,"5"],[99,"Sem limite"]].map(([v,t])=>h("option",{value:v},t)));propSel.value=regras.propostas??3;
    const falSel=h("select",{},[[1,"1 (acaba na primeira)"],[2,"2"],[3,"3"],[99,"Até sobrar um jogador"]].map(([v,t])=>h("option",{value:v},t)));falSel.value=regras.falencias??1;
    const salvarRegras=async()=>{const novo={propostas:+propSel.value,falencias:+falSel.value};
      for(const {k,e} of campos){const v=+e.value;if(e.value===""||v<0||v%1000)return aviso("Use valores de mil em mil. Ex.: 1500000");novo[k]=v/1000}
      if(!novo.inicial)return aviso("O dinheiro inicial precisa ser maior que zero.");
      try{await fb.set("banco/config",novo);regras=novo;aviso("Ajustes salvos. Valem a partir da próxima partida.")}catch(e){aviso(e.message)}};
    const exportar=()=>{const a=h("a",{href:URL.createObjectURL(new Blob([JSON.stringify({players,cartas,regras,partida:s},null,1)],{type:"application/json"})),download:"dono-de-teresina-backup.json"});a.click()};
    const importar=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
      if(!d.cartas||!d.players)throw new Error("Arquivo não é um backup do jogo.");
      if(!confirm("Substituir cartas, nomes e partida pelo backup?"))return;
      await fb.set("cartas",d.cartas);await fb.set("players",d.players);if(d.regras){regras={...M.PADRAO,...d.regras};await fb.set("banco/config",regras)}s=M.arrumar(d.partida)||null;antes=null;await salvar();aviso("Backup restaurado.");render()}catch(err){aviso(err.message)}};
    const editor=(id,c)=>{const tx=h("textarea",{rows:2},c.texto),ti=h("select",{},["sorte","reves","mista"].map(v=>h("option",{value:v},v==="reves"?"Revés":v==="sorte"?"Sorte":"Mista"))),ef=h("select",{},Object.entries(EFEITOS).map(([v,t])=>h("option",{value:v},t))),va=h("input",{type:"number",min:0,value:c.valor||0,step:1000}),on=h("input",{type:"checkbox",checked:c.ativa!==false});
      ti.value=c.tipo;ef.value=c.efeito;
      return h("details",{class:"item"},h("summary",{},(c.ativa===false?"(desligada) ":"")+c.texto),tx,ti,ef,h("label",{},"Valor em R$",va),h("label",{},on,"Ativa"),
        bt("Salvar",()=>{if(!tx.value.trim())return aviso("Escreva o texto.");fb.set("cartas/"+id,{tipo:ti.value,efeito:ef.value,valor:Math.max(0,Math.round((+va.value||0)/1000)*1000),texto:tx.value.trim(),ativa:on.checked}).then(()=>aviso("Carta salva."))}),
        bt("Apagar",()=>confirm("Apagar esta carta?")&&fb.del("cartas/"+id).then(render),{class:"sec"}))};
    return h("div",{class:"cel"},voltar(),
      h("div",{class:"box"},h("h2",{},"Ajustes da partida"),campos.map(x=>x.el),h("label",{},"Propostas por vez",propSel),h("label",{},"Falências para acabar o jogo",falSel),bt("Salvar ajustes",salvarRegras),h("p",{},"Valem a partir da próxima partida.")),
      h("div",{class:"box"},h("h2",{},"Aparência"),"Tema",sel("tema",[["claro","Claro"],["escuro","Escuro"],["sistema","Do sistema"]]),"Tamanho da letra",sel("letra",[[14,"Pequena"],[16,"Média"],[19,"Grande"],[22,"Enorme"]]),liga("som","Som"),liga("acesa","Manter a tela acesa"),liga("zoom","Aproximar o tabuleiro na vez do jogador"),"Tempo do tabuleiro inteiro entre as vezes",sel("pausa",[[3,"3 segundos"],[6,"6 segundos"],[10,"10 segundos"],[15,"15 segundos"]]),"Velocidade dos bots (tempo entre jogadas)",sel("bot",[[2,"Rápido (2 s)"],[3.5,"Normal (3,5 s)"],[5,"Devagar (5 s)"]])),
      h("div",{class:"box"},h("h2",{},"Vitórias e estatísticas"),h("p",{},"Zera partidas, vitórias e recordes de todos os jogadores."),bt("Zerar estatísticas",async()=>{if(!confirm("Zerar as estatísticas de todos os jogadores?"))return;await fb.update(Object.fromEntries(Object.keys(players).map(u=>["players/"+u+"/stats",null])));aviso("Estatísticas zeradas.")},{class:"sec"})),h("div",{class:"box"},h("h2",{},"Backup"),bt("Exportar",exportar),h("label",{},"Importar",h("input",{type:"file",accept:".json",onchange:importar}))),
      h("div",{class:"box"},h("h2",{},`Cartas (${Object.keys(cartas).length})`),bt("+ Nova carta",()=>fb.push("cartas",{tipo:"sorte",efeito:"receber",valor:50000,texto:"Nova carta",ativa:true}).then(render)),Object.entries(cartas).map(([i,c])=>editor(i,c))));
  }

  // aproxima o tabuleiro na casa de quem está na vez
  // medidas da janela do tabuleiro (L = lado do tabuleiro, W = largura da janela), iguais às do CSS
  function medidas(){
    const vw=innerWidth,vh=innerHeight;
    if(vh>vw){const L=vw-12;return {L,W:L}}
    const L=vh-12,pw=Math.min(440,Math.max(280,(vw-22-L)*.55));
    return {L,W:vw-22-pw};
  }
  function inteiro(){const {L,W}=medidas();return `translate(${(W-L)/2/L*100}%,0%) scale(1)`}
  function alvoZoom(){
    if(!prefs().zoom||!s||s.fim)return inteiro();
    const uid=M.atual(s);
    if(uid!==vezZoom){ // mudou a vez: mostra o tabuleiro inteiro um instante
      const pausa=(+prefs().pausa||6)*1000;
      liberaZoom=vezZoom===null?0:Date.now()+pausa;vezZoom=uid;nVez=s.n;
      clearTimeout(esperaZoom);esperaZoom=setTimeout(()=>tela==="mesa"&&aproximar(),pausa+100);
    }
    if(s.n!==nVez)liberaZoom=0; // já jogou os dados: aproxima logo
    if(Date.now()<liberaZoom)return inteiro();
    const i=visto[uid]??s.j[uid].pos,[l,col]=i<=10?[11-i,1]:i<=20?[1,i-9]:i<=30?[i-19,11]:[11,41-i];
    const meio=k=>(k===1?.75:k===11?11.25:k)/12,z=2.4,{L,W}=medidas();
    // a escala é a mesma de sempre; a janela mais larga só mostra mais casas em volta do pino
    const mx=c=>{const f=W/L;return Math.min(0,Math.max(f-z,f/2-c*z))*100},my=c=>Math.min(0,Math.max(1-z,.5-c*z))*100;
    return `translate(${mx(meio(col))}%,${my(meio(l))}%) scale(${z})`;
  }
  function aproximar(){
    const mesaEl=raiz.querySelector(".mesa");if(!mesaEl)return;
    const novo=alvoZoom();if(novo===zoomAtual)return;
    mesaEl.getBoundingClientRect();mesaEl.style.transform=zoomAtual=novo;
  }
  addEventListener("resize",()=>{if(tela==='mesa')aproximar()});
  function render(){
    raiz.replaceChildren(({inicio,mesa:()=>s?mesa():inicio(),nova:novaPartida,jogadores,config})[tela]());
    if(tela==="mesa"&&s){aproximar();cartaNaTela(s.carta,()=>jogar(()=>M.pedido(s,M.atual(s),{tipo:"virar"})),!!s.j[s.carta?.por]?.bot);!s.ordem.some(u=>s.j[u].preso&&s.j[u].via!=null&&s.j[u].pos===10&&visto[u]!==10)&&anunciarNaTela(s.anuncio)}
    else limparTela();
    if(tela==="mesa"&&s)botPensa();
  }
  const minutos=ms=>{const m=Math.max(0,Math.round(ms/60000));return m<60?m+" min":Math.floor(m/60)+" h "+String(m%60).padStart(2,"0")+" min"};
  const relogio=()=>s?"Rodada "+(s.rodada||1)+" · "+minutos(Date.now()-(s.t0||Date.now())-(s.pausaTotal||0)-(s.pausada?Date.now()-(s.pausaDesde||Date.now()):0)):"";
  setInterval(()=>{const e=document.querySelector(".relogio");if(e&&s&&!s.fim)e.textContent=relogio()},20000);
  // robôs: uma ação por vez, com pausa para dar para acompanhar
  function botPensa(){
    if(botTimer||!s||s.fim||s.pausada||!online||botErros>2||!B.proxima(s,cartas))return;
    botTimer=setTimeout(()=>{
      botTimer=null;
      if(!s||s.fim||s.pausada)return;
      const b=B.proxima(s,cartas);
      if(!b)return;
      if(b.nop)return botPensa();
      jogar(()=>{try{b.f(s)}catch(e){botErros++;throw e}},false);
    },(+prefs().bot||3.5)*1000);
  }
  async function acender(){try{if(prefs().acesa){if(!trava||trava.released)trava=await navigator.wakeLock.request("screen")}else await trava?.release()}catch{}}
  const vis=()=>document.visibilityState==="visible"&&acender();
  document.addEventListener("visibilitychange",vis);acender();

  render();
  if(s)salvar().catch(e=>aviso(e.message));
  return [
    ()=>{limparTela();clearTimeout(esperaZoom);clearInterval(animando);document.removeEventListener("visibilitychange",vis);trava?.release()},
    fb.ouvir("players",v=>{players=v||{};if(tela==="jogadores"||tela==="nova")render()}),
    fb.ouvir("cartas",v=>{cartas=M.limpo(v)}),
    fb.ouvir(".info/connected",v=>{if(online!==!!v){online=!!v;if(!v)setTimeout(()=>!online&&aviso("Sem internet: jogo pausado."),3000)}}),
    fb.ouvir("pedidos",todos=>{
      for(const [uid,lista] of Object.entries(todos||{}))for(const [id,q] of Object.entries(lista)){
        if(vistos.has(id))continue;
        vistos.add(id);
        fb.del(`pedidos/${uid}/${id}`).catch(e=>aviso(e.message));
        if(!s)continue;
        if(q.tipo==="pensando"){if(s.bp&&s.ofertas?.[uid])s.bp.t=Date.now();continue} // o jogador está montando uma contraproposta: o bot espera
        if(q.tipo==="confirma"){if(s.desfazer&&antes&&s.j[uid]&&uid!==M.atual(s))jogar(()=>{s=M.arrumar(JSON.parse(antes));antes=null},false)}
        else jogar(()=>M.pedido(s,uid,q,cartas));
      }
    })
  ];
}
const vistos=new Set();
