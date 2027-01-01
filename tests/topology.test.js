import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/rheon-topology.js';
import Rheon from '../src/rheon.js';

const {geodesic,upgrade,masses,minimumQuality}=globalThis.RheonTopology;
const sub=(a,b)=>a.map((x,k)=>x-b[k]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const norm=p=>Math.hypot(...p);
const cv=values=>{
  const mean=values.reduce((sum,v)=>sum+v,0)/values.length;
  return Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/values.length)/mean;
};

function audit(p,cells,faces,n,minQuality){
  // Independently cancel directed faces. An outward collision surface
  // must match the boundary of the physical complex, including diagonals.
  const keys=new Map(),used=new Set();
  function add(a,b,c){
    const key=[a,b,c].sort((x,y)=>x-y).join(':');
    const winding=(a>b)^(b>c)^(c>a);
    if(!keys.has(key))keys.set(key,[]);
    keys.get(key).push(winding);
  }
  let volume=0;
  for(const [a,b,c,d] of cells){
    const v=dot(sub(p[b],p[a]),cross(sub(p[c],p[a]),sub(p[d],p[a])))/6;
    assert.ok(v>1e-12);
    volume+=v;
    add(b,c,d);add(a,d,c);add(a,b,d);add(a,c,b);
  }
  for(const [a,b,c] of faces){
    add(a,c,b);used.add(a);used.add(b);used.add(c);
  }
  assert.equal(used.size,n);
  assert.equal(Math.max(...used),n-1);
  for(const row of keys.values()){
    assert.equal(row.length,2);
    assert.notEqual(row[0],row[1]);
  }
  assert.ok(minimumQuality(p,cells)>=minQuality);
  const xyz=Float32Array.from(p.flat()),indices=Uint32Array.from(cells.flat());
  const m=masses(xyz,indices);
  assert.ok(m.every(x=>x>0));
  assert.ok(Math.abs(m.reduce((a,b)=>a+b,0)/volume-1)<1e-5);
  const shell=Rheon.createBody(xyz,indices,faces.flat());
  assert.equal(shell.surfaceVertices.length,n);
  assert.ok(Math.abs(shell.restVolume/volume-1)<1e-5);
}

test('conforming geodesic volume, bounded aspect ratios and consistent area',()=>{
  for(const k of [2,3,4,5]){
    const g=geodesic(k);
    assert.equal(g,geodesic(k));
    assert.equal(g.n,10*k*k+2);
    assert.equal(g.cells.length,20*k**3);
    assert.equal(g.f.length,20*k*k);
    const lengths=[],areas=[],valence=new Uint16Array(g.n);
    for(const [a,b,c] of g.f){
      const ab=sub(g.p[b],g.p[a]),ac=sub(g.p[c],g.p[a]);
      lengths.push(norm(ab),norm(ac),norm(sub(g.p[b],g.p[c])));
      areas.push(.5*norm(cross(ab,ac)));
      valence[a]++;valence[b]++;valence[c]++;
    }
    assert.ok(cv(lengths)<.07 && cv(areas)<.08);
    assert.equal(Math.min(...valence),5);
    assert.equal(Math.max(...valence),6);
    audit(g.fill(g.p),g.cells,g.f,g.n,.78);
  }
});

test('each material direction resolves to a triangular stencil across seams and both poles',()=>{
  const g=geodesic(4);
  const dirs=Array.from({length:993},(_,i)=>{
    const y=2*i/992-1,r=Math.sqrt(1-y*y);
    return [r*Math.sin(2.4*i),y,r*Math.cos(2.4*i)];
  });
  const st=g.bind(dirs);
  for(const [i,{ids,w}] of st.entries()){
    assert.equal(ids.length,3);
    assert.ok(w.every(x=>x>=0));
    assert.ok(Math.abs(w[0]+w[1]+w[2]-1)<1e-12);
    const q=[0,1,2].map(j=>ids.reduce((a,id,k)=>a+g.p[id][j]*w[k],0));
    assert.ok(dot(q,dirs[i])/norm(q)>1-1e-12);
  }
});

