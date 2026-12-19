export function h(tag,at={},...filhos){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(at)){
    if(k==="html")e.innerHTML=v; // só para desenhos fixos do próprio jogo
    else if(k.startsWith("on"))e[k]=v;
    else if(v!==false&&v!=null)e.setAttribute(k,v===true?"":v);
  }
  e.append(...filhos.flat(Infinity).filter(x=>x!==null&&x!==undefined&&x!==false));
  return e;
}
let t;
export function aviso(m,tipo){const a=document.getElementById("aviso");a.dataset.t=tipo||"";a.textContent=m;clearTimeout(t);if(m)t=setTimeout(()=>a.textContent="",5000)}
export function prefs(){try{return {tema:"escuro",letra:16,som:true,acesa:true,zoom:true,pausa:6,bot:3.5,...JSON.parse(localStorage.getItem("prefs"))}}catch{return {tema:"escuro",letra:16,som:true,acesa:true,zoom:true,pausa:6,bot:3.5}}}
export function salvarPrefs(p){try{localStorage.setItem("prefs",JSON.stringify(p))}catch{}aplicar(p)}
export function aplicar(p=prefs()){document.documentElement.dataset.tema=p.tema;document.documentElement.style.setProperty("--f",p.letra+"px")}
let ac;
addEventListener("pointerdown",()=>{try{ac??=new AudioContext();ac.resume()}catch{}});
export function bipe(){
  if(!prefs().som)return;
  try{ac??=new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);g.gain.value=.08;o.frequency.value=660;o.start();o.stop(ac.currentTime+.12)}catch{}
}
