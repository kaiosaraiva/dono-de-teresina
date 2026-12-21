// As 20 conquistas. Os números do perfil (e) vêm do cadastro de cada jogador; picoMax e valores em milhares.
export const CONQ=[
  {id:"estreante",ic:"🎲",nome:"Estreante",desc:"Jogue sua primeira partida.",ok:e=>(e.jogos||0)>=1},
  {id:"veterano",ic:"🎖️",nome:"Veterano",desc:"Jogue 10 partidas.",ok:e=>(e.jogos||0)>=10},
  {id:"primeira",ic:"🏆",nome:"Primeira vitória",desc:"Vença uma partida.",ok:e=>(e.vitorias||0)>=1},
  {id:"bicampeao",ic:"✌️",nome:"Bicampeão",desc:"Vença 2 partidas seguidas.",ok:e=>(e.melhorSeq||0)>=2},
  {id:"sequencia",ic:"🔥",nome:"Sequência de fogo",desc:"Vença 3 partidas seguidas.",ok:e=>(e.melhorSeq||0)>=3},
  {id:"campeao",ic:"🥇",nome:"Campeão",desc:"Some 5 vitórias.",ok:e=>(e.vitorias||0)>=5},
  {id:"dez",ic:"🌟",nome:"Dez vitórias",desc:"Some 10 vitórias.",ok:e=>(e.vitorias||0)>=10},
  {id:"lenda",ic:"👑",nome:"Lenda",desc:"Some 20 vitórias.",ok:e=>(e.vitorias||0)>=20},
  {id:"rico",ic:"💰",nome:"Rico",desc:"Chegue a R$ 3 milhões de patrimônio.",ok:e=>(e.picoMax||0)>=3000},
  {id:"magnata",ic:"💎",nome:"Magnata",desc:"Chegue a R$ 5 milhões de patrimônio.",ok:e=>(e.picoMax||0)>=5000},
  {id:"colecionador",ic:"🏘️",nome:"Colecionador",desc:"Tenha 8 propriedades de uma vez.",ok:e=>(e.maxProps||0)>=8},
  {id:"cidade",ic:"🏙️",nome:"Dono da cidade",desc:"Tenha 12 propriedades de uma vez.",ok:e=>(e.maxProps||0)>=12},
  {id:"empresario",ic:"🏭",nome:"Empresário",desc:"Tenha 4 empresas de uma vez.",ok:e=>(e.maxEmp||0)>=4},
  {id:"empresas",ic:"🏢",nome:"Dono das empresas",desc:"Tenha as 6 empresas de uma vez.",ok:e=>(e.maxEmp||0)>=6},
  {id:"hotel",ic:"🏨",nome:"Hotel",desc:"Construa um hotel.",ok:e=>!!e.hotel},
  {id:"negociador",ic:"🤝",nome:"Negociador",desc:"Feche 10 negócios.",ok:e=>(e.negocios||0)>=10},
  {id:"semhip",ic:"🛡️",nome:"Sem hipoteca",desc:"Vença sem nunca ter hipotecado.",ok:e=>!!e.semHip},
  {id:"cobrador",ic:"💸",nome:"Cobrador",desc:"Receba R$ 500 mil de aluguel de uma vez.",ok:e=>(e.maiorAl||0)>=500},
  {id:"dominador",ic:"🚀",nome:"Dominador",desc:"Vença com o dobro do patrimônio do 2º colocado.",ok:e=>!!e.dominou},
  {id:"doutor",ic:"⚖️",nome:"Doutor da lei",desc:"Use o Habeas Corpus 3 vezes.",ok:e=>(e.habeas||0)>=3}
];
