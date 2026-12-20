export const descriptions={
 Headshot:'Strike the head',
 Crotchshot:'Strike below the belt',
 Longshot:'Kill from 32 units or farther',
 Flickshot:'Turn 32° in 150 ms and kill',
 Killstreak:'Three kills in one life, then every third kill'
}
export function medals(s){
 const earned=[]
 if(s.head)earned.push('Headshot')
 else if(s.low)earned.push('Crotchshot')
 if(s.distance>=32)earned.push('Longshot')
 if(s.flick)earned.push('Flickshot')
 if(s.streak>0&&s.streak%3===0)earned.push('Killstreak')
 return earned
}
