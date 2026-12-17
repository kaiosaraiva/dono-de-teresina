import {CASAS} from "./dados.js";
import {fmt,custoResgate} from "./motor.js";
import {arte} from "./arte.js";
import {h} from "./util.js";
const viradas=new Set();
// frente com o desenho, verso com a tabela; toque vira
export function cartao(i,legenda="Toque para virar"){
  i=String(i);
  const k=CASAS[i],linha=(a,b)=>h("p",{},h("span",{},a),h("b",{},b));
  const el=h("div",{class:"carta3d"+(viradas.has(i)?" virada":""),style:"--c:"+(k.cor||"#27408b"),onclick:()=>{viradas.has(i)?viradas.delete(i):viradas.add(i);el.classList.toggle("virada")}},
    h("div",{class:"face frente"},h("header",{},k.n),h("div",{class:"desenho",html:arte(k,+i)}),h("b",{},fmt(k.preco)),h("small",{},legenda)),
    h("div",{class:"face verso"},h("header",{},k.n),k.t==="emp"?[h("p",{class:"meio-txt"},"Lucros a receber: soma dos dados multiplicada por"),linha("",fmt(k.mult))]
      :[linha("Aluguel",fmt(k.alug[0])),[1,2,3,4].map(q=>linha(q+(q>1?" casas":" casa"),fmt(k.alug[q]))),linha("Hotel",fmt(k.alug[5])),h("hr"),linha("Comprar casa",fmt(k.casa)),linha("Comprar hotel",fmt(k.casa))],
      linha("Hipoteca",fmt(k.hip)),linha("Resgate",fmt(custoResgate(i)))));
  return el;
}
