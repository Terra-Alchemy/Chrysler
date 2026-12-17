import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for (const [name, height, width] of [
  ['chrysler',318.9,60], ['plinth',0,72], ['midtown',190,445], ['streets',10,470],
]) {
  test('decode and measure '+name, async () => {
    const packed = readFileSync('public/'+name+'.glb.gz');
    assert.ok(packed.length < 3_000_000);
    const glb = gunzipSync(packed);
    const {scene} = await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
    const bounds = new Box3().setFromObject(scene,true);
    assert.ok(Math.abs(bounds.max.y-height)<(name==='midtown'?8:.35),name+' roof '+bounds.max.y);
    assert.ok(bounds.max.x-bounds.min.x>width);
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
