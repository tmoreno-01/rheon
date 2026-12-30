// Independent edge-triangle test on the packed simulation snapshot.
// Overlapping axis-aligned bounds alone do not imply an intersection.
export function checkPairs(objects,a){
   let crossings=0,candidates=0;
   let off=0;
   const meshes=objects.map(({shell:s})=>{
     const point=i=>[a[off+i*6],a[off+i*6+1],a[off+i*6+2]];
     const pts=Array.from({length:s.n},(_,i)=>point(i));off+=s.n*6;
     const surf=s.surface,faces=[];
     for(let k=0;k<surf.length;k+=3){
       const tri=[pts[surf[k]],pts[surf[k+1]],pts[surf[k+2]]];
       faces.push({tri,lo:[0,1,2].map(j=>Math.min(...tri.map(p=>p[j]))),hi:[0,1,2].map(j=>Math.max(...tri.map(p=>p[j])))});
     }
     return {pts,faces,edges:s.surfaceEdges};
   });
   const sub=(x,y)=>[x[0]-y[0],x[1]-y[1],x[2]-y[2]];
   const cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
   const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
   for(const m of meshes)for(const [i,j] of m.edges){
     const p=m.pts[i],q=m.pts[j],d=sub(q,p);
     const l=[0,1,2].map(k=>Math.min(p[k],q[k])),h=[0,1,2].map(k=>Math.max(p[k],q[k]));
     for(const other of meshes)if(m!==other)for(const {tri,lo,hi} of other.faces){
       if(h[0]<lo[0]||h[1]<lo[1]||h[2]<lo[2]||l[0]>hi[0]||l[1]>hi[1]||l[2]>hi[2])continue;
       candidates++;
       const [r,b,c]=tri,e=sub(b,r),f=sub(c,r),v=cross(d,f),det=dot(e,v);
       if(Math.abs(det)<1e-13)continue;
       const g=sub(p,r),u=dot(g,v)/det,w=cross(g,e),y=dot(d,w)/det,t=dot(f,w)/det;
       if(u>0&&y>0&&u+y<1&&t>0&&t<1)crossings++;
     }
   }
   return {crossings,candidates};
}
