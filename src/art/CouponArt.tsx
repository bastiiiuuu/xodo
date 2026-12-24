import dates from './dates.webp'
import memories from './memories.webp'

// Center each vignette independently to allow for uneven margins in the artwork.
const centers = [
  162,480,807,1130,1453, 153,484,806,1127,1444, 172,482,783,1097,1435,
  163,491,804,1130,1449, 161,482,807,1133,1458, 163,481,791,1126,1443,
]
export function CouponArt({id}:{id:number}) {
  const i=id-1
  const row=Math.floor(i/5)
  const cy=[165,480,803,158,480,802][row]
  const side=316
  return <span className="cameo" aria-hidden="true" data-art={id}>
    <span style={{
      backgroundImage:'url('+(i<15?dates:memories)+')',
      backgroundSize:1619/side*100+'% auto',
      backgroundPosition:(centers[i]-side/2)/(1619-side)*100+'% '+(cy-side/2)/(971-side)*100+'%',
    }}/>
  </span>
}
