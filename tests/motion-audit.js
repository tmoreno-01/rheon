// Sample display controls and physical vertices separately. A pinned body
// would appear perfectly stable, so also check for retained movement.
export function motionAudit() {
  let reversals=0, rawReversals=0;
  let older, previous, count=0, motion=0, shown=0, acceleration=0, visible=0;
  return {
    async sample(sim, physical) {
      const display=await sim.snapshot(true);
      if (!display.every(Number.isFinite)) throw Error('Invalid display state');
      if (older) {
        for (let i=0;i<sim.vertices*4;i++) {
          if (i%4===3) continue;
          const d=display[i]-previous.display[i];
          const p=physical[i]-previous.physical[i];
          // Count only the portion of travel retraced on the next frame.
          // A slow turning point contributes little even on a long swing.
          const back=previous.display[i]-older.display[i];
          const rawBack=previous.physical[i]-older.physical[i];
          if(d*back<0)reversals+=Math.min(d*d,back*back);
          if(p*rawBack<0)rawReversals+=Math.min(p*p,rawBack*rawBack);
          shown+=d*d;
          motion+=p*p;
          visible+=(d-previous.display[i]+older.display[i])**2;
          acceleration+=(p-previous.physical[i]+older.physical[i])**2;
        }
        count+=sim.vertices;
      }
      older=previous;
      previous={physical,display};
    },
    verify(maxDelta=Infinity, minSpeed=0, maxReversal=Infinity) {
      const change=Math.sqrt(visible/acceleration);
      const retained=Math.sqrt(shown/motion);
      // Physical displacement and second difference in world units per
      // sample at the fixture's fixed interval, before display reconstruction.
      const rawSpeed=Math.sqrt(motion/count);
      const rawDelta=Math.sqrt(acceleration/count);
      const reversal=Math.sqrt(reversals/count), rawReversal=Math.sqrt(rawReversals/count);
      const report=JSON.stringify({reversal,rawReversal,count,change,retained,rawSpeed,rawDelta});
      if (!(rawDelta<maxDelta && rawSpeed>minSpeed && reversal<maxReversal)) throw Error(report);
      if (!(count>0 && change<.93 && retained>.75 && retained<1.05)) throw Error(report);
      console.log('Motion audit',report);
    }
  };
}
