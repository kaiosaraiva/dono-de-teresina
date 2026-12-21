import {CASAS} from "./dados.js";
import * as M from "./motor.js";
// Jogadores de mentirinha: decidem uma ação por vez; o tablet executa com pausa entre elas.
const grupo=i=>CASAS.map((c,j)=>[c,j]).filter(([c])=>CASAS[i].cor&&c.cor===CASAS[i].cor).map(x=>String(x[1]));
const preco=i=>CASAS[i].preco;
// níveis de dificuldade: res=reserva de caixa · cons=reserva para construir · constroi=chance de construir · margem=exigência extra nas ofertas
// penal=multa se a oferta completa o grupo do outro · propria=multa se desmancha grupo dele · emp=valor das empresas · pProp=chance de propor · compra/venda=preços que ele propõe
const NIV={
  facil:{res:.03,quer:.7,cons:3,constroi:.25,margem:-.25,penal:0,propria:.5,emp:.85,pProp:.08,compra:1.4,venda:1.2,solta:false,bloqueia:false},
  medio:{res:.12,quer:1,cons:1,constroi:1,margem:0,penal:.4,propria:1,emp:1,pProp:.18,compra:1.4,venda:2,solta:false,bloqueia:false},
  dificil:{res:.12,quer:1,cons:.3,constroi:1,margem:.15,penal:.9,propria:1.5,emp:1.1,pProp:.25,compra:1.25,venda:2.2,solta:true,bloqueia:true}};
const nv=(s,u)=>NIV[s.j[u].nivel]||NIV.medio;
const reserva=(s,u)=>Math.round((s.regras?.inicial??1500)*nv(s,u).res);
// comprar esta rua impede um jogador de completar o grupo
const bloqueia=(s,u,i)=>{const g=grupo(i);if(g.length<2)return false;const outros=g.filter(k=>k!==String(i)).map(k=>dono(s,k));return outros.every(o=>o&&o!==u)&&new Set(outros).size===1};
const dono=(s,i)=>s.props[i]?.dono;
function tentar(s,uid,q,cartas){
  const c=JSON.parse(JSON.stringify(s));
  try{M.pedido(c,uid,q,cartas);return true}catch{return false}
}
const minhas=(s,u)=>Object.keys(s.props).filter(i=>s.props[i].dono===u);
const completa=(s,u,i,extra=[])=>grupo(i).length>0&&grupo(i).every(k=>k===String(i)||dono(s,k)===u||extra.includes(k));

