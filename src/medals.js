const milestones=new Map([[2,'Bloodlust'],[3,'Unholy'],[4,'Merciless'],[5,'Slaughter'],[7,'Apocalypse'],[10,'Godlike'],[15,'Immortal'],[20,'Perfect']])
export function medals(s){
 const earned=[]
 const add=(condition,name)=>{if(condition)earned.push(name)}
 const streak=milestones.get(s.streak)
 add(streak&&s.streak>=7,streak)
 add(s.broken>=5,'Kingslayer')
 add(s.heads===3,'The Inquisitor')
 add(s.head,'Headshot')
 add(s.low,'Crotch Shot')
 add(s.air&&s.flying,'Dogfight')
 add(s.thread,'Thread the Needle')
 add(s.distance>=32,'Longshot')
 add(s.air,'Midair')
 add(s.flying&&!s.air,'Grounded')
 add(s.distance<4,'Point Blank')
 add(s.closeCall,'Reversal')
 add(s.flick,'Flickshot')
 add(s.quick,'Quicksilver')
 add(s.fast,'Hypersonic')
 add(s.last,'Last Rites')
 add(s.revenge,'Revenge')
 add(s.chain>=3,'Untouchable')
 add(streak&&s.streak<7,streak)
 return earned
}
