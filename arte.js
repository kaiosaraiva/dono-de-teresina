// desenhos originais do jogo, em SVG isométrico
const P=(pts,c,x="")=>`<polygon points="${pts.map(p=>p.join(",")).join(" ")}" fill="${c}" ${x}/>`;
const tom=(hex,f)=>"#"+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,"0")).join("");
// ponto isométrico: x para a direita, y para a esquerda, z para cima
const I=(x,y,z=0)=>[50+(x-y)*.87,42+(x+y)*.5-z];
function caixa(x,y,w,d,h,cor,z=0,janelas=true){
  let s=P([I(x+w,y,z),I(x+w,y+d,z),I(x+w,y+d,z+h),I(x+w,y,z+h)],tom(cor,.72))
   +P([I(x,y+d,z),I(x+w,y+d,z),I(x+w,y+d,z+h),I(x,y+d,z+h)],tom(cor,.9))
   +P([I(x,y,z+h),I(x+w,y,z+h),I(x+w,y+d,z+h),I(x,y+d,z+h)],tom(cor,1.12));
  if(janelas)for(let k=z+3;k<z+h-3;k+=6)for(let j=2;j<w-2;j+=5)s+=P([I(x+j,y+d,k),I(x+j+2.5,y+d,k),I(x+j+2.5,y+d,k+3),I(x+j,y+d,k+3)],"#fff3b0");
  return s;
}
const telhado=(x,y,w,d,h,cor,z)=>P([I(x,y+d,z),I(x+w,y+d,z),I(x+w/2,y+d/2,z+h)],tom(cor,1))+P([I(x+w,y,z),I(x+w,y+d,z),I(x+w/2,y+d/2,z+h)],tom(cor,.75));
const casa=(x,y,c)=>caixa(x,y,13,13,9,"#f3e6cf",0,true)+telhado(x-1,y-1,15,15,8,c,9);
const arvore=(x,y,k=1)=>{const [a,b]=I(x,y);return `<rect x="${a-1}" y="${b-7*k}" width="2" height="${7*k}" fill="#7a4a22"/><circle cx="${a}" cy="${b-10*k}" r="${5.5*k}" fill="#2f8f46"/><circle cx="${a-2}" cy="${b-12*k}" r="${2.8*k}" fill="#52b86a"/>`};
const carro=(x,y,c)=>caixa(x,y,10,6,3,c,1,false)+caixa(x+2,y+1,5,4,3,"#bfe3ff",4,false);
const chao=(c)=>P([I(-2,-2),I(44,-2),I(44,44),I(-2,44)],c)+P([I(-2,44),I(44,44),I(44,44,-4),I(-2,44,-4)],tom(c,.6))+P([I(44,-2),I(44,44),I(44,44,-4),I(44,-2,-4)],tom(c,.45));
const rua=()=>P([I(-2,27),I(44,27),I(44,39),I(-2,39)],"#5b6270")+[2,14,26,38].map(x=>P([I(x,32.6),I(x+5,32.6),I(x+5,33.6),I(x,33.6)],"#fff")).join("");
const svg=c=>`<svg viewBox="0 0 100 90" preserveAspectRatio="xMidYMid meet" class="arte">${c}</svg>`;
const PRED=["#e76f51","#f4a261","#8ab6d6","#e9c46a","#c9ada7","#90be6d","#b56576","#7f95d1"];
const cor=(i,k)=>PRED[(i*3+k*5)%PRED.length];
function avenida(i){
  const t=i%3;
  let s=chao("#9fd27a")+rua();
  if(t===0)s+=caixa(2,3,13,13,24+i%9,cor(i,0))+caixa(19,2,12,12,34-i%7,cor(i,1))+casa(29,13,"#c4452f")+arvore(5,23)+arvore(17,22,.8);
  else if(t===1)s+=casa(2,5,"#c4452f")+caixa(18,3,15,14,18+i%8,cor(i,2))+casa(4,20,"#2f6f9f")+arvore(39,5)+arvore(38,19)+arvore(24,23,.7);
  else s+=caixa(4,2,11,11,38,cor(i,3))+caixa(18,5,11,11,22,cor(i,4))+caixa(31,8,10,12,29,cor(i,5))+arvore(7,21)+arvore(18,22);
  return svg(s+carro(8+i%17,29,["#d62828","#1d4ed8","#f4a11d"][i%3]));
}
const agua=()=>chao("#4da6d9")+[[6,8],[30,4],[12,36],[36,30],[3,26]].map(([x,y])=>P([I(x,y),I(x+7,y),I(x+7,y+1),I(x,y+1)],"#bfe6ff")).join("");
function ponte(tipo){
  let s=agua()+caixa(-2,16,46,11,3,"#8b93a5",6,false)+[6,22,36].map(x=>caixa(x,20,3,3,6,"#6b7280",0,false)).join("");
  const l=(a,b,c="#d0342c",w=1.6)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}"/>`;
  if(tipo==="metal")for(const y of[16,27]){for(let x=-2;x<44;x+=11.5){s+=l(I(x,y,9),I(x+5.75,y,21))+l(I(x+5.75,y,21),I(x+11.5,y,9))}s+=l(I(3.75,y,21),I(38.25,y,21))}
  else{s+=caixa(19,16,3,3,30,"#f1f3fa",9,false);for(const x of[0,6,12,30,36,42])s+=l(I(20,18,38),I(x,24,9),"#ffcf5c",1)}
  return svg(s+carro(10,19,"#1d4ed8"));
}
const praca=(extra)=>svg(chao("#8fcf6b")+P([I(17,-2),I(25,-2),I(25,44),I(17,44)],"#e8dcc0")+P([I(-2,17),I(44,17),I(44,25),I(-2,25)],"#e8dcc0")
  +caixa(14,14,14,14,3,"#cfd6e4",0,false)+extra+arvore(5,6)+arvore(36,6)+arvore(5,36)+arvore(36,36));
