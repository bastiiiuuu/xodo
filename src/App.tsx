import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Heart, LockKeyhole, Sparkles, X } from 'lucide-react'
import { coupons, notice, type Coupon } from './coupons'
import { privateBetaEnabled } from './private/config'
const PrivateApp = lazy(() => import('./private/PrivateApp').then(module => ({default: module.PrivateApp})))
const StoryIntro = lazy(() => import('./intro/StoryIntro').then(module => ({default: module.StoryIntro})))
import './App.css'

function App() {
  const [invitationToken,setInvitationToken]=useState(()=>window.location.hash.match(/^#invite=([0-9a-f]{64})$/)?.[1]??null)
  const [screen, setScreen] = useState<'welcome'|'intro'|'home'>('welcome')
  const [selected, setSelected] = useState<Coupon | null>(null)
  const [filter,setFilter] = useState('Todos')
  const [showCatalog,setShowCatalog] = useState(false)
  const [showAccess,setShowAccess] = useState(false)
  const [privateView,setPrivateView] = useState(()=>privateBetaEnabled&&!!invitationToken)
  useEffect(()=>{if(invitationToken&&window.location.hash.startsWith('#invite='))window.history.replaceState(null,'',window.location.pathname+window.location.search)},[invitationToken])
  const categories = ['Todos','Salidas','Aventuras','En casa','Juntos','Cariño','Detalles']
  const filtered = filter === 'Todos' ? coupons : coupons.filter(c => c.category === filter)
  const start = () => { setScreen('intro'); window.scrollTo({top:0}) }
  const home = () => { setScreen('home'); window.scrollTo({top:0}) }
  if (privateView && privateBetaEnabled) return <Suspense fallback={<main className="private"><p role="status">Preparando acceso…</p></main>}><PrivateApp invitationToken={invitationToken} onInvitationConsumed={()=>setInvitationToken(null)} onClose={()=>setPrivateView(false)}/></Suspense>
  return <div className="app"><div className="grain" aria-hidden="true" />
    {screen === 'welcome' && <main className="welcome">
      <header className="welcome-header"><span className="wordmark">xodó<span>✦</span></span><span className="edition">UNA NAVIDAD CONTIGO · 2026</span></header>
      <div className="welcome-body"><div className="eyebrow"><span /> UNA PEQUEÑA SORPRESA PARA TI <span /></div>
        <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="star star-one">✦</div><div className="star star-two">✧</div><div className="star star-three">✦</div><div className="gift"><div className="gift-bow">♡</div><div className="gift-lid"/><div className="gift-box"><div className="gift-ribbon"/></div></div></div>
        <p className="pretitle">Para mi persona favorita</p><h1>Esta vez,<br/><em>juntos.</em></h1>
        <p className="hero-copy">Hay regalos que no caben en una caja.<br/>Este es uno de ellos.</p>
        <button className="primary" onClick={()=>setShowAccess(true)}>Abrir mi sorpresa <ArrowRight size={17}/></button>
        <button className="preview-link" onClick={start}>Ver vista previa del diseño</button>
      </div><footer className="welcome-footer"><span>HECHO CON AMOR</span><span>✦</span><span>PARA DAMARI</span></footer>
    </main>}
    {screen === 'intro' && <Suspense fallback={<main className="intro-opening"><p role="status">Preparando nuestra historia…</p></main>}><StoryIntro onFinish={home}/></Suspense>}
    {screen === 'home' && <main className="dashboard"><header className="topbar"><span className="wordmark">xodó<span>✦</span></span><span className="preview-badge">VISTA PREVIA · SIN DATOS PRIVADOS</span><button className="text-button" onClick={()=>setScreen('welcome')}>Salir</button></header>
      <div className="home-wrap"><section className="home-hero"><div><p className="eyebrow">UN AÑO DE MOMENTOS CONTIGO</p><h1>Hola, Damari<span className="pink">.</span><br/><em>Qué bonito tenerte aquí.</em></h1><p>La quinta Navidad de nuestro amor.<br/>La primera de muchas a tu lado.</p><button className="primary" onClick={()=>{setShowCatalog(true); setTimeout(()=>document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'}),0)}}>Explorar mis momentos <ArrowRight size={17}/></button></div><div className="hero-moon" aria-hidden="true"><span>✦</span><div className="moon-heart">♡</div><i>✧</i></div></section>
      <div className="section-head"><div><p className="eyebrow">NUESTRA PEQUEÑA COLECCIÓN</p><h2>Momentos por vivir<span className="pink">.</span></h2></div><span className="collection-count">30 EXPERIENCIAS <span>✦</span></span></div><p className="section-copy">No son cosas. Son planes, risas y tiempo juntos.</p>
      <div className="feature-grid"><button className="featured" onClick={()=>{setShowCatalog(true); setTimeout(()=>document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'}),0)}}><div className="featured-copy"><span className="tiny-label">LA COLECCIÓN</span><h3>Para cuando quieras<br/><em>hacer un recuerdo.</em></h3><p>30 experiencias pensadas para nosotros.</p><span className="feature-link">Ver todos los cupones <ArrowRight size={16}/></span></div><div className="ticket-art" aria-hidden="true"><span>✦</span><b>para ti</b><small>UN MOMENTO<br/>CONTIGO</small></div></button><div className="side-panels"><div className="mini-panel"><CalendarDays size={19}/><div><h3>Próximas citas</h3><p>Aún tenemos una página en blanco.</p></div><ChevronRight size={17}/></div><div className="mini-panel"><Heart size={19}/><div><h3>Nuestros recuerdos</h3><p>Un lugar para guardar lo vivido.</p></div><ChevronRight size={17}/></div></div></div>
      {showCatalog && <section id="catalogo" className="catalog"><div className="section-head"><div><p className="eyebrow">ESCOGE TU PRÓXIMO PLAN</p><h2>Los 30 momentos<span className="pink">.</span></h2></div></div><div className="filters" aria-label="Filtrar por categoría">{categories.map(c=><button key={c} className={filter===c?'active':''} onClick={()=>setFilter(c)}>{c}</button>)}</div><div className="coupon-grid">{filtered.map(c=><button className="coupon" key={c.id} onClick={()=>setSelected(c)}><div className="coupon-top"><span>Nº {String(c.id).padStart(3,'0')}</span><Sparkles size={15}/></div><div className="coupon-symbol">{['✧','♡','✳','✦','❋'][c.id%5]}</div><span className="coupon-category">{c.category}</span><h3>{c.name}</h3><p>{c.experience}</p><div className="coupon-bottom"><span>DESCUBRIR</span><ArrowRight size={15}/></div></button>)}</div></section>}
      <footer className="home-footer"><span className="wordmark">xodó<span>✦</span></span><p>Hecho para nosotros, con mucho amor.</p><button className="text-button" onClick={start}>Volver a nuestra historia <ArrowRight size={14}/></button></footer></div>
    </main>}
    {showAccess && <div className="overlay" role="presentation" onClick={()=>setShowAccess(false)}><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="access-title" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Cerrar" onClick={()=>setShowAccess(false)}><X size={20}/></button><LockKeyhole size={23}/><p className="eyebrow">UN ESPACIO PRIVADO</p><h2 id="access-title">{privateBetaEnabled?<>Un lugar<br/><em>para nosotros.</em></>:<>Todavía estamos<br/><em>preparando tu regalo.</em></>}</h2><p>{privateBetaEnabled?'Entra con tu cuenta autorizada para probar el espacio privado. Todavía estamos terminando su revisión.':'El acceso privado aún necesita configurarse. Por ahora puedes conocer la vista previa sin fotografías ni datos personales.'}</p>{privateBetaEnabled&&<button className="primary" onClick={()=>{setShowAccess(false);setPrivateView(true)}}>Acceso de pruebas <ArrowRight size={16}/></button>}<button className="secondary" onClick={()=>{setShowAccess(false);start()}}>Ver la vista previa <ArrowRight size={16}/></button></div></div>}
    {selected && <div className="overlay" role="presentation" onClick={()=>setSelected(null)}><div className="dialog coupon-dialog" role="dialog" aria-modal="true" aria-labelledby="coupon-title" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Cerrar" onClick={()=>setSelected(null)}><X size={20}/></button><p className="eyebrow">MOMENTO Nº {String(selected.id).padStart(3,'0')} · {selected.category.toUpperCase()}</p><div className="dialog-symbol">♡</div><h2 id="coupon-title">{selected.name}<span className="pink">.</span></h2><p>{selected.experience}. Porque los mejores planes son los que compartimos.</p><div className="condition"><CalendarDays size={17}/><span>{notice(selected.hours)}</span></div><p className="small-note">Disponible desde el 1 de enero de 2027, sin vencimiento. Cada plan depende de nuestro tiempo, presupuesto y ganas de ambos. {selected.id === 21 ? 'Los abrazos son ilimitados.' : 'Podemos reprogramar cuando lo necesitemos.'}</p><button className="secondary" onClick={()=>setSelected(null)}><ArrowLeft size={15}/> Volver a la colección</button><p className="preview-note">Vista previa: las solicitudes todavía no están habilitadas.</p></div></div>}
  </div>
}
export default App
