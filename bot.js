import {CASAS} from "./dados.js";
import * as M from "./motor.js";
// Jogadores de mentirinha: decidem uma ação por vez; o tablet executa com pausa entre elas.
const grupo=i=>CASAS.map((c,j)=>[c,j]).filter(([c])=>CASAS[i].cor&&c.cor===CASAS[i].cor).map(x=>String(x[1]));
const preco=i=>CASAS[i].preco;
const reserva=s=>Math.round((s.regras?.inicial??1500)*.12);
const dono=(s,i)=>s.props[i]?.dono;
function tentar(s,uid,q,cartas){
  const c=JSON.parse(JSON.stringify(s));
  try{M.pedido(c,uid,q,cartas);return true}catch{return false}
}
const minhas=(s,u)=>Object.keys(s.props).filter(i=>s.props[i].dono===u);
const completa=(s,u,i,extra=[])=>grupo(i).length>0&&grupo(i).every(k=>k===String(i)||dono(s,k)===u||extra.includes(k));

// avalia uma proposta: aceita o que sai no lucro, recusa o que sai no prejuízo, perto do equilíbrio decide na sorte
export function julgar(s,u,f,rnd=Math.random){
  const dou=(f.dou||[]).map(String),quero=(f.quero||[]).map(String);
  const p=s.j[u],ini=s.regras?.inicial??1500,devendo=s.dividas.some(d=>d.de===u);
  // quanto o bot precisa de dinheiro: apertado = flexível, folgado = firme
  const aperto=devendo||p.saldo<ini*.15?1:p.saldo>ini*.8?-1:0;
  // empresas valem mais que o preço (folgado 1,7× · normal 1,4× · apertado 1,2×); hipotecada vale menos (desconta o resgate)
  const mult=aperto>0?1.2:aperto<0?1.7:1.4;
  const valor=i=>preco(i)*(CASAS[i].t==="emp"?mult:1)-(s.props[i]?.hip?M.custoResgate(i):0);
  let recebe=dou.reduce((t,i)=>t+valor(i),0)+(f.pago||0)*(aperto>0&&!quero.some(i=>CASAS[i].t==="emp")?1.3:1)+(f.hc?40:0);
  let entrega=quero.reduce((t,i)=>t+valor(i),0)+(f.peco||0);
  for(const i of dou)if(completa(s,u,i,dou))recebe+=.6*preco(i);
  for(const i of quero){
    if(grupo(i).length&&grupo(i).every(k=>dono(s,k)===u))entrega+=1.0*preco(i); // desmancha grupo dele
    if(grupo(i).length&&grupo(i).every(k=>k===i||dono(s,k)===f.de||dou.includes(k)))entrega+=.4*preco(i); // completa o do outro
  }
  if(!entrega)return recebe>0;
  const r=recebe/entrega;
  if(quero.some(i=>CASAS[i].t==="emp"))return r>=1; // com empresa dele na jogada: ou paga o valor, ou ele nega
  const lim=aperto>0?.85:aperto<0?1.25:1.05; // apertado 0,85 · normal 1,05 · folgado 1,25
  return r>=lim?true:r<lim-.3?false:rnd()<(r-lim+.3)/.3;
}

function dinheiro(s,u,d,cartas){
  if(tentar(s,u,{tipo:"pagar"},cartas))return {f:x=>M.pedido(x,u,{tipo:"pagar"})};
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
    if(f){const ok=julgar(s,u,f,rnd)&&tentar(s,u,{tipo:"responder",aceito:true},cartas);return {f:x=>M.pedido(x,u,{tipo:"responder",aceito:ok})}}
  }
  const u=M.atual(s);
  if(!s.j[u].bot||s.dividas.length)return null;
  const p=s.j[u],res=reserva(s);
  if(s.fase==="rolar"){
    if(p.preso&&p.habeas)return {f:x=>M.pedido(x,u,{tipo:"habeas"})};
    if(p.preso&&p.saldo>(s.regras?.inicial??1500)*.6&&tentar(s,u,{tipo:"fianca"},cartas))return {f:x=>M.pedido(x,u,{tipo:"fianca"})};
    return {f:x=>M.jogarDados(x,cartas)};
  }
  if(s.fase==="carta")return {f:x=>M.pedido(x,u,{tipo:"virar"})};
  if(s.fase==="comprar"){
    const i=p.pos,ok=p.saldo>=preco(i)&&(p.saldo-preco(i)>=res*.5||completa(s,u,i));
    return {f:x=>M.pedido(x,u,{tipo:ok?"comprar":"passar"})};
  }
  // fase "agir"
  const cand=minhas(s,u).filter(i=>CASAS[i].t==="rua"&&(s.props[i].casas||0)<5&&p.saldo-CASAS[i].casa>=res)
    .sort((a,b)=>(s.props[a].casas||0)-(s.props[b].casas||0)||preco(b)-preco(a));
  for(const i of cand)if(tentar(s,u,{tipo:"construir",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"construir",i})};
  for(const i of minhas(s,u))if(s.props[i].hip&&p.saldo>M.custoResgate(i)+res&&tentar(s,u,{tipo:"resgatar",i},cartas))return {f:x=>M.pedido(x,u,{tipo:"resgatar",i})};
  // proposta rara: só para completar um grupo dele, pagando mais do que vale
  if(s.bp?.n===s.n){
    if(Object.keys(s.ofertas).length&&agora-s.bp.t<30000)return {nop:true};
  }else{
    if(decidido.n!==s.n)decidido={n:s.n,vai:rnd()<.18};
    if(decidido.vai){
      for(const i of Object.keys(s.props)){
        const o=dono(s,i),pago=Math.round(preco(i)*1.4);
        if((CASAS[i].t!=="rua")||o===u||s.j[o]?.bot||s.j[o]?.fora||s.props[i].hip)continue;
        if(!completa(s,u,i)||p.saldo-pago<res)continue;
        const q={tipo:"propor",para:o,dou:[],quero:[i],pago,peco:0,hc:false};
        if(tentar(s,u,q,cartas))return {f:x=>{M.pedido(x,u,q);x.bp={n:s.n,t:Date.now()}}};
      }
      decidido.vai=false;
    }
  }
  return {f:x=>s.extra?M.jogarDados(x,cartas):M.encerrar(x)};
}
