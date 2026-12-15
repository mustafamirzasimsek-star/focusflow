import assert from 'node:assert/strict';
import test from 'node:test';
import { clockFieldsFor, countdownParts, dateShortcut, localTargetMs, readCountdowns, sortCountdowns } from '../src/utils/countdown.ts';

test('uses a valid local leap date down to the selected second', () => {
  const local = new Date(2028, 1, 29, 13, 15, 52);
  assert.equal(localTargetMs(clockFieldsFor(local.getTime())), local.getTime());
});
test('rejects invalid dates, times, and partially typed fields without rolling forward', () => {
  const fields = { day: '29', month: '02', year: '2027', hour: '09', minute: '00', second: '00' };
  for (const patch of [{}, {year:'2028',hour:'24'}, {year:'2028',second:'60'}, {year:'2028',minute:''}, {year:'028'}, {year:'2028',month:'00'}]) {
    assert.equal(localTargetMs({...fields,...patch}),null);
  }
});
test('date shortcuts follow the local calendar across month and year boundaries', () => {
  assert.deepEqual(dateShortcut(new Date(2026,11,31,23).getTime(),1),{day:'01',month:'01',year:'2027'});
});
test('splits days, hours, minutes, seconds and clamps at zero', () => {
  assert.deepEqual(countdownParts(90061000,0),{days:1,hours:1,minutes:1,seconds:1,ended:false});
  assert.equal(countdownParts(1000,999).seconds,1);
  assert.deepEqual(countdownParts(1000,1000),{days:0,hours:0,minutes:0,seconds:0,ended:true});
  assert.equal(countdownParts(1000,1500).ended,true);
});
test('future dates come first, completed dates stay available most recent first', () => {
  const events=[1,9,3,6].map(n=>({id:String(n),title:'Custom',kind:'event',targetMs:n}));
  assert.deepEqual(sortCountdowns(events,4).map(e=>e.targetMs),[6,9,3,1]);
  assert.deepEqual(events.map(e=>e.targetMs),[1,9,3,6]);
  assert.deepEqual(readCountdowns(JSON.stringify(events)),events);
  assert.throws(()=>readCountdowns(JSON.stringify([...events,events[0]])));
  assert.throws(()=>readCountdowns('[{"id":"invalid","targetMs":null}]'));
});
