import {useEffect, useRef, useState} from 'react';

const images = [
  ['midtown', 'Midtown Manhattan', 'The tower in context, with the surrounding blocks shown in white.'],
  ['chrysler', 'The full tower', 'The setbacks lead from a broad marble base to a narrow steel needle.'],
  ['crown', 'Nirosta crown', 'Seven steel arches frame a fan of triangular windows.'],
  ['eagle', 'Steel eagle', 'A close look at the hooked bill and layered collar.'],
  ['setbacks', 'Light courts and setbacks', 'The deep recesses above the podium bring daylight into the lower floors.'],
  ['automotive', 'Automotive frieze', 'Winged radiator caps and wheels run along the 31st floor.'],
  ['lexington', 'Lexington Avenue', 'A metal screen rises above the revolving doors.'],
];

export default function Gallery() {
  const [current, set] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  const step = (d:number) => set(i => (i + d + images.length) % images.length);
  useEffect(() => {
    if (current >= 0) dialog.current?.showModal();
  }, [current]);
  const item = images[current];
  return <div className="rn-wrap"><div className="rn-inner">
    <header className="rn-head"><div className="rn-head-copy">
      <span className="kicker">405 Lexington Avenue · New York</span>
      <h1>Architectural renderings</h1>
      <p>Explore the exterior study at seven scales. The white buildings use <a href="https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/NYC_Building_Footprint/FeatureServer">NYC footprints and roof heights</a>. Their façades, setbacks and street details are illustrative.</p>
    </div></header>
    <div className="rn-grid">{images.map(([id,title,caption], i) =>
      <article key={id} className={'rn-card '+id}>
        <button className="rn-card-btn" onClick={()=>set(i)}>
          <div className="rn-img-frame"><img alt={title} loading="lazy" src={'./images/'+id+'.jpg'}/></div>
          <div className="rn-card-body"><div><h2>{title}</h2><p>{caption}</p></div></div>
        </button>
      </article>)}</div>
    <dialog className="rn-lightbox" ref={dialog} onClose={()=>set(-1)}
      onKeyDown={e=>{if(e.key==='ArrowLeft') step(-1); if(e.key==='ArrowRight') step(1)}}
      aria-label={item?.[1]} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      {item && <div className="rn-lb-shell">
        <div className="rn-lb-top"><span>{current+1} / {images.length}</span>
          <div className="rn-lb-actions"><a className="rn-lb-btn" href={'./images/'+item[0]+'.jpg'} download>Download</a>
          <button className="rn-lb-btn" onClick={()=>dialog.current?.close()}>Close</button></div></div>
        <div className="rn-lb-stage">
          <button className="rn-lb-nav rn-lb-prev" aria-label="Previous rendering" onClick={()=>step(-1)}>‹</button>
          <img src={'./images/'+item[0]+'.jpg'} alt={item[1]}/>
          <button className="rn-lb-nav rn-lb-next" aria-label="Next rendering" onClick={()=>step(1)}>›</button>
        </div>
        <div className="rn-lb-caption"><strong>{item[1]}</strong><p>{item[2]}</p></div>
      </div>}
    </dialog>
  </div></div>
}