test('directional warp, rounded cube and deep pinch retain valid rest volume',()=>{
  for(const order of [3,4,5]){
    const g=geodesic(order);
    for(const map of [
      q=>q.map(v=>v*(q[0]**8+q[1]**8+q[2]**8)**(-1/8)),
      ([x,y,z])=>[1.4*x,y*(.44+1.12*x*x),z*(.44+1.12*x*x)],
      ([x,y,z])=>[x,y+.3*(x*x-.3),z*.72]
    ]){
      const p=g.fill(g.p.map(map));
      assert.deepEqual(p[g.count-1],[0,0,0]);
      audit(p,g.cells,g.f,g.n,.19);
    }
  }
});

test('classic default stays intact, experimental tube, cross, cube and organic cells are conforming',()=>{
  const g=geodesic(2);
  const tube=[[-1,.14,0]];
  for(let i=-3;i<=3;i++)for(let j=0;j<8;j++){
    const x=i*.25;
    tube.push([x,.25*(x*x-.45)+.3*Math.cos(j*Math.PI/4),.3*Math.sin(j*Math.PI/4)]);
  }
  tube.push([1,.14,0]);
  const arms=[[3,0,0],[0,3,0],[0,0,3],[-3,0,0],[0,-3,0],[0,0,-3],[1,1,1]];
  for(const [kind,p] of [[0,g.p],[33,g.p],[12,tube],[10,arms]]){
    const center=[.04,-.22,.11],radius=.025;
    const positions=Float32Array.from(p.flatMap(([x,y,z])=>[-y,x,z].map((v,i)=>center[i]+radius*v)));
    const data={kind,center,radius,n:p.length,base:{p,f:g.f},positions,materialRest:Float32Array.from(p.flat())};
    assert.strictEqual(upgrade(data,{}),data);
    let previous=0;
    for(const level of [0,1,'dense',2]){
      const d=upgrade(data,{experimental:true,level,corner:.38});
      assert.ok(d.n>previous);previous=d.n;
      if(level===2){
        const named=upgrade(data,{experimental:true,level:'ultra',corner:.38});
        assert.deepEqual(d.tetrahedra,named.tetrahedra);
        assert.deepEqual(d.surface,named.surface);
      }
      const xyz=Array.from({length:d.positions.length/3},(_,i)=>Array.from(d.positions.subarray(3*i,3*i+3)));
      audit(xyz,d.base.cells,d.base.f,d.n,.1899);
      for(const [i,v] of xyz.entries()){
        const [x,y,z]=d.materialRest.subarray(3*i,3*i+3);
        assert.ok(norm(sub(sub(v,center),[-y*radius,x*radius,z*radius]))<1e-6);
      }
    }
  }
});

test('Ultra subdivides the physical boundary and preserves the inner lattice',()=>{
  for(const k of [3,4,5]){
    const base=geodesic(k),g=geodesic(k,true);
    assert.equal(g,geodesic(k,true));
    assert.equal(g.f.length,4*base.f.length);
    assert.equal(g.n,40*k*k+2);
    assert.equal(g.count-g.n,base.count-base.n);
    assert.ok(g.cells.length>base.cells.length && g.cells.length<3*base.cells.length);
    assert.ok(g.p.every(x=>Math.abs(norm(x)-1)<1e-12));
    audit(g.fill(g.p),g.cells,g.f,g.n,.48);
    for(const map of [q=>q.map(v=>v*(q[0]**8+q[1]**8+q[2]**8)**(-1/8)),
                      ([x,y,z])=>[1.4*x,y*(.44+1.12*x*x),z*(.44+1.12*x*x)]]){
      audit(g.fill(g.p.map(map)),g.cells,g.f,g.n,.1899);
    }
  }
});