// avalia uma proposta: devolve a razão entre o que ele recebe e o que entrega, e o limite que exige
function analise(s,u,f){
  const dou=(f.dou||[]).map(String),quero=(f.quero||[]).map(String);
  const p=s.j[u],ini=s.regras?.inicial??1500,devendo=s.dividas.some(d=>d.de===u);
  // quanto o bot precisa de dinheiro: apertado = flexível, folgado = firme
  const aperto=devendo||p.saldo<ini*.15?1:p.saldo>ini*.8?-1:0;
  // empresas valem mais que o preço (folgado 1,7× · normal 1,4× · apertado 1,2×); hipotecada vale menos (desconta o resgate)
  const N=nv(s,u),mult=(aperto>0?1.2:aperto<0?1.7:1.4)*N.emp,emp=quero.some(i=>CASAS[i].t==="emp");
  const valor=i=>preco(i)*(CASAS[i].t==="emp"?mult:1)-(s.props[i]?.hip?M.custoResgate(i):0);
  const fator=aperto>0&&!emp?1.3:1;
  let recebe=dou.reduce((t,i)=>t+valor(i),0)+(f.pago||0)*fator+(f.hc?40:0);
  let entrega=quero.reduce((t,i)=>t+valor(i),0)+(f.peco||0);
  for(const i of dou)if(completa(s,u,i,dou))recebe+=.6*preco(i);
  for(const i of quero){
    if(grupo(i).length&&grupo(i).every(k=>dono(s,k)===u))entrega+=N.propria*preco(i); // desmancha grupo dele
    if(grupo(i).length&&grupo(i).every(k=>k===i||dono(s,k)===f.de||dou.includes(k)))entrega+=N.penal*preco(i); // completa o do outro
  }
  const lim=emp?1:(aperto>0?.85:aperto<0?1.25:1.05)+N.margem; // apertado 0,85 · normal 1,05 · folgado 1,25
  return {recebe,entrega,emp,lim,fator,r:entrega?recebe/entrega:9};
}
function decidir(a,rnd){
  if(a.r>=9)return a.recebe>0;
  if(a.emp)return a.r>=a.lim; // com empresa dele na jogada: ou paga o valor, ou ele nega
  return a.r>=a.lim?true:a.r<a.lim-.3?false:rnd()<(a.r-a.lim+.3)/.3;
}
export function julgar(s,u,f,rnd=Math.random){return decidir(analise(s,u,f),rnd)}
// quando a oferta ficou perto, ele devolve uma contraproposta pedindo a diferença em dinheiro
function contra(s,u,f,cartas,rnd){
  const a=analise(s,u,f);
  if(f.contra||f.hc||a.r>=9||decidir(a,rnd)||a.r<a.lim-.45)return null;
  const falta=a.lim*a.entrega-a.recebe;if(falta<=0||falta>a.entrega*.5)return null;
  const extra=Math.ceil(falta/a.fator/5)*5,liq=(f.pago||0)-(f.peco||0)+extra;
  const q={tipo:"contrapropor",dou:f.quero||[],quero:f.dou||[],pago:liq<0?-liq:0,peco:liq>0?liq:0,hc:false};
  if(q.pago>s.j[u].saldo||q.peco>(s.j[f.de]?.saldo??0))return null;
  return tentar(s,u,q,cartas)?q:null;
}

