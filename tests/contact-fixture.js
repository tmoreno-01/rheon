// Equal icosahedral cages for the impact, opposed load and inflation checks.
import Rheon from '../src/rheon.js';

const dt=1/60;
const options={dt,wx:1,wy:1,wz:.5,soft:3.3,bulk:.45,jelly:1.26,spin:.14,drag:0,
  friction:.015,rebound:.85,restitution:.08,viscosity:.09,iterations:4,transfer:.8};

// A regular icosahedron with a central node. Both bodies share a symmetry axis.
const phi=(1+Math.sqrt(5))/2,verts=[],faces=[],cells=[];
for(const a of [-1,1])for(const b of [-phi,phi])verts.push([0,a,b],[a,b,0],[b,0,a]);
function edge(i,j){return Math.abs(Math.hypot(...verts[i].map((x,k)=>x-verts[j][k]))-2)<1e-6}
for(let i=0;i<12;i++)for(let j=0;j<i;j++)if(edge(i,j))for(let k=0;k<j;k++){
  if(!edge(i,k)||!edge(j,k))continue;
  const [x,y,z]=verts[i],[u,v,w]=verts[j],[a,b,c]=verts[k];
  const det=x*(v*c-w*b)-y*(u*c-w*a)+z*(u*b-v*a);
  faces.push(...(det>0?[i,j,k]:[i,k,j]));
  cells.push(12,i,j,k);
}
verts.push([0,0,0]);
const half=.075;
function body(x,y,vx,mass){
  const points=Float32Array.from(verts.flat(),(v,k)=>v*half/phi+[x,y,0][k%3]);
  const shell=Rheon.createBody(points,cells,faces);
  const masses=Float32Array.from(shell.invMass,w=>mass/w);
  return {shell,masses,velocity:Float32Array.from(points,(_,k)=>k%3===0?vx:0)};
}

// Read the six-float position / velocity records returned by step().
// The first two bodies face each other. Opposed load uses the outer
// limits of the third body, independently of the centre's velocity.
function measure(q,b,{shell,masses}){
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  let x=0,v=0,m=0;
  for(let j=0;j<shell.n;j++){
    const k=6*(b*shell.n+j),w=masses[j];
    x+=w*q[k];v+=w*q[k+3];m+=w;
    for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],q[k+a]);hi[a]=Math.max(hi[a],q[k+a]);}
  }
  const span=lo.map((l,a)=>(hi[a]-l)/(2*half));
  const side=b===1?-1:1;
  const face=side===1?hi[0]:lo[0];
  return {x:x/m,v:v/m,lo:lo[0],hi:hi[0],dent:1-side*(face-x/m)/half,
    squeeze:1-span[0],bulge:.5*(span[1]+span[2])-1};
}

export {dt, options, half, body, measure};
