import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import Gallery from './Gallery';
import {createViewer, settings, views, type Context} from './viewer';
import './styles.css';
import './chrysler.css';

const params=new URLSearchParams(location.search);
const initial=Math.max(0,views.findIndex(v=>v.name===params.get('view')));
const requested=params.get('context');
const layer=requested==='Low' ? 'Section Cut' : settings.find(s=>s===requested) ?? views[initial].context ?? 'Section Cut';
const paths={
  cube:'M12 3 21 8v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8',
  photo:'M3 4h18v16H3z M3 17l5-5 4 4 4-5 5 6 M9 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',
  eye:'M2 12Q12-3 22 12 12 27 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M2 12Q12-3 22 12 12 27 2 12z M3 3l18 18',
  orbit:'M20 11c0-7-16-7-17 0-2 7 12 10 17 3 M16 10l5 4-1 6',
  fit:'M3 10L12 3l9 7v11h-6v-7H9v7H3Z',
  expand:'M4 10V4h6 M14 4h6v6 M4 14v6h6 M14 20h6v-6',
  exit:'M10 4v6H4 M20 10h-6V4 M4 14h6v6 M14 20v-6h6',
  link:'M10 14a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7L11 6 M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  check:'M4 12l5 5L20 6',
};
function icon(k:keyof typeof paths,size=16){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[k]}/></svg>;
}

