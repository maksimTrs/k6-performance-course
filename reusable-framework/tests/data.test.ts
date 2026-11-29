import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reusableIndex, uniqueIndex, businessKey } from '../src/framework/data/allocation.ts';
import { textLines, jsonRecords } from '../src/framework/data/parsers.ts';
test('reusable data wraps intentionally; unique data fails rather than recycling',()=>{
  assert.equal(reusableIndex(4,3),1); assert.equal(uniqueIndex(2,3),2);
  assert.throws(()=>uniqueIndex(3,3),/exhausted/); assert.throws(()=>reusableIndex(1,0),/empty/);
});
test('independent generators and scenarios have disjoint transaction keys',()=>{
  assert.notEqual(businessKey('r','a','checkout',0),businessKey('r','b','checkout',0));
  assert.notEqual(businessKey('r','a','checkout',0),businessKey('r','a','checkout_warmup',0));
});
test('text fixture parser ignores comments and accepts CRLF; JSON enforces an array',()=>{
  assert.deepEqual(textLines('# comment\r\napple\r\n\r\n banana '),['apple','banana']);
  assert.throws(()=>jsonRecords('{}'),/array/);
});

test('exclusive partitions cannot cross into a neighboring scenario range',()=>{
  assert.equal(uniqueIndex(1,10,4,2),5);
  assert.throws(()=>uniqueIndex(2,10,4,2),/exhausted/);
  assert.throws(()=>uniqueIndex(0,10,9,2),/arguments/);
});
