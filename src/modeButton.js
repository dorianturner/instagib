import {seconds,modeName,killLimit} from './modes'

export function modeButton(mode){
 const b=document.createElement('button'),minutes=seconds(mode)/60
 b.className='rules'
 b.dataset.mode=mode
 b.setAttribute('aria-label',modeName(mode)+', '+minutes+' minutes, first to '+killLimit(mode)+' kills')
 const ticks=Array.from({length:60},(_,i)=>
  `<path transform="rotate(${6*i} 50 55)" d="M50 20v${i%5?3:7}" stroke-width="${i%5?1:2.5}"/>`).join('')
 b.innerHTML=`<span>${modeName(mode)}</span>
 <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="#daa765">
 <circle cx="50" cy="9" r="7.5" stroke-width="3"/><path d="M43 12h14v6H43zM40 15h20" fill="#936133"/>
 <circle cx="50" cy="55" r="42" fill="#472815" stroke-width="3"/>
 <circle cx="50" cy="55" r="38" fill="#140e0d" stroke="#ffdf96" stroke-width="2"/>
 ${ticks}
 <circle cx="50" cy="55" r="27" stroke="#715036"/>
 <path d="M46 35l4-6 4 6-4 6zM46 75l4 5 4-5-4-6z" fill="#e7ab63"/>
 <text x="50" y="66" text-anchor="middle" textLength="60" lengthAdjust="spacingAndGlyphs">${minutes}:00</text></svg>
 <svg aria-hidden="true" viewBox="0 0 100 100" stroke="#ecc48a" stroke-width="2" fill="#24150f">
 <path d="M30 84L7 94 9 87 3 84 25 74M70 84L93 94 91 87 97 84 75 74M21 32L5 22 11 20 10 12 25 22M79 32L95 22 89 20 90 12 75 22"/>
 <path d="M50 7Q19 6 15 34L17 50 23 59 19 68 24 75 32 76 37 91 50 95 63 91 68 76 76 75 81 68 77 59 83 50 85 34Q81 6 50 7Z" fill="#b58b57"/>
 <path d="M21 44Q15 12 50 12Q85 12 79 44L71 50 51 56 28 49Z" fill="#2a1813" stroke="#614024"/>
 <path d="M24 51Q34 50 47 58Q43 74 29 67Z M76 51Q66 50 53 58Q57 74 71 67Z M50 65L44 77 50 75 56 77Z" fill="#0c0707" stroke="#673c25"/>
 <path d="M35 82L50 84 65 82M40 79l2 13M46 80v13M54 80v13M60 79l-2 13M36 11l-5 7 4 3-7 6M77 28l-5 6 3 3-5 8" stroke="#452519" fill="none"/>
 <text x="50" y="45" text-anchor="middle">${killLimit(mode)}</text></svg>`
 return b
}