const [fx,fy]=I(21,21,3);
const fonte=`<ellipse cx="${fx}" cy="${fy}" rx="9" ry="4.5" fill="#4da6d9"/><path d="M${fx} ${fy}v-15q-9 1-8 11M${fx} ${fy-15}q9 1 8 11" stroke="#8fd3ff" stroke-width="1.8" fill="none"/>`;
const bandeira=`<path d="M${fx} ${fy}v-34" stroke="#eee" stroke-width="1.6"/><path d="M${fx} ${fy-34}l17 3v10l-17-2z" fill="#1f9d55"/><circle cx="${fx+8}" cy="${fy-27}" r="3" fill="#ffd23f"/>`;
const EMP={
 "Petrobras":()=>caixa(4,6,12,12,14,"#d9dde5",0,false)+caixa(20,4,12,12,20,"#d9dde5",0,false)+`<path d="M58 64L68 18L78 64M61 50h14M64 36h8M61 50l11-14M75 50L64 36" stroke="#333" stroke-width="2" fill="none"/>`+carro(8,30,"#1f7a3a"),
 "Equatorial":()=>caixa(3,4,16,14,12,"#8ab6d6")+`<path d="M52 66L62 14L72 66M50 24h24M53 36h18M57 44L69 56M67 44L55 56" stroke="#556" stroke-width="2" fill="none"/><path d="M70 6l-9 17h7l-4 14 14-20h-8l5-11z" fill="#ffd23f" stroke="#b7791f"/>`,
 "Águas do Piauí":()=>[[6,8],[14,8],[6,16],[14,16]].map(([x,y])=>caixa(x,y,2,2,18,"#8a93a6",0,false)).join("")+caixa(4,6,14,14,14,"#3b82c4",18,false)+caixa(24,20,14,12,9,"#e8eef5")+`<path d="M70 22q10 13 0 19q-10-6 0-19z" fill="#38bdf8"/>`,
 "Vale":()=>P([I(2,2),I(26,2),I(14,14,30)],"#b5724a")+P([I(2,26),I(26,2),I(14,14,30)],"#8d5435")+caixa(20,24,14,9,8,"#f2b01e",3,false)+caixa(34,25,6,7,10,"#2f855a",3,false)+arvore(38,6),
 "Ambev":()=>caixa(3,4,24,16,18,"#c8553d")+caixa(8,6,4,4,18,"#8d8d99",18,false)+`<path d="M66 30h7v9l4 6v20H62V45l4-6z" fill="#2f855a" stroke="#fff"/><rect x="62" y="50" width="15" height="7" fill="#ffd23f"/>`,
 "Marko":()=>caixa(6,8,22,18,26,"#4f6bd8")+caixa(30,22,10,10,12,"#a78bfa")+`<rect x="56" y="8" width="30" height="20" rx="3" fill="#111827" stroke="#7dd3fc"/><path d="M63 14l-4 4 4 4M79 14l4 4-4 4M73 13l-4 11" stroke="#7dd3fc" stroke-width="2" fill="none"/>`};
