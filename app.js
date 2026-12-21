import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getDatabase,ref,get,set,update,remove,push,onValue} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {FIREBASE} from "./dados.js";
import {VERSAO} from "./versao.js";
import {tablet} from "./tablet.js";
import {celular} from "./celular.js";
import {h,aviso,aplicar} from "./util.js";

const app=initializeApp(FIREBASE),auth=getAuth(app),db=getDatabase(app);
const auth2=getAuth(initializeApp(FIREBASE,"cadastro")); // cria jogadores sem deslogar o master
const email=u=>u.trim().toLowerCase()+"@donodeteresina.app";
const fb={
  get:async p=>(await get(ref(db,p))).val(),
  set:(p,v)=>set(ref(db,p),v),
  update:v=>update(ref(db),v),
  del:p=>remove(ref(db,p)),
  push:(p,v)=>push(ref(db,p),v),
  ouvir:(p,f)=>onValue(ref(db,p),s=>f(s.val()),e=>aviso("Sem acesso: "+e.message)),
  criar:async(usuario,senha)=>{const {user}=await createUserWithEmailAndPassword(auth2,email(usuario),senha);await signOut(auth2);return user.uid},
  sair:()=>signOut(auth)
};
aplicar();
import "./atualiza.js";
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});

let parar=[];
onAuthStateChanged(auth,async user=>{
  parar.forEach(f=>f());parar=[];aviso("");
  const raiz=document.getElementById("app");
  if(!user){
    const u=h("input",{placeholder:"Usuário",autocapitalize:"none",required:true}),s=h("input",{type:"password",placeholder:"Senha",required:true});
    raiz.replaceChildren(h("div",{class:"noite"},h("img",{class:"logo entrada",src:"logo.svg",alt:"Dono de Teresina"}),
      h("form",{class:"box",onsubmit:e=>{e.preventDefault();signInWithEmailAndPassword(auth,email(u.value),s.value).catch(()=>aviso("Não entrou. Confira usuário, senha e internet."))}},u,s,h("button",{},"Entrar")),h("p",{class:"centro"},"Versão "+VERSAO)));
    return;
  }
  try{
    if(await fb.get("admins/"+user.uid)===true)parar=await tablet(raiz,fb);
    else{
      const p=await fb.get("players/"+user.uid);
      if(!p?.ativo){await signOut(auth);return aviso("Este acesso foi desativado.")}
      parar=celular(raiz,fb,user.uid);
    }
  }catch(e){aviso("Erro: "+e.message)}
});
