import assert from 'node:assert/strict';
import test from 'node:test';
import { ultraRegion } from '../src/theme/prismField.ts';
import { readFileSync } from 'node:fs';

test('Ultra tracking clamps its magnetic shift to three pixels and puts the hotspot on the rim',()=>{
  assert.deepEqual(ultraRegion(50,20,100,40),{x:50,y:20,rx:50,ry:0,angle:0,mx:0,my:0});
  for (const [x,y] of [[-10,14],[1000,-50],[50,1000],[5,9]]) {
    const p=ultraRegion(x,y,100,40);
    assert.ok(p.x>=0&&p.x<=100&&p.y>=0&&p.y<=40);
    assert.ok(Math.abs(p.mx)<=3&&Math.abs(p.my)<=3);
    assert.ok(Number.isFinite(p.angle));
  }
});
test('Ultra styles remain scoped and degrade cleanly for contrast and motion preferences',()=>{
  const file=readFileSync(new URL('../src/theme/ultraWeb.ts',import.meta.url),'utf8');
  for(const name of ['fill-primary','fill-elevated','fill-recessed','backdrop-hero','backdrop-card','bevel-primary','bevel-pill','bevel-recessed','shadow-float','shadow-hover','spring','fluid'])
    assert.ok(file.includes('--ulg-'+name+':'));
  assert.ok(file.includes('html[data-theme="ultra-liquid"]'));
  assert.ok(file.includes('prefers-reduced-motion:reduce'));
  assert.ok(file.includes('prefers-reduced-transparency:reduce'));
  assert.ok(file.includes('mask-composite:exclude'));
  assert.ok(file.includes('data-ulg-paused'));
  assert.ok(file.includes('data-ulg-lens="on"'));
});
