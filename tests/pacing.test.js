import test from 'node:test';
import assert from 'node:assert/strict';
import {pacedStep, stepPlan} from '../src/rheon-webgpu.js';
test('alternating refresh intervals settle at their mean without catch-up bursts',()=>{
 let previous=0,total=0;
 for(let i=0;i<300;i++){
   let next=pacedStep(i%2?.021:.011,previous);
   if(i>=100){assert.ok(Math.abs(next-previous)<.0023);total+=next;}
   previous=next;
 }
 assert.ok(Math.abs(total-3.2)<1e-6);
 assert.ok(pacedStep(10,previous)<=.022);
 assert.equal(pacedStep(.001,0),.004);
});

test('strict contacts keep a stable step count near the refresh boundary',()=>{
 let previous=1;
 for(const interval of [.013,.011,.012,.011,.0125,.010]){
   const {steps,dt}=stepPlan(interval,true,previous);
   assert.equal(steps,2);
   assert.equal(dt*steps,interval);
   previous=steps;
 }
 assert.deepEqual(stepPlan(.009,true,previous),{steps:1,dt:.009});
 assert.deepEqual(stepPlan(.012,true,1),{steps:1,dt:.012});
 assert.deepEqual(stepPlan(.033,true,2),{steps:2,dt:.011});
 assert.deepEqual(stepPlan(.033,false,2),{steps:1,dt:.022});
 assert.deepEqual(stepPlan(.001,true,2),{steps:1,dt:.004});
});
