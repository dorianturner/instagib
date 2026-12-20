// Shared by the renderer, spawn selection and the duel relay.
export const arenas=[
 {name:'Cathedral',starts:[[0,0,22],[0,0,-22]],spawns:[[18,5.6,0],[-18,5.6,0],[10,12.15,-4],[-10,12.15,4],[28,3.4,15],[-28,3.4,-15],[19,6.5,-26],[-19,6.5,26]]},
 {name:'The Bellfoundry',starts:[[-24,0,0],[24,0,0]],spawns:[[0,8,24],[0,8,-24],[16,5,17],[-16,5,-17],[16,5,-17],[-16,5,17],[0,0,-14],[0,0,14]],
 routes:[[-24,0,0],[24,0,0],[0,0,14],[0,0,-14],[-17,0,-5],[17,0,5],[-17,0,5],[17,0,-5],[7,0,16],[-7,0,-16],[0,10,0],[-17,5,17],[17,5,-17],[0,8,24],[0,8,-24]]},
 {name:'Mourning Court',starts:[[-24,0,6],[24,0,-6]],spawns:[[-21,5,-22],[21,5,22],[-16,0,12],[16,0,-12],[0,0,18],[0,0,-18],[-30,5,-5],[30,5,5]],
 routes:[[-24,0,6],[24,0,-6],[0,0,0],[0,9,0],[-16,0,11],[16,0,-11],[-8,0,-12],[8,0,12],[0,0,-18],[0,0,18],[-30,5,-5],[30,5,5],[-16,5,-22],[16,5,22],[-10,0,-1],[10,0,1]]}
]
export const validMap=n=>Number.isInteger(n)&&n>=0&&n<arenas.length
export function winner(votes,random=Math.random){
 const counts=arenas.map((_,i)=>votes.filter(v=>v===i).length)
 const top=Math.max(...counts),tied=counts.flatMap((n,i)=>n===top?[i]:[])
 return tied[Math.floor(random()*tied.length)]
}
