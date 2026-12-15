import assert from 'node:assert/strict';
import test from 'node:test';
import { isGameOver2048, newGame2048, planMove2048, playMove2048, slide2048Row } from '../src/utils/game2048.ts';

test('2048 starts with two distinct tiles and zero score', () => {
  const state = newGame2048(() => 0);
  assert.deepEqual(state.board.slice(0, 4), [2, 2, 0, 0]);
  assert.equal(state.board.length, 16);
  assert.equal(state.board.filter(Boolean).length, 2);
  assert.equal(state.score, 0);
});

test('2048 combines tiles once per move and handles triples', () => {
  assert.deepEqual(slide2048Row([2, 2, 2, 2]), { tiles: [4, 4, 0, 0], gained: 8 });
  assert.deepEqual(slide2048Row([4, 4, 8, 0]), { tiles: [8, 8, 0, 0], gained: 8 });
  assert.deepEqual(slide2048Row([2, 0, 2, 2]), { tiles: [4, 2, 0, 0], gained: 4 });
});

test('2048 moves in all four directions and never mutates the old board', () => {
  const board = Object.freeze([2, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0]);
  const base = { board, score: 12 };
  // Spawn in the last free slot to keep the intended merged cell predictable.
  for (const [dir, indices] of [['left', [0, 8]], ['right', [3, 11]], ['up', [0, 3]], ['down', [12, 15]]]) {
    const rng = [0.99999, 0.01];
    const next = playMove2048(base, dir, () => rng.shift());
    assert.deepEqual(indices.map((index) => next.board[index]), [4, 4], dir);
    assert.equal(next.score, 20, dir);
    assert.equal(next.board.filter(Boolean).length, 3, dir);
  }
  assert.deepEqual(board, [2, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0]);
});

test('2048 does not spawn a tile after a no-op', () => {
  const same = { board: [2, 4, 8, 16, ...Array(12).fill(0)], score: 8 };
  assert.equal(playMove2048(same, 'left', () => { throw new Error('unexpected spawn'); }), same);
});

test('2048 game over requires a full board and no horizontal or vertical match', () => {
  const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  assert.equal(isGameOver2048(full), true);
  assert.equal(isGameOver2048([0, ...full.slice(1)]), false);
  assert.equal(isGameOver2048([4, ...full.slice(1)]), false);
  const vertical = [...full]; vertical[4] = 2;
  assert.equal(isGameOver2048(vertical), false);
});

test('2048 can reach 2048 and continue above it', () => {
  const base = { board: [1024, 1024, 0, 0, ...Array(12).fill(0)], score: 0 };
  const win = playMove2048(base, 'left', () => 0);
  assert.equal(win.board[0], 2048);
  assert.equal(win.score, 2048);
  assert.notEqual(playMove2048(win, 'down', () => 0), win);
});

test('2048 animation traces each original tile to its real destination', () => {
  const board = [0, 2, 0, 2, 4, 0, 0, 0, ...Array(8).fill(0)];
  const plan = planMove2048({ board, score: 2 }, 'left', () => 0);
  assert.deepEqual(plan.travel, [
    { from: 1, to: 0, value: 2 }, { from: 3, to: 0, value: 2 }, { from: 4, to: 4, value: 4 },
  ]);
  assert.deepEqual(plan.arrivals, [0, 1]);
  assert.deepEqual(plan.game.board.slice(0, 5), [4, 2, 0, 0, 4]);
  assert.equal(plan.game.score, 6);
  assert.equal(planMove2048({ board: plan.game.board, score: 6 }, 'left'), null);
});
