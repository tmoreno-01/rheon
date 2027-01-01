import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source=readFileSync(new URL('../src/rheon-webgpu.js',import.meta.url),'utf8');
const shaders=[...source.matchAll(/const (common|renderCode|inspectCode)=\x60([\s\S]*?)\x60;/g)];
const reserved=new Set('NULL Self abstract active alignas alignof as asm asm_fragment async attribute auto await become bf16 binding_array cast catch class co_await co_return co_yield coherent column_major common compile compile_fragment concept const_cast consteval constexpr constinit crate debug decltype delete demote demote_to_helper do dxil dynamic_cast enum explicit export extends extern external fallthrough filter final finally friend from fxgroup get goto groupshared handle highp i8 i16 i64 impl implements import inline instanceof interface layout lowp macro macro_rules match mat mediump meta mod module move mut mutable namespace new nil noinline nointerpolation noperspective null nullptr of operator package packoffset partition pass patch pixelfragment precise precision premerge priv protected pub public readonly ref regardless register reinterpret_cast requires resource restrict self set shared sizeof smooth snorm static static_assert static_cast std subroutine super target template this thread_local throw trait try type typedef typeid typename u8 u16 u64 union unless unorm unsafe unsized use using varying virtual volatile wgsl where with writeonly yield f64 vec void'.split(' '));
test('embedded WGSL avoids reserved identifiers and ungrouped mixed logical operators',()=>{
  assert.equal(shaders.length,3);
  for(const [,name,body] of shaders){
    const s=body.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,'');
    const bad=[...new Set([...s.matchAll(/\b[A-Za-z_]\w*\b/g)].map(m=>m[0]).filter(x=>reserved.has(x)))];
    assert.deepEqual(bad,[],name+' reserved tokens');
    const stack=[new Set()];
    const check=ops=>assert.ok(ops.size<2,name+' mixes && and || without parentheses');
    for(const m of s.matchAll(/\(|\)|&&|\|\||[;{},]/g)){
      const token=m[0];
      if(token==='(')stack.push(new Set());
      else if(token===')'){assert.ok(stack.length>1);check(stack.pop());}
      else if(token==='&&'||token==='||')stack.at(-1).add(token);
      else{check(stack.at(-1));stack[stack.length-1]=new Set();}
    }
    assert.equal(stack.length,1);check(stack[0]);
  }
});
// This is a regression lint, not a substitute for a real WebGPU compiler or device test.
