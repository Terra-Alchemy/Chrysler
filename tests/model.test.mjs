import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Box3, Raycaster, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for (const [name, height, width] of [
  ['chrysler',318.9,60], ['plinth',0,72], ['midtown',190,445], ['section',13,445], ['streets',10,470],
]) {
  test('decode and measure '+name, async () => {
    const packed = readFileSync('public/'+name+'.glb.gz');
    assert.ok(packed.length < 3_000_000);
    const glb = gunzipSync(packed);
    const {scene} = await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
    const bounds = new Box3().setFromObject(scene,true);
    assert.ok(Math.abs(bounds.max.y-height)<(name==='midtown'?8:.35),name+' roof '+bounds.max.y);
    assert.ok(bounds.max.x-bounds.min.x>width);
    if (name==='section') {
      assert.ok(Math.abs(bounds.max.y-13)<.001);
      const fromAbove = (x,z) => new Raycaster(
        new Vector3(x,20,z), new Vector3(0,-1,0)
      ).intersectObject(scene)[0];
      // Check the cut, the rim, and the sidewalk at the same cross street.
      assert.equal(fromAbove(-80,8).object.material.name,'Section fill');
      assert.equal(fromAbove(-51.9,8).object.material.name,'Section ink');
      assert.equal(fromAbove(-49,8),undefined);
      const shortRoof=fromAbove(84,-103);
      assert.ok(Math.abs(shortRoof.point.y-4)<.01, 'short building retains its roof');
    }
    if (name==='midtown') {
      // Look west from Third Avenue at the shorter wing east of Chrysler.
      // Its facade should run from the podium to its own roof.
      const wallAt = height => new Raycaster(
        new Vector3(110,height,15), new Vector3(-1,0,0), 0, 18
      ).intersectObject(scene);
      const facade = wallAt(48);
      assert.ok(facade.some(hit=>hit.point.x>98.01), 'projecting facade detail');
      assert.ok(facade.some(hit=>Math.abs(hit.point.x-98)<.01), 'wall above podium');
      assert.equal(wallAt(93).length,0,'open sky above shorter wing');
    }
    scene.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const {index,attributes} = mesh.geometry;
      assert.equal(index.count%3,0);
      assert.equal(attributes.position.count,attributes.normal.count);
      assert.ok(index.array.every(i=>i<attributes.position.count));
      assert.ok(attributes.position.array.every(Number.isFinite));
    });
  });
}

test('every rendering and share image has a local JPEG',()=>{
  for(const id of ['midtown','chrysler','crown','eagle','automotive','setbacks','lexington','share']){
    const img=readFileSync('public/images/'+id+'.jpg');
    assert.equal(img.readUInt16BE(0),0xffd8);
  }
});