function dinheiro(s,u,d,cartas){
  if(tentar(s,u,{tipo:"pagar"},cartas))return {f:x=>M.pedido(x,u,{tipo:"pagar"})};
  if(nv(s,u).solta){
    const solta=i=>!grupo(i).length||!grupo(i).every(k=>dono(s,k)===u);
    for(const i of minhas(s,u))if(!s.props[i].hip&&solta(i)&&tentar(s,u,{tipo:"hipotecar",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"hipotecar",i})};
  }
  for(const i of minhas(s,u))if((s.props[i].casas||0)>0&&tentar(s,u,{tipo:"vender",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"vender",i})};
  const hip=minhas(s,u).filter(i=>!s.props[i].hip).sort((a,b)=>CASAS[b].hip-CASAS[a].hip);
  for(const i of hip)if(tentar(s,u,{tipo:"hipotecar",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"hipotecar",i})};
  return {f:x=>M.pedido(x,u,{tipo:"falir"})};
}
let decidido={n:-1,vai:false};
export function proxima(s,cartas,agora=Date.now(),rnd=Math.random){
  if(!s||s.fim)return null;
  const bots=s.ordem.filter(u=>s.j[u].bot&&!s.j[u].fora);
  for(const u of bots){const d=s.dividas.find(x=>x.de===u);if(d)return dinheiro(s,u,d,cartas)}
  for(const u of bots){
    const f=s.ofertas[u];
    if(f){
      const ok=julgar(s,u,f,rnd)&&tentar(s,u,{tipo:"responder",aceito:true},cartas);
      const q=ok?null:contra(s,u,f,cartas,rnd);
      return {f:x=>M.pedido(x,u,q||{tipo:"responder",aceito:ok})}}
  }
  const u=M.atual(s);
  if(!s.j[u].bot||s.dividas.length)return null;
  const p=s.j[u],N=nv(s,u),res=reserva(s,u);
  if(s.fase==="rolar"){
    if(p.preso&&p.habeas)return {f:x=>M.pedido(x,u,{tipo:"habeas"})};
    if(p.preso&&p.saldo>(s.regras?.inicial??1500)*.6&&tentar(s,u,{tipo:"fianca"},cartas))return {f:x=>M.pedido(x,u,{tipo:"fianca"})};
    return {f:x=>M.jogarDados(x,cartas)};
  }
  if(s.fase==="carta")return {f:x=>M.pedido(x,u,{tipo:"virar"})};
  if(s.fase==="comprar"){
    const i=p.pos,ok=p.saldo>=preco(i)&&rnd()<N.quer&&(p.saldo-preco(i)>=res*.5||completa(s,u,i)||(N.bloqueia&&p.saldo-preco(i)>=res*.25&&bloqueia(s,u,i)));
    return {f:x=>M.pedido(x,u,{tipo:ok?"comprar":"passar"})};
  }
  // fase "agir"
  const cand=minhas(s,u).filter(i=>CASAS[i].t==="rua"&&(s.props[i].casas||0)<5&&p.saldo-CASAS[i].casa>=res*N.cons)
    .sort((a,b)=>(s.props[a].casas||0)-(s.props[b].casas||0)||preco(b)-preco(a));
  if(rnd()<N.constroi)for(const i of cand)if(tentar(s,u,{tipo:"construir",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"construir",i})};
  for(const i of minhas(s,u))if(s.props[i].hip&&p.saldo>M.custoResgate(i)+res&&tentar(s,u,{tipo:"resgatar",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"resgatar",i})};
  // proposta rara: só para completar um grupo dele, pagando mais do que vale
  if(s.bp?.n===s.n){
    if(Object.keys(s.ofertas).length&&agora-s.bp.t<60000&&agora-(s.bp.t0||s.bp.t)<300000)return {nop:true}; // espera 60 s (renovados enquanto o outro monta a contraproposta), no máximo 5 min
  }else{
    if(decidido.n!==s.n)decidido={n:s.n,vai:rnd()<N.pProp*(p.saldo<(s.regras?.inicial??1500)*.15?1.6:1)};
    if(decidido.vai){
      for(const i of Object.keys(s.props)){
        const o=dono(s,i),pago=Math.round(preco(i)*N.compra);
        if((CASAS[i].t!=="rua")||o===u||s.j[o]?.bot||s.j[o]?.fora||s.props[i].hip)continue;
        if(!completa(s,u,i)||p.saldo-pago<res)continue;
        const q={tipo:"propor",para:o,dou:[],quero:[i],pago,peco:0,hc:false};
        if(tentar(s,u,q,cartas))return {f:x=>{M.pedido(x,u,q);x.bp={n:s.n,t:Date.now(),t0:Date.now()}}};
      }
      // venda: cobra caro de quem completaria um grupo; apertado de dinheiro, também se desfaz de uma rua solta
      const apertoB=p.saldo<(s.regras?.inicial??1500)*.15,ini=s.regras?.inicial??1500;
      for(const i of minhas(s,u).sort(()=>rnd()-.5)){
        const k=CASAS[i];if(k.t!=="rua"||s.props[i].hip||(s.props[i].casas||0)||completa(s,u,i))continue;
        const humanos=s.ordem.filter(h=>!s.j[h].bot&&!s.j[h].fora);
        const comp=humanos.find(h=>grupo(i).length&&grupo(i).every(g=>g===i||dono(s,g)===h));
        const alvo=comp||(apertoB?humanos[Math.floor(rnd()*humanos.length)]:null);
        if(!alvo)continue;
        const peco=Math.round(preco(i)*(comp?(apertoB?Math.max(1.1,N.venda*.8):N.venda):1.3)/5)*5;
        if(s.j[alvo].saldo<peco)continue;
        const q={tipo:"propor",para:alvo,dou:[i],quero:[],pago:0,peco,hc:false};
        if(tentar(s,u,q,cartas))return {f:x=>{M.pedido(x,u,q);x.bp={n:s.n,t:Date.now(),t0:Date.now()}}};
      }
      decidido.vai=false;
    }
  }
  return {f:x=>s.extra?M.jogarDados(x,cartas):M.encerrar(x)};
}