function App(){
  const host=useRef<HTMLDivElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const viewer=useRef<ReturnType<typeof createViewer>|null>(null);
  const [index,setIndex]=useState(initial);
  const [context,change]=useState<Context>(layer);
  const [gallery,showGallery]=useState(location.hash==='#renderings');
  const [menu,toggle]=useState(false);
  const [spin,rotate]=useState(false);
  const [full,max]=useState(false);
  const [bare,hide]=useState(false);
  const [copied,notify]=useState(false);
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');

  useEffect(()=>{
    const onHash=()=>showGallery(location.hash==='#renderings');
    const onFull=()=>max(!!document.fullscreenElement);
    window.addEventListener('hashchange',onHash);
    document.addEventListener('fullscreenchange',onFull);
    try {
      const v=createViewer(host.current!,()=>setStatus('ready'),()=>setStatus('error'),()=>rotate(false));
      viewer.current=v;
      v.preset(initial);
      v.setContext(layer);
      if(params.has('cam')) v.restore(params.get('cam')!.split(',').map(Number));
    }catch{setStatus('error')}
    return ()=>{
      viewer.current?.dispose();
      window.removeEventListener('hashchange',onHash);
      document.removeEventListener('fullscreenchange',onFull);
    };
  },[]);
  useEffect(()=>viewer.current?.spin(spin && !gallery),[spin,gallery]);
  function setContext(value:Context){change(value);viewer.current?.setContext(value)}
  function go(i:number){
    const n=(i+views.length)%views.length;
    rotate(false);toggle(false);setIndex(n);
    if(views[n].context) setContext(views[n].context);
    viewer.current?.preset(n);
  }
  useEffect(()=>{
    function click(e:PointerEvent){if(!panel.current?.contains(e.target as Node)) toggle(false)}
    function key(e:KeyboardEvent){
      if(gallery || e.ctrlKey || e.altKey || e.metaKey)return;
      if(e.key==='Escape'){hide(false);toggle(false);max(false)}
      if(e.key.toLowerCase()==='h'){hide(!bare);toggle(false)}
      if(e.key==='ArrowLeft')go(index-1);
      if(e.key==='ArrowRight')go(index+1);
      if(e.key==='Home')go(0);
    }
    document.addEventListener('pointerdown',click);
    window.addEventListener('keydown',key);
    return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('pointerdown',click)};
  });
  async function copy(){
    const url=new URL(location.origin+location.pathname);
    url.searchParams.set('view',views[index].name);
    url.searchParams.set('context',context);
    url.searchParams.set('cam',viewer.current!.coordinates());
    try{await navigator.clipboard.writeText(url.href);notify(true);setTimeout(()=>notify(false),2100)}
    catch{window.prompt('Copy this view',url.href)}
  }
  function fullscreen(){
    if(document.fullscreenElement)void document.exitFullscreen();
    else if(full)max(false);
    else if(document.fullscreenEnabled)void document.documentElement.requestFullscreen().catch(()=>max(true));
    else max(true);
  }
  const clean=(full||bare)&&!gallery;
  return <div className={clean?'app max':'app'}>
    <header className="site-header" hidden={clean}>
      <div className="brand"><span className="kicker">Midtown Manhattan · 1930</span><strong>Chrysler Building</strong></div>
      <nav className="tabs" aria-label="Sections">
        <a href="#model" aria-label="Model" className={!gallery?'active':''}>{icon('cube',14)}<span>Model</span></a>
        <a href="#renderings" aria-label="Renderings" className={gallery?'active':''}>{icon('photo',14)}<span>Renderings</span></a>
      </nav>
      <div className="meta"><span>405 Lexington Avenue · New York</span><small>William Van Alen · 1,046 ft</small></div>
    </header>
    <main className="panes">
      <section className="pane" hidden={gallery} aria-label="3D model">
        <div className="md-wrap"><div className="md">
          <div className="md-canvas" ref={host}/>
          {status!=='ready'? <div className="poster">
            <img src="./images/midtown.jpg" alt="Chrysler Building surrounded by white city blocks"/>
            <div role="status">{status==='error'?<>3D unavailable. <a href="#renderings">See renderings</a> or <button onClick={()=>location.reload()}>retry</button></>:<>Loading the model…</>}</div>
          </div>:bare?<button className="return" title="Show interface (H)" aria-label="Show interface" onClick={()=>hide(false)}>{icon('eye')}</button>:<>
          <div className="guide">Drag to orbit · Pinch or scroll to zoom · Double-click to focus</div>
          <div className="dock">
            <div ref={panel} className="md-views">
              <button aria-label="Previous view" className="md-step" onClick={()=>go(index-1)}>{icon('left')}</button>
              <button aria-expanded={menu} aria-label={'Views • '+views[index].name} className={'md-views-btn '+(menu?'on':'')} onClick={()=>toggle(!menu)}>
                {icon('eye')}<span>{views[index].name}</span>{icon('up',13)}
              </button>
              <button aria-label="Next view" className="md-step" onClick={()=>go(index+1)}>{icon('right')}</button>
              {menu && <div className="md-menu"><div className="md-menu-list">
                <div className="md-menu-label">Camera views</div>
                {views.map((v,i)=><button key={v.name} className={index===i?'on':''} onClick={()=>go(i)}>{v.name}</button>)}
              </div></div>}
            </div>
            <div className="md-bar">
              <div className="md-seg context" role="group" aria-label="Surrounding buildings">
                <span>Context</span>{settings.map((t,i)=><button key={t} aria-pressed={context===t} title={['Cut neighboring buildings 13 m above the street','Show approximate roof heights','Isolate the tower'][i]} className={context===t?'on':''} onClick={()=>setContext(t)}>{t}</button>)}
              </div>
              <div className="md-more">
                <button title="Reset view" aria-label="Reset view" onClick={()=>go(0)}>{icon('fit')}</button>
                <button title="Auto orbit" aria-label="Auto orbit" aria-pressed={spin} className={spin?'on':''} onClick={()=>rotate(!spin)}>{icon('orbit',19)}</button>
                <button title="Hide interface (H)" aria-label="Hide interface" onClick={()=>hide(true)}>{icon('hide')}</button>
                <button title="Full screen" aria-label="Full screen" aria-pressed={full} onClick={fullscreen}>{icon(full?'exit':'expand')}</button>
              </div>
              <div className="md-seg"><button className="share" title="Copy link to this camera position" onClick={copy}>{icon(copied?'check':'link')}<span aria-live="polite">{copied?'Copied':'Copy view'}</span></button></div>
            </div>
          </div>
          </>}
        </div></div>
      </section>
      {gallery && <section className="pane scroll" aria-label="Renderings"><Gallery/></section>}
    </main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
