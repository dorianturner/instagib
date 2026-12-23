// Purely visual choices, all available from the start. None of them touches
// aim, movement, visibility or timing.
export const trails=[
 {name:'Ember'},
 {name:'Frost',color:0x6fdcff},
 {name:'Venom',color:0x8dff4a},
 {name:'Amethyst',color:0xc27bff},
 {name:'Sunlance',color:0xffd75e}
]
export const finishes=[
 {name:'Relic'},
 {name:'Bone',color:0xe8dcc0,iron:0xcfc3a6,ebony:0x5d5446,wood:0xa89878,gold:0xf4e8c8,steel:0xffffff,rune:0xfff0c8},
 {name:'Moonsilver',color:0xa9c4e8,iron:0x8193b4,ebony:0x25304a,wood:0x3a4a6c,gold:0xd5e3f5,steel:0xf4f8ff,rune:0x9fd0ff},
 {name:'Gilded',color:0xffc24a,iron:0xb87a22,ebony:0x4a2a0c,wood:0x6b1420,gold:0xffd36b,steel:0xfff0c0,rune:0xfff2a8},
 {name:'Bloodglass',color:0xd0142f,iron:0x8a0f22,ebony:0x24050c,wood:0x3a0710,gold:0xff4a55,steel:0xffb0b4,rune:0xff4058}
]
export const deaths=[
 {name:'Shatter'},
 {name:'Ashfall',color:0x9a938e,amount:.85,fall:3},
 {name:'Soulfire',color:0x30ffb8,amount:.8,fall:11},
 {name:'Ascension',color:0xffcf70,amount:.75,fall:-6}
]
export const shelves={trail:trails,finish:finishes,death:deaths}
const storageKey='vesper.armoury'
const equipped={trail:0,finish:0,death:0}
export const choice=kind=>shelves[kind][equipped[kind]]
export const look=()=>[equipped.trail,equipped.death]
// A rival's selection arrives over the network. Unknown values fall back.
export const readLook=m=>({trail:trails[m?.[0]]||trails[0],death:deaths[m?.[1]]||deaths[0]})
try{
 const data=JSON.parse(localStorage.getItem(storageKey))
 for(const kind of Object.keys(equipped))if(shelves[kind][data?.equipped?.[kind]])equipped[kind]=data.equipped[kind]
}catch{}
export function equip(kind,i){
 if(!shelves[kind]?.[i])return
 equipped[kind]=i
 try{localStorage.setItem(storageKey,JSON.stringify({equipped}))}catch{}
}