const OUTROS={
 inicio:`${chao("#9fd27a")}${rua()}<path d="M20 28h34V16l28 22-28 22V48H20z" fill="#d62828" stroke="#fff" stroke-width="3"/>`,
 visita:`${chao("#b8c0cc")}${caixa(8,8,26,26,24,"#d9c9a3",0,false)}${[0,1,2,3,4].map(k=>`<line x1="${28+k*4}" y1="${33+k*2.3}" x2="${28+k*4}" y2="${54+k*2.3}" stroke="#333" stroke-width="1.8"/>`).join("")}`,
 prende:`${chao("#b8c0cc")}${rua()}${caixa(6,14,30,14,9,"#1f2a44",2,false)}${caixa(13,15,15,12,8,"#e8eef5",11,false)}${caixa(18,18,6,5,3,"#e11d48",19,false)}<circle cx="34" cy="68" r="5" fill="#111"/><circle cx="58" cy="78" r="5" fill="#111"/>`,
 feriado:`${agua()}${P([I(7,7),I(35,7),I(35,35),I(7,35)],"#f6d68b")}${arvore(12,14,1.3)}<path d="M60 58V30" stroke="#7a4a22" stroke-width="2"/><path d="M42 34q18-22 36 0z" fill="#e63946"/><path d="M52 34q8-24 16 0z" fill="#fff"/><circle cx="82" cy="14" r="9" fill="#ffd23f"/>`,
 sorte:`<circle cx="50" cy="45" r="34" fill="#ffd23f"/><circle cx="50" cy="45" r="28" fill="#1d4ed8"/><text x="50" y="62" font-size="50" font-weight="900" text-anchor="middle" fill="#fff">?</text>`,
 paga:`${[0,1,2,3].map(k=>`<ellipse cx="36" cy="${68-k*7}" rx="18" ry="7" fill="#e0a526" stroke="#8a5a00"/>`).join("")}<path d="M70 66V24m-13 14l13-16 13 16" stroke="#c1121f" stroke-width="8" fill="none"/>`,
 recebe:`${[0,1,2,3].map(k=>`<ellipse cx="36" cy="${68-k*7}" rx="18" ry="7" fill="#e0a526" stroke="#8a5a00"/>`).join("")}<path d="M70 22v42m-13-14l13 16 13-16" stroke="#15803d" stroke-width="8" fill="none"/>`};
export function arte(c,i){
  if(c.t==="emp")return svg(chao("#b9dba0")+EMP[c.n]());
  if(c.t!=="rua")return svg(OUTROS[c.t]);
  if(c.n==="Ponte Metálica")return ponte("metal");
  if(c.n.startsWith("Ponte"))return ponte("cabo");
  if(c.n.startsWith("Pr. "))return praca(c.n.includes("Bandeira")?bandeira:fonte);
  return avenida(i);
}
