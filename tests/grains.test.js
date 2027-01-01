import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/rheon-grains.js';
const G=globalThis.RheonGrains;

function torus(major=.75,minor=.27,m=50,n=24){
  const positions=[],indices=[],id=(i,j)=>(i%m)*n+j%n;
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
    const a=i*2*Math.PI/m,b=j*2*Math.PI/n;
    const r=major+minor*Math.cos(b);
    positions.push(r*Math.cos(a),r*Math.sin(a),minor*Math.sin(b));
    indices.push(id(i,j),id(i+1,j),id(i+1,j+1),id(i+1,j+1),id(i,j+1),id(i,j));
  }
  return {positions,indices};
}
function boxes(...sizes){
  const positions=[],indices=[];
  for(const [x,r] of sizes){
    const base=positions.length/3;
    for(const y of [-r,r])for(const z of [-r,r])for(const dx of [-r,r])positions.push(x+dx,y,z);
    for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
      indices.push(base+a,base+b,base+c,base+c,base+d,base+a);
  }
  return {positions,indices};
}
test('volume sampling fills a torus but preserves its through hole',()=>{
  const mesh=torus(),cfg={spacing:.092,clusterSize:.35,seed:380};
  const a=G.prepare(mesh,cfg),ids=new Set(),edges=new Set();
  const expected=(2*Math.PI*Math.PI*.75*.27*.27)/(cfg.spacing**3*4/(3*Math.sqrt(3)));
  assert(Math.abs(a.count/expected-1)<.06);
  for(let i=0;i<a.count;i++){
    const [x,y,z,cls]=a.rest.subarray(4*i,4*i+4);
    assert(Math.hypot(Math.hypot(x,y)-.75,z)<.271);
    ids.add(cls);
    for(let j=a.meta[4*i];j<a.meta[4*i+1];j++){
      const [to,l]=a.links.subarray(j*4,j*4+2);
      assert(to!==i&&l>.93*a.spacing&&l<1.73*a.spacing);
      edges.add(i+':'+to);
    }
  }
  for(const e of edges)assert(edges.has(e.split(':').reverse().join(':')));
  assert.equal(edges.size,a.links.length/4);
  assert.equal(ids.size,a.clusterCount);
  // An affine field observed at the particles should translate exactly
  // and approximate a rotated/sheared surface within half a spacing.
  for(let i=0;i<a.vertexCount;i++){
    const p=[0,0,0];let sum=0;
    for(let j=0;j<16;j++){
      const id=a.binding[32*i+j*2],w=a.binding[32*i+j*2+1];sum+=w;
      for(let k=0;k<3;k++)p[k]+=w*a.rest[4*id+k];
    }
    assert(Math.abs(sum-1)<1e-5);
    for(let k=0;k<3;k++)assert(Math.abs(p[k]-mesh.positions[3*i+k])<a.spacing*.5);
  }
});
test('odd-depth shells are cavities, not extra filled components',()=>{
  const a=G.prepare(boxes([0,1],[0,.55]),{spacing:.12});
  for(let i=0;i<a.count;i++){
    const v=Math.max(...a.rest.subarray(i*4,i*4+3).map(Math.abs));
    assert(v>.55&&v<1);
  }
});
test('disjoint components have isolated glue and skin bindings, even at small gaps',()=>{
  const mesh=boxes([-.56,.55],[.56,.55]);
  for(const distribution of ['random','uniform','grid']){
    const options={distribution,spacing:.15,clusterSize:.42,seed:5};
    const a=G.prepare(mesh,options);
    assert.deepEqual(a.rest,G.prepare(mesh,options).rest);
    assert(a.clusterCount>2);
    for(let i=0;i<a.count;i++)for(let j=a.meta[4*i];j<a.meta[4*i+1];j++)
      assert(a.rest[4*i]*a.rest[a.links[4*j]*4]>0);
    for(let i=0;i<a.vertexCount;i++)for(let j=0;j<16;j++){
      const k=32*i+2*j;
      if(a.binding[k+1])assert(a.rest[4*a.binding[k]]*a.surfaceRest[4*i]>0);
    }
  }
});
test('rest preparation rejects malformed or under-resolved inputs',()=>{
  assert.throws(()=>G.prepare(boxes([0,1]),{spacing:0}),/Spacing/);
  assert.throws(()=>G.prepare(boxes([0,.01]),{spacing:1}),/under-sampled/);
  assert.throws(()=>G.prepare({positions:[0,0,0],indices:[]}),/indexed/);
});
test('capture guides preserve the rest skin and translate as a unit',()=>{
  const mesh=boxes([0,.5]);
  const capture=Float32Array.from(mesh.positions,x=>x*.25);
  const result=G.prepare({...mesh,capture},{spacing:.18,bindingDamping:.92});
  for(let i=0;i<result.vertexCount;i++){
    assert.deepEqual(Array.from(result.surfaceRest.slice(i*4,i*4+3)),mesh.positions.slice(3*i,3*i+3));
    let sum=0;
    for(let j=0;j<16;j++)sum+=result.binding[i*32+j*2+1];
    assert(Math.abs(sum-1)<1e-5);
  }
  assert.throws(()=>G.prepare({...mesh,capture:capture.slice(1)}),/capture/);
  capture[1]=Infinity;
  assert.throws(()=>G.prepare({...mesh,capture}),/capture/);
});
