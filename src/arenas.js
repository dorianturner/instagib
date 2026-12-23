// Shared by the renderer, spawn selection and the duel relay.
export const width=1.4,height=1.6,player=.85,gravity=36,boostCooldown=.72,launchSpeed=38,runSpeed=16.275,spawnProtection=1
export const original=[
 {name:'Cathedral',starts:[[0,0,22],[0,0,-22]],spawns:[[18,5.6,0],[-18,5.6,0],[10,12.15,-4],[-10,12.15,4],[28,3.4,15],[-28,3.4,-15],[19,6.5,-26],[-19,6.5,26]]},
 {name:'The Bellfoundry',starts:[[-24,0,0],[24,0,0]],spawns:[[0,8,24],[0,8,-24],[16,5,17],[-16,5,-17],[16,5,-17],[-16,5,17],[0,0,-14],[0,0,14]],
 routes:[[-24,0,0],[24,0,0],[0,0,14],[0,0,-14],[-17,0,-5],[17,0,5],[-17,0,5],[17,0,-5],[7,0,16],[-7,0,-16],[0,10,0],[-17,5,17],[17,5,-17],[0,8,24],[0,8,-24]]},
 {name:'Mourning Court',starts:[[-24,0,6],[24,0,-6]],spawns:[[-21,5,-22],[21,5,22],[-16,0,12],[16,0,-12],[0,0,18],[0,0,-18],[-30,5,-5],[30,5,5]],
 routes:[[-24,0,6],[24,0,-6],[0,0,0],[0,9,0],[-16,0,11],[16,0,-11],[-8,0,-12],[8,0,12],[0,0,-18],[0,0,18],[-30,5,-5],[30,5,5],[-16,5,-22],[16,5,22],[-10,0,-1],[10,0,1]]},
 {name:'Twin Saints',ceiling:46,starts:[[-30,0,-3],[30,0,3]],
 spawns:[[-23,5,-4],[23,5,4],[-12,0,14],[12,0,-14],[-9,0,-14],[9,0,14],[-2,12,-8.95],[2,12,8.95]],
 routes:[[-30,0,-3],[30,0,3],[-23,5,-4],[23,5,4],[-13,0,12],[13,0,-12],[-10,0,-14],[10,0,14],[-5,0,-3],[5,0,3],[-2,12,-8.95],[2,12,8.95],[-26,0,10],[26,4,-10.9],[0,0,0],[-20.3,0,-14.42],[-19,.4,10.65],[21,2.4,-10.9],[21,2.13,12.92]]}
]

const expand=([x,y,z])=>[x*width,y*height,z*width]
export const arenas=original.map(a=>({...a,ceiling:(a.ceiling??27)*height,
 starts:a.starts.map(expand),spawns:a.spawns.map(expand),routes:a.routes?.map(expand)}))
export const validMap=n=>Number.isInteger(n)&&n>=0&&n<arenas.length
export function winner(votes,random=Math.random,exclude=-1){
 const counts=arenas.map((_,i)=>i===exclude?-1:votes.filter(v=>v===i).length)
 const top=Math.max(...counts),tied=counts.flatMap((n,i)=>i!==exclude&&n===top?[i]:[])
 return tied[Math.floor(random()*tied.length)]
}
