import test from 'node:test';
import assert from 'node:assert/strict';
import {pacedStep} from '../src/rheon-webgpu.js';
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
