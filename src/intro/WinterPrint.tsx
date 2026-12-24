const snow='#fff0de',night='#30213f',gold='#ffcf82',red='#c04d60'
const scenes=[
 <g key="1"><path fill="#93526b" d="M22 101V62L58 30L95 62V101Z"/><path fill={night} d="M47 103V73H68V103ZM73 39V20H84V49Z"/><path fill={snow} d="M9 66L58 20L108 66L101 73L58 35L16 73Z"/><path fill={gold} d="M28 69H40V83H28ZM75 69H88V83H75Z"/></g>,
 <g key="2"><path fill={night} d="M34 71H87V89H34Z"/><circle cx="60" cy="52" r="30" fill={snow}/><circle cx="51" cy="51" r="3"/><circle cx="69" cy="51" r="3"/><path fill="#f49349" d="M59 55L80 61L58 63Z"/><path fill={red} d="M28 40Q57 -5 95 18L79 22L88 32ZM30 72L89 70V82H73L82 104H67L57 83H30Z"/><circle cx="93" cy="16" r="7" fill={snow}/></g>,
 <g key="3"><path fill={night} d="M55 106V41L63 36L105 2L114 8L63 47V106Z"/><path stroke={night} strokeWidth="3" d="M85 23V46"/><path fill={gold} stroke={night} strokeWidth="5" d="M68 51L84 39L101 51L95 79H74Z"/><circle cx="85" cy="62" r="9" fill={snow}/></g>,
 <g key="4"><path fill={night} d="M60 13L86 56H75L97 82H83L104 101H16L37 82H23L45 56H34Z"/><path fill={gold} d="M60 4L64 13L75 14L67 21L69 31L60 25L51 31L53 21L45 14L56 13Z"/><path d="M40 51Q55 65 80 49M32 77Q62 89 88 67" fill="none" stroke={gold} strokeWidth="3"/></g>,
 <g key="5"><path stroke={gold} strokeWidth="4" d="M60 0V41"/><circle cx="60" cy="66" r="36" fill={red} stroke={gold} strokeWidth="4"/><path d="M25 63L42 53L60 72L78 53L95 63M29 80H91" fill="none" stroke={snow} strokeWidth="5"/><path fill={gold} d="M50 23H70V35H50Z"/></g>,
 <g key="6"><path stroke={snow} strokeWidth="8" fill="none" d="M76 59C115 42 116 90 74 84"/><path fill={red} d="M19 49H84Q87 101 63 101H41Q18 100 19 49Z"/><ellipse cx="51" cy="50" rx="31" ry="6" fill={night}/><path stroke={snow} strokeWidth="4" fill="none" d="M40 43C25 28 55 28 40 13M60 43C43 28 79 28 61 13"/><path fill={snow} d="M51 72C33 56 30 79 51 89C71 78 69 57 51 72Z"/></g>,
 <g key="7"><path fill={night} d="M13 85H107L97 102H25ZM56 20H60V89H56Z"/><path fill={snow} d="M53 24L16 78H53ZM64 35L99 78H64Z"/><path fill={red} d="M60 19L85 25L60 31Z"/></g>,
 <g key="8"><path fill={red} d="M21 86V42H97V86Z"/><path fill={snow} d="M17 43L59 15L101 43L60 73Z"/><path fill={gold} d="M21 86L59 59L97 86Z"/><path fill={night} d="M59 52C39 36 38 59 59 68C80 59 79 36 59 52Z"/></g>,
 <g key="9"><path fill={red} d="M23 50H97V102H23Z"/><path fill={gold} d="M16 41H104V57H16ZM52 46H68V103H52Z"/><path stroke={gold} strokeWidth="6" fill="none" d="M60 43C-4 20 45 1 60 43C76 0 122 21 60 43Z"/></g>,
 <g key="10"><path fill={night} d="M51 35H69L74 100H46Z"/><path fill={gold} d="M51 33L0 9V56ZM69 33L120 9V56Z"/><path fill={red} d="M42 26L60 10L78 26ZM49 54H71V68H49Z"/><path fill={snow} d="M53 26H67V40H53Z"/></g>,
 <g key="11"><path fill={red} d="M37 29Q33 9 61 16Q94 17 85 36L76 81Q60 97 44 80Z"/><path fill={snow} d="M45 21Q59 4 75 21L66 81H54Z"/><path fill={night} d="M50 85H70L66 100H54Z"/></g>,
 <g key="12" fill={gold}><path d="M61 10L69 45L105 51L70 60L61 98L52 60L16 51L52 44Z"/><path fill={snow} d="M61 32L65 48L80 52L65 55L61 71L57 55L41 52L57 48Z"/></g>,
]
export function WinterPrint({index}:{index:number}){
 return <svg viewBox="0 0 120 120" aria-hidden="true">
  <circle cx={index%2?22:95} cy="22" r="12" fill="#ffdfbb" opacity=".7"/>
  <path d="M0 89L24 56L61 88L96 59L120 88V120H0Z" fill="#775577" opacity=".72"/>
  <path d="M0 95Q30 78 65 95T120 90V120H0Z" fill="#f7d8df"/>
  {scenes[index]}
  <path d="M0 105Q28 98 60 104T120 101V120H0Z" fill={snow}/>
  <path d="M12 30h3v3h-3zM98 43h3v3h-3zM18 70h2v2h-2zM76 8h2v2h-2z" fill="#fff"/>
 </svg>
}
