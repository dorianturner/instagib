export function title(n){
 return n>=20?'Perfect':n>=15?'Immortal':n>=10?'Godlike':n>=7?'Apocalypse':n>=5?'Slaughter':n>=4?'Merciless':n>=3?'Unholy':n>=2?'Bloodlust':''
}
export function medal(s){
 const {head,air,flying,revenge,fast,last,quick,flick,distance,closeCall,thread,low,broken,heads,chain}=s
 const long=distance>=32
 const name=
 s.perfect?'Perfect':
 last&&s.winning?'Deus Ex Machina':
 heads>=3?'The Inquisitor':
 head&&air&&flying?'Ascension':
 head&&closeCall?'Absolution':
 head&&air?'Divine Intervention':
 head&&flick?'Execution':
 head&&long?'Judgement':
 air&&fast?'Fallen Angel':
 broken>=5?'Kingslayer':
 low?'Crotch Shot':
 head?'Headshot':
 last?'Last Rites':
 thread?'Thread the Needle':
 air&&flying?'Dogfight':
 closeCall?'Reversal':
 chain>=3?'Untouchable':
 quick?'Quicksilver':
 flick?'Flickshot':
 air?'Airstrike':
 flying?'Grounded':
 fast?'Hypersonic':
 long?'Deadeye':
 distance<4?'Point Blank':
 revenge?'Payback':''
 const style=broken>=5?6:head?1:air&&flying?3:air?0:low?4:long||quick?2:fast||flick?5:chain>=3?6:-1
 return {name,style,glyphs:(air?'↑ ':'')+(head?'♛ ':'')+(flying?'↓ ':'')+(flick?'✧ ':'')+(long?'◇ ':'')+(thread?'⟡ ':'')+(broken>=5?'♜':'')}
}
