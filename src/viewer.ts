import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export const settings = ['Section Cut', 'Full', 'Off'] as const;
export type Context = typeof settings[number];
type Point = [number, number, number];
interface View {name:string; at:Point; eye:Point; context?:Context; width:number}
// Three.js is Y-up. A positive Z looks south toward 42nd Street.
export const views:View[] = [
  {name:'Overview', at:[8,130,0], eye:[-360,370,514], width:164, context:'Section Cut'},
  {name:'Midtown', at:[48,100,0], eye:[-337,592,529], width:485, context:'Full'},
  {name:'Crown & spire', at:[0,258,0], eye:[-62,244,172], width:69},
  {name:'Sunburst', at:[0,257,0], eye:[-24,253,80], width:41},
  {name:'Steel eagles', at:[-14.55,218.8,17.96], eye:[-7,221.1,24], width:7.6},
  {name:'Winged caps', at:[-18.9,112.16,20.55], eye:[-23,114.7,34], width:11},
  {name:'Setbacks', at:[0,67,0], eye:[-114,116,180], width:104, context:'Section Cut'},
  {name:'42nd Street', at:[-22,13,28], eye:[-53,18,55], width:32, context:'Section Cut'},
  {name:'Lexington entry', at:[-28,7.2,0], eye:[-44.8,5,2], width:18, context:'Full'},
  {name:'Street life', at:[-30,1.8,27], eye:[-45,8,49], width:24, context:'Full'},
  {name:'Block plan', at:[86,0,0], eye:[86,660,.2], width:505, context:'Full'},
];

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Keep the section graphic opaque. A screen-space hairline supplements the
// modeled ink band at a distance, and the hatch fades below pixel resolution.
function sectionFill() {
  return new T.ShaderMaterial({
    vertexShader:`
      varying float hatch;
      void main() {
        hatch = (position.x + position.z) / 3.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader:`
      varying float hatch;
      void main() {
        float pixel = max(fwidth(hatch), .0001);
        float d = abs(fract(hatch) - .5);
        float width = max(.027, pixel * .6);
        float line = 1. - smoothstep(width - pixel*.75, width + pixel*.75, d);
        float ink = line * (.027 / width) * (1. - smoothstep(.25, .55, pixel));
        gl_FragColor = vec4(mix(vec3(.86,.85,.80), vec3(.47,.49,.45), ink), 1.);
        #include <colorspace_fragment>
      }`,
    polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1,
  });
}

// Draw the tower and street first. Record just the nearest neighborhood surface
// in the depth buffer, so overlapping windows and solid walls fade as one layer.
function softenBuildings(blocks:T.Group) {
  const depth = new T.MeshBasicMaterial({colorWrite:false});
  const surfaces:T.Mesh<T.BufferGeometry,T.Material>[] = [];
  blocks.traverse(o=>{if(o instanceof T.Mesh) surfaces.push(o)});
  for(const mesh of surfaces){
    const name=mesh.material.name;
    if(name==='Section ink' || name==='Section fill'){
      mesh.material.dispose();
      const color=0x344541;
      if(name==='Section ink'){
        mesh.material=new T.MeshBasicMaterial({color,toneMapped:false});
      }else{
        mesh.material=sectionFill();
        const stroke=new T.LineSegments(new T.EdgesGeometry(mesh.geometry),
          new T.LineBasicMaterial({color,toneMapped:false}));
        stroke.raycast=()=>{};
        mesh.add(stroke);
      }
      continue;
    }
    const mask = new T.Mesh(mesh.geometry,depth);
    mask.renderOrder = 1;
    mask.raycast = ()=>{};
    mesh.add(mask);
    mesh.material.transparent = true;
    mesh.material.opacity = .85;
    mesh.material.depthWrite = false;
    mesh.material.depthFunc = T.EqualDepth;
  }
}

async function read(name:string, signal:AbortSignal) {
  const res = await fetch('./'+name+'.glb.gz', {signal});
  if (!res.ok || !res.body) throw new Error(name+' is unavailable');
  // A cache or CDN may already have removed the gzip layer.
  const bytes = await res.arrayBuffer();
  const glb = new Uint8Array(bytes)[0] === 31
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : bytes;
  signal.throwIfAborted();
  return (await loader.parseAsync(glb, '')).scene;
}

export function createViewer(host:HTMLElement, onReady:()=>void, onError:()=>void, stopSpin:()=>void) {
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'});
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = .9;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label','Chrysler Building. Drag to orbit, scroll or pinch to zoom, and double-click to focus.');
  host.append(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36,1,.1,3200);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = .6;
  controls.maxDistance = 2200;
  controls.maxPolarAngle = Math.PI*.67;
  controls.zoomToCursor = true;
  controls.autoRotateSpeed = .64;
  controls.addEventListener('start',stopSpin);
  const sun = new T.DirectionalLight(0xfff6ea,2.68);
  sun.position.set(187,440,287);
  sun.target.position.set(25,55,0);
  sun.castShadow=true;
  const shadow = sun.shadow;
  shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048);
  Object.assign(shadow.camera,{left:-270,right:270,top:274,bottom:-240,near:1,far:1030});
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias=.105;
  shadow.bias=-.00018;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  scene.add(sun,sun.target,new T.HemisphereLight(0xf5f8ff,0xddd3c9,1.02));
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const reflections = pmrem.fromScene(room, .035);
  room.dispose();
  pmrem.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = .23;

  const abort = new AbortController();
  let selected = 0, context:Context='Section Cut', pending=0, ready=false, manual=false;
  let blocks:T.Group, section:T.Group, pavement:T.Group, plinth:T.Group;
  let last=0;
  function draw(now:number) {
    pending=0;
    if (!ready || !host.clientHeight || document.hidden) return;
    if (controls.autoRotate) controls.update(Math.min(.06,(now-last)/1000));
    last=now;
    camera.near=T.MathUtils.clamp(controls.getDistance()*.002,.035,1.35);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    if (controls.autoRotate) request();
  }
  function request(){
    if(!pending) pending=requestAnimationFrame(draw);
  }
  function setContext(value:Context) {
    context=value;
    if (!ready) return;
    blocks.visible=context==='Full';
    section.visible=context==='Section Cut';
    pavement.visible=context!=='Off';
    plinth.visible=context==='Off';
    renderer.shadowMap.needsUpdate=true;
    request();
  }
  function preset(index:number) {
    selected=index;
    const v=views[index];
    const dist=new T.Vector3(...v.eye).sub(new T.Vector3(...v.at));
    const width=2*dist.length()*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.aspect;
    controls.target.set(...v.at);
    camera.position.copy(controls.target).addScaledVector(dist,Math.max(1,v.width/width));
    controls.update();
    manual=false;
    request();
  }
  function resize() {
    const w=host.clientWidth,h=host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    if (!manual) preset(selected);
    request();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  resize();
  controls.addEventListener('change',()=>{manual=true;request()});
  const focus=(ev:MouseEvent)=>{
    const b=canvas.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*(ev.clientX-b.left)/b.width-1,1-2*(ev.clientY-b.top)/b.height),camera);
    const [hit]=ray.intersectObjects(scene.children.filter(o=>o.visible && o.isObject3D && o.type==='Group'));
    if (!hit) return;
    stopSpin();
    camera.position.lerp(hit.point,.57);
    controls.target.copy(hit.point);
    controls.update();
  };
  canvas.addEventListener('dblclick',focus);
  document.addEventListener('visibilitychange',request);
  function disposeObject(group:T.Object3D) {
    group.traverse(o=>{
      if(o instanceof T.Mesh || o instanceof T.LineSegments){o.geometry.dispose();o.material.dispose()}
    });
  }
  Promise.all(['chrysler','midtown','section','streets','plinth'].map(name=>read(name,abort.signal))).then(groups=>{
    if(abort.signal.aborted){groups.forEach(disposeObject);return}
    [,blocks,section,pavement,plinth]=groups;
    for(const group of groups){
      group.traverse(mesh=>{
        if(!(mesh instanceof T.Mesh)) return;
        mesh.castShadow = group!==plinth;
        mesh.receiveShadow = true;
        const mat:T.MeshStandardMaterial=mesh.material;
        mat.envMap = reflections.texture;
        mat.envMapIntensity = group===groups[0] ? .34 : .2;
        if(/Nirosta|Bright steel|Nickel|Gunmetal/.test(mat.name)){
          mat.metalness=.73;mat.roughness=.28;mat.envMapIntensity=1.55;
        }
        if(/glass/i.test(mat.name) && group===groups[0]){
          mat.color.multiplyScalar(.64);mat.roughness=.32;mat.envMapIntensity=.51;
        }
      });
      scene.add(group);
    }
    softenBuildings(blocks);
    softenBuildings(section);
    ready=true;
    setContext(context);
    draw(performance.now());
    onReady();
  }).catch(e=>{if(!abort.signal.aborted){console.error(e);onError()}});
  return {preset,setContext,
    spin(on:boolean){controls.autoRotate=on;request()},
    restore(values:number[]){
      if(values.length!==6 || values.some(v=>!Number.isFinite(v)||Math.abs(v)>3000)) return;
      camera.position.fromArray(values);controls.target.fromArray(values,3);controls.update();manual=true;
    },
    coordinates(){return [...camera.position.toArray(),...controls.target.toArray()].map(x=>x.toFixed(3)).join(',')},
    dispose(){
      abort.abort();observer.disconnect();cancelAnimationFrame(pending);
      document.removeEventListener('visibilitychange',request);
      canvas.removeEventListener('dblclick',focus);
      controls.dispose();shadow.dispose();reflections.dispose();
      disposeObject(scene);renderer.dispose();canvas.remove();
    }
  };
}
