import {CASAS,PINOS} from "./dados.js";
export const INICIAL=1500, SALARIO=200, FIANCA=50;
export const fmt=k=>"R$ "+(k*1000).toLocaleString("pt-BR");
export const compravel=i=>CASAS[i].t==="rua"||CASAS[i].t==="emp";
export const custoResgate=i=>Math.round(CASAS[i].hip*1.2);
const grupo=i=>CASAS.map((c,j)=>[c,j]).filter(([c])=>c.cor===CASAS[i].cor).map(x=>x[1]);
const exigir=(ok,msg)=>{if(!ok)throw new Error(msg)};

export const PADRAO={inicial:INICIAL,salario:SALARIO,fianca:FIANCA,propostas:3,falencias:1};
export function nova(lista,regras={}){ // [{uid,nome,pino}]
  const r={...PADRAO,...regras};
  const s={id:Date.now(),t0:Date.now(),rodada:1,pausaTotal:0,n:0,av:0,anuncio:null,regras:r,ordem:lista.map(j=>j.uid),vez:0,fase:"rolar",duplas:0,extra:false,dados:[0,0],msg:"Boa partida!",j:{},props:{},dividas:[],ofertas:{},monte:[],carta:null,fim:null};
  for(const j of lista)s.j[j.uid]={nome:j.nome,pino:j.pino,bot:!!j.bot,nivel:j.bot?(j.nivel||"medio"):undefined,saldo:r.inicial,pos:0,preso:false,tent:0,habeas:0,fora:false,hist:[]};
  return s;
}
export const limpo=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v));
// o Firebase apaga listas e objetos vazios: repõe ao carregar
export function arrumar(s){
  if(!s)return null;
  s.props=limpo(s.props);s.dividas??=[];s.ofertas??={};s.monte??=[];s.carta??=null;s.fim??=null;
  s.n??=0;s.av??=0;s.anuncio??=null;
  const cores=Object.keys(PINOS);
  for(const p of Object.values(s.j)){p.hist??=[];if(!PINOS[p.pino])p.pino=cores.find(c=>!Object.values(s.j).some(o=>o.pino===c))} // partidas antigas
  return s;
}
export const atual=s=>s.ordem[s.vez];
// avisos grandes no meio do tabuleiro: um conjunto por jogada
function anunciar(s,texto){
  if(s.anuncio?.id!==s.av)s.anuncio={id:s.av,textos:[]};
  s.anuncio.textos.push(texto);
}
function mover(s,uid,v,motivo){
  const p=s.j[uid];p.saldo+=v;
  p.hist=[{v,motivo},...p.hist].slice(0,15);
}
const salario=s=>s.regras?.salario??SALARIO;
// paga na hora se der; senão (ou se pedir confirmação) vira dívida
function cobrar(s,de,para,v,motivo,confirmar){
  if(!confirmar&&s.j[de].saldo>=v){
    mover(s,de,-v,motivo);if(para)mover(s,para,v,motivo);
    if(para&&/^Aluguel/.test(motivo)){const r=s.j[para];r.maxAl=Math.max(r.maxAl||0,v)}
    anunciar(s,s.j[de].nome+" pagou "+fmt(v)+(para?" a "+s.j[para].nome:" ao banco")+" · "+motivo);
  }
  else s.dividas.push({de,para:para||"",v,motivo});
}
// via: casa onde o pino "chega" na tela antes de ser levado para a Cadeia
function prender(s,uid,via){const p=s.j[uid];p.via=via??p.pos;p.pos=10;p.preso=true;p.tent=0;s.extra=false;s.duplas=0;s.msg=p.nome+" foi para a Cadeia.";anunciar(s,"🚔 "+s.msg)}
export function aluguel(s,i,soma){
  const c=CASAS[i],pr=s.props[i];
  if(!pr||pr.hip)return 0;
  return c.t==="emp"?c.mult*soma:c.alug[pr.casas||0];
}
function avancar(s,uid,n){
  const p=s.j[uid],novo=p.pos+n;
  if(novo>=40){mover(s,uid,salario(s),"Salário");anunciar(s,p.nome+" passou pelo Início e recebeu "+fmt(salario(s)))}
  p.pos=novo%40;
}
function cair(s,uid,cartas,rnd){
  const p=s.j[uid],i=p.pos,c=CASAS[i];
  s.msg=p.nome+" caiu em "+c.n+".";
  if(compravel(i)){
    const pr=s.props[i];
    if(!pr)s.fase="comprar";
    else if(pr.dono!==uid){
      const v=aluguel(s,i,s.dados[0]+s.dados[1]);
      if(v){cobrar(s,uid,pr.dono,v,"Aluguel: "+c.n,true);s.msg+=" Aluguel de "+fmt(v)+"."}
    }
  }else if(c.t==="paga")cobrar(s,uid,null,c.v,c.n);
  else if(c.t==="recebe"){mover(s,uid,c.v,c.n);anunciar(s,p.nome+" recebeu "+fmt(c.v)+" · "+c.n)}
  else if(c.t==="prende")prender(s,uid,i);
  else if(c.t==="sorte")tirarCarta(s,uid,cartas,rnd);
}
function tirarCarta(s,uid,cartas,rnd){
  const ids=Object.keys(cartas).filter(k=>cartas[k]&&cartas[k].ativa!==false);
  if(!ids.length)return;
  s.monte=s.monte.filter(k=>ids.includes(k));
  if(!s.monte.length)s.monte=[...ids];
  const id=s.monte.splice(Math.floor(rnd()*s.monte.length),1)[0],c=cartas[id],v=Math.round((c.valor||0)/1000);
  s.carta={n:s.n,por:uid,aberta:false,texto:c.texto,tipo:c.tipo,efeito:c.efeito,v};
  s.fase="carta";s.msg=s.j[uid].nome+" tirou uma carta. Toque para virar.";
}
function virar(s){
  const c=s.carta,uid=c.por,v=c.v;
  c.aberta=true;s.fase="agir";s.msg=s.j[uid].nome+" virou a carta.";
  const outros=s.ordem.filter(u=>u!==uid&&!s.j[u].fora),p=s.j[uid];
  switch(c.efeito){
    case"receber":mover(s,uid,v,"Carta");anunciar(s,p.nome+" recebeu "+fmt(v));break;
    case"pagar":cobrar(s,uid,null,v,"Carta");break;
    case"receber_cada":outros.forEach(o=>cobrar(s,o,uid,v,"Carta de "+p.nome));break;
    case"pagar_cada":outros.forEach(o=>cobrar(s,uid,o,v,"Carta"));break;
    case"cadeia":prender(s,uid,s.j[uid].pos);break;
    case"rejogar":s.extra=true;break;
    case"habeas":p.habeas++;break;
    case"inicio":p.pos=0;mover(s,uid,salario(s),"Salário");anunciar(s,p.nome+" voltou ao Início e recebeu "+fmt(salario(s)));break;
    case"par_impar":(s.dados[0]+s.dados[1])%2?cobrar(s,uid,null,v,"Carta"):mover(s,uid,v,"Carta");break;
  }
}
export function rolar(s,cartas,rnd=Math.random){
  exigir(!s.fim&&s.fase==="rolar"&&!s.dividas.length,"Ainda não dá para jogar os dados.");
  const uid=atual(s),p=s.j[uid];s.n++;s.av++;
  const d=()=>1+Math.floor(rnd()*6),a=d(),b=d(),dupla=a===b;
  s.dados=[a,b];s.carta=null;s.extra=false;s.fase="agir";
  if(p.preso){
    if(dupla){p.preso=false;avancar(s,uid,a+b);cair(s,uid,cartas,rnd)}
    else if(++p.tent>=3){p.preso=false;cobrar(s,uid,null,s.regras?.fianca??FIANCA,"Fiança");avancar(s,uid,a+b);cair(s,uid,cartas,rnd)}
    else s.msg=p.nome+" não tirou dupla (tentativa "+p.tent+" de 3).";
    return s;
  }
  if(dupla&&++s.duplas>=3){prender(s,uid,(p.pos+a+b)%40);return s}
  s.extra=dupla;
  avancar(s,uid,a+b);cair(s,uid,cartas,rnd);
  if(p.preso)s.extra=false;
  return s;
}
export function encerrar(s){
  exigir(!s.fim&&s.fase!=="rolar"&&s.fase!=="carta"&&!s.dividas.length,"Há pagamentos pendentes.");
  s.carta=null;s.ofertas={};
  if(s.extra&&!s.j[atual(s)].preso){s.extra=false;s.fase="rolar";return s}
  s.duplas=0;s.extra=false;s.fase="rolar";
  const antes=s.vez;do s.vez=(s.vez+1)%s.ordem.length;while(s.j[s.ordem[s.vez]].fora);
  if(s.vez<=antes)s.rodada=(s.rodada||1)+1;
  s.msg="Vez de "+s.j[atual(s)].nome+".";s.j[atual(s)].prop=0;
  return s;
}
// um toque só: na dupla, encerra a jogada e já rola de novo
export function jogarDados(s,cartas,rnd=Math.random){
  if(s.fase==="agir"&&s.extra)encerrar(s);
  return rolar(s,cartas,rnd);
}
export function patrimonio(s,uid){
  return Object.entries(s.props).filter(([,p])=>p.dono===uid).reduce((t,[i,p])=>t+CASAS[i].preco-(p.hip?CASAS[i].hip:0)+(p.casas||0)*(CASAS[i].casa||0),0);
}
// guarda os recordes de cada jogador durante a partida (para as estatísticas)
export function anotar(s){
  for(const u of s.ordem){const p=s.j[u];if(!p||p.fora)continue;
    const mine=Object.entries(s.props).filter(([,x])=>x.dono===u);
    p.pico=Math.max(p.pico||0,p.saldo+patrimonio(s,u));
    p.nProps=Math.max(p.nProps||0,mine.length);
    p.nEmp=Math.max(p.nEmp||0,mine.filter(([i])=>CASAS[i].t==="emp").length)}
}
function terminar(s){
  const extra=u=>({bot:!!s.j[u].bot,nivel:s.j[u].nivel,props:Object.values(s.props).filter(x=>x.dono===u).length,maxAl:s.j[u].maxAl||0});
  s.fim=s.ordem.filter(u=>!s.j[u].fora).map(u=>({uid:u,nome:s.j[u].nome,saldo:s.j[u].saldo,bens:patrimonio(s,u),total:s.j[u].saldo+patrimonio(s,u),...extra(u)})).sort((a,b)=>b.total-a.total);
  s.fim.push(...s.ordem.filter(u=>s.j[u].fora).map(u=>({uid:u,nome:s.j[u].nome,saldo:0,bens:0,total:0,fora:true,...extra(u)})));
  s.durMs=Date.now()-(s.t0||Date.now())-(s.pausaTotal||0)-(s.pausada?Date.now()-(s.pausaDesde||Date.now()):0);s.pausada=false;
  s.msg="Fim de jogo! "+(s.fim[0]&&!s.fim[0].fora?s.fim[0].nome+" venceu.":"");s.dividas=[];s.ofertas={};
}
// jogador sai da partida (falência ou desistência): propriedades voltam ao banco; o jogo acaba no limite de falências ou quando sobra um só
function sair(s,uid,motivo,credor){
  const p=s.j[uid],eraVez=atual(s)===uid;
  p.fora=true;s.falidos=(s.falidos||0)+1;
  for(const i in s.props)if(s.props[i].dono===uid)delete s.props[i];
  s.dividas=s.dividas.filter(d=>d.de!==uid).map(d=>d.para===uid?{...d,para:""}:d);
  s.ofertas={};
  const lim=s.regras?.falencias??1;
  if(s.ordem.filter(u=>!s.j[u].fora).length<2||s.falidos>=lim){terminar(s);return s}
  if(eraVez){s.fase="agir";s.extra=false;s.duplas=0;s.carta=null;const antes=s.vez;do s.vez=(s.vez+1)%s.ordem.length;while(s.j[s.ordem[s.vez]].fora);if(s.vez<=antes)s.rodada=(s.rodada||1)+1;s.fase="rolar";s.j[atual(s)].prop=0}
  s.msg=p.nome+(motivo==="falencia"?(credor?" faliu e entregou tudo a "+s.j[credor].nome+".":" faliu e saiu da partida."):" saiu da partida.");anunciar(s,(motivo==="falencia"?"💥 ":"🚪 ")+s.msg);
  return s;
}
export function pausar(s,on){
  if(s.fim)return s;
  if(on&&!s.pausada){s.pausada=true;s.pausaDesde=Date.now()}
  else if(!on&&s.pausada){s.pausaTotal=(s.pausaTotal||0)+Date.now()-(s.pausaDesde||Date.now());s.pausada=false;delete s.pausaDesde}
  return s;
}
export function desistir(s,uid){
  const p=s.j[uid];if(!p||p.fora||s.fim)return s;
  return sair(s,uid,"desistencia");
}
// pedido vindo de um jogador (celular ou botão no tablet)
export function pedido(s,uid,q,cartas){
  const p=s.j[uid];s.av++;
  exigir(p&&!p.fora&&!s.fim,"Você não está na partida.");exigir(!s.pausada,"A partida está pausada.");
  const vez=atual(s)===uid,devendo=s.dividas.some(d=>d.de===uid);
  const minha=i=>{exigir(s.props[i]?.dono===uid,"Essa propriedade não é sua.");return s.props[i]};
  const semCasas=i=>exigir(CASAS[i].t!=="rua"||grupo(i).every(j=>!(s.props[j]?.casas)),"Venda antes as casas desse grupo.");
  const i=Number(q.i);
  switch(q.tipo){
    // q.n evita que um toque repetido ou atrasado jogue duas vezes
    case"rolar":exigir(vez&&(q.n??s.n)===s.n,"Essa jogada já passou.");jogarDados(s,cartas);break;
    case"encerrar":exigir(vez&&(q.n??s.n)===s.n,"Essa jogada já passou.");encerrar(s);break;
    case"virar":exigir(vez&&s.fase==="carta","Não há carta para virar.");virar(s);break;
    case"comprar":case"passar":
      exigir(vez&&s.fase==="comprar","Não há compra agora.");
      if(q.tipo==="comprar"){
        exigir(p.saldo>=CASAS[p.pos].preco,"Saldo insuficiente.");
        mover(s,uid,-CASAS[p.pos].preco,"Compra: "+CASAS[p.pos].n);anunciar(s,p.nome+" comprou "+CASAS[p.pos].n);s.props[p.pos]={dono:uid,casas:0,hip:false};
      }
      s.fase="agir";break;
    case"pagar":{
      const k=s.dividas.findIndex(d=>d.de===uid);exigir(k>=0,"Nada a pagar.");
      const d=s.dividas[k];exigir(p.saldo>=d.v,"Saldo insuficiente: venda ou hipoteque.");
      s.dividas.splice(k,1);cobrar(s,uid,d.para,d.v,d.motivo);break}
    case"falir":{
      const d=s.dividas.find(x=>x.de===uid);exigir(d,"Você não tem dívida.");
      // regra oficial: o credor fica com todo o dinheiro e as propriedades do falido
      const cr=d.para&&s.j[d.para]&&!s.j[d.para].fora?d.para:"";
      if(cr){
        for(const i in s.props){const pr=s.props[i];if(pr.dono!==uid)continue;
          if(pr.casas>0){p.saldo+=(pr.casas*CASAS[i].casa)/2;pr.casas=0} // construções restantes vão ao banco pela metade do preço
        }
        mover(s,cr,p.saldo,"Falência de "+p.nome);p.saldo=0;
        for(const i in s.props){const pr=s.props[i];if(pr.dono!==uid)continue;
          if(pr.hip)mover(s,cr,CASAS[i].hip,"Título hipotecado de "+p.nome+": "+CASAS[i].n); // o banco recolhe o título e paga o valor da hipoteca ao credor
          else s.props[i]={dono:cr,casas:0,hip:false};
        }
      }
      p.saldo=0;sair(s,uid,"falencia",cr);break}
    case"fianca":{
      const v=s.regras?.fianca??FIANCA;
      exigir(vez&&p.preso&&s.fase==="rolar","Não dá para pagar a fiança agora.");exigir(p.saldo>=v,"Saldo insuficiente para a fiança.");
      p.preso=false;p.tent=0;mover(s,uid,-v,"Fiança");s.msg=p.nome+" pagou a fiança e saiu da Cadeia.";anunciar(s,"🔓 "+s.msg);break}
    case"habeas":
      exigir(vez&&p.preso&&p.habeas>0&&s.fase==="rolar","Não dá para usar agora.");
      p.habeas--;p.habUsos=(p.habUsos||0)+1;p.preso=false;s.msg=p.nome+" usou o Habeas Corpus.";break;
    case"construir":{
      exigir(vez,"Só na sua vez.");const pr=minha(i),c=CASAS[i];
      exigir(c.t==="rua"&&grupo(i).every(j=>s.props[j]?.dono===uid&&!s.props[j].hip),"Precisa do grupo completo, sem hipoteca.");
      exigir((pr.casas||0)<5,"Já tem hotel.");exigir(p.saldo>=c.casa,"Saldo insuficiente.");
      mover(s,uid,-c.casa,"Construção: "+c.n);pr.casas=(pr.casas||0)+1;if(pr.casas===5)p.hotel=true;anunciar(s,p.nome+(pr.casas===5?" construiu um hotel em ":" construiu uma casa em ")+c.n);break}
    case"vender":{
      exigir(vez||devendo,"Só na sua vez.");const pr=minha(i);exigir(pr.casas>0,"Não há casas.");
      pr.casas--;mover(s,uid,CASAS[i].casa/2,"Venda de construção");break}
    case"hipotecar":{
      exigir(vez||devendo,"Só na sua vez.");const pr=minha(i);semCasas(i);exigir(!pr.hip,"Já hipotecada.");
      pr.hip=true;p.hipotecou=true;mover(s,uid,CASAS[i].hip,"Hipoteca: "+CASAS[i].n);break}
    case"resgatar":{
      exigir(vez,"Só na sua vez.");const pr=minha(i),v=custoResgate(i);exigir(pr.hip,"Não está hipotecada.");exigir(p.saldo>=v,"Saldo insuficiente.");
      pr.hip=false;mover(s,uid,-v,"Resgate: "+CASAS[i].n);break}
    case"transferir":{
      const v=Math.floor(Number(q.v)),o=s.j[q.para],d=s.dividas.find(x=>x.de===uid);
      if(d){ // o Pix certo quita a dívida
        exigir((q.para==="banco"?"":q.para)===(d.para||""),"Destinatário errado: confira para quem é o pagamento.");
        exigir(v===d.v,"Valor errado: o pagamento é de "+fmt(d.v)+".");exigir(p.saldo>=v,"Saldo insuficiente: venda ou hipoteque.");
        s.dividas.splice(s.dividas.indexOf(d),1);cobrar(s,uid,d.para,d.v,d.motivo);break}
      exigir(vez,"Só na sua vez.");exigir(o&&!o.fora&&q.para!==uid&&v>0&&v<=p.saldo,"Confira o valor e o jogador.");
      mover(s,uid,-v,"Pix para "+o.nome);mover(s,q.para,v,"Pix de "+p.nome);anunciar(s,"💸 "+p.nome+" fez um Pix de "+fmt(v)+" para "+o.nome);break}
    case"propor":{
      const o=s.j[q.para],emerg=s.dividas.some(d=>d.de===uid); // devendo, pode propor mesmo fora da vez e sem contar no limite
      exigir(vez||emerg,"Só na sua vez.");exigir(o&&!o.fora&&q.para!==uid,"Escolha o outro jogador.");
      const lim=s.regras?.propostas??3;exigir(emerg||lim>=99||(p.prop||0)<lim,"Suas propostas desta vez acabaram ("+lim+").");if(!emerg)p.prop=(p.prop||0)+1;
      s.ofertas={[q.para]:{de:uid,dou:q.dou||[],quero:q.quero||[],pago:Math.max(0,Math.floor(Number(q.pago)||0)),peco:Math.max(0,Math.floor(Number(q.peco)||0)),hc:q.hc?1:0}};
      s.msg=p.nome+" fez uma proposta a "+o.nome+".";break}
    case"responder":{
      const f=s.ofertas[uid];exigir(f,"Não há proposta.");delete s.ofertas[uid];
      s.rn=(s.rn||0)+1;s.resultado={n:s.rn,de:f.de,nome:p.nome,ok:!!q.aceito};
      if(!q.aceito){s.msg=p.nome+" recusou a proposta.";break}
      const a=s.j[f.de],dou=f.dou||[],quero=f.quero||[];
      for(const [lista,dono] of [[dou,f.de],[quero,uid]])for(const k of lista){exigir(s.props[k]?.dono===dono,"Proposta inválida: "+CASAS[k].n+" não é de quem deveria.");semCasas(Number(k))}
      exigir(a.saldo>=f.pago&&p.saldo>=f.peco&&a.habeas>=f.hc,"Sem saldo para essa troca.");
      dou.forEach(k=>s.props[k].dono=uid);quero.forEach(k=>s.props[k].dono=f.de);
      if(f.pago){mover(s,f.de,-f.pago,"Negócio com "+p.nome);mover(s,uid,f.pago,"Negócio com "+a.nome)}
      if(f.peco){mover(s,uid,-f.peco,"Negócio com "+a.nome);mover(s,f.de,f.peco,"Negócio com "+p.nome)}
      a.habeas-=f.hc;p.habeas+=f.hc;a.neg=(a.neg||0)+1;p.neg=(p.neg||0)+1;s.msg="Negócio fechado!";anunciar(s,"🤝 Negócio fechado entre "+a.nome+" e "+p.nome);break}
    case"cancelar":for(const k of Object.keys(s.ofertas))if(s.ofertas[k].de===uid)delete s.ofertas[k];break;
    case"contrapropor":{ // fecha a proposta recebida e devolve outra ao autor dela
      const f=s.ofertas[uid];exigir(f,"Não há proposta.");exigir(!f.contra,"Não dá para contrapropor uma contraproposta: aceite ou recuse.");const o=s.j[f.de];exigir(o&&!o.fora,"O autor da proposta saiu.");
      s.rn=(s.rn||0)+1;s.resultado={n:s.rn,de:f.de,nome:p.nome,ok:false,contra:true};
      s.ofertas={[f.de]:{de:uid,dou:q.dou||[],quero:q.quero||[],pago:Math.max(0,Math.floor(Number(q.pago)||0)),peco:Math.max(0,Math.floor(Number(q.peco)||0)),hc:q.hc?1:0,contra:true}};
      s.msg=p.nome+" fez uma contraproposta a "+o.nome+".";break}
    default:throw new Error("Pedido desconhecido.");
  }
  return s;
}
