export const BOARD_DIMENSION = 4;
export type Direction2048 = 'left' | 'up' | 'down' | 'right';

export interface Game2048 {
  board: readonly number[];
  score: number;
}

export function slide2048Row(row: readonly number[]) {
  const active = row.filter(Boolean);
  const tiles: number[] = [];
  let gained = 0;
  for (let index = 0; index < active.length; index += 1) {
    const current = active[index];
    if (active[index + 1] === current) {
      const combined = current * 2;
      tiles.push(combined);
      gained += combined;
      index += 1;
    } else {
      tiles.push(current);
    }
  }
  while (tiles.length < BOARD_DIMENSION) tiles.push(0);
  return { tiles, gained };
}

function laneCell(lane: number, index: number, direction: Direction2048) {
  const offset = direction === 'down' || direction === 'right' ? BOARD_DIMENSION - index - 1 : index;
  return direction === 'left' || direction === 'right'
    ? lane * BOARD_DIMENSION + offset
    : offset * BOARD_DIMENSION + lane;
}

function spawnTile(board: readonly number[], random: () => number) {
  const free = board.flatMap((tile, index) => (!tile ? [index] : []));
  if (!free.length) return board;
  const next = board.slice();
  const slot = free[Math.min(free.length - 1, Math.floor(random() * free.length))];
  next[slot] = random() < 0.9 ? 2 : 4;
  return next;
}

export function newGame2048(random: () => number = Math.random): Game2048 {
  const board = Array<number>(BOARD_DIMENSION ** 2).fill(0);
  return { board: spawnTile(spawnTile(board, random), random), score: 0 };
}

export interface TileTravel2048 { from: number; to: number; value: number }

export interface MovePlan2048 {
  game: Game2048;
  travel: TileTravel2048[];
  arrivals: number[];
}

export function planMove2048(game: Game2048, direction: Direction2048, random: () => number = Math.random): MovePlan2048 | null {
  const board = game.board.slice();
  const travel: TileTravel2048[] = [];
  const arrivals: number[] = [];
  let gained = 0;
  for (let lane = 0; lane < BOARD_DIMENSION; lane += 1) {
    const indices = Array.from({ length: BOARD_DIMENSION }, (_, i) => laneCell(lane, i, direction));
    const active = indices.filter((index) => game.board[index] !== 0);
    indices.forEach((index) => { board[index] = 0; });
    let destination = 0;
    for (let index = 0; index < active.length; index += 1) {
      const from = active[index];
      const value = game.board[from];
      const to = indices[destination++];
      const nextFrom = active[index + 1];
      travel.push({ from, to, value });
      if (nextFrom !== undefined && game.board[nextFrom] === value) {
        travel.push({ from: nextFrom, to, value });
        board[to] = value * 2;
        gained += value * 2;
        arrivals.push(to);
        index += 1;
      } else {
        board[to] = value;
      }
    }
  }
  // A blocked input cannot change the board, score, or random state.
  if (board.every((value, index) => value === game.board[index])) return null;
  const spawned = spawnTile(board, random);
  const newIndex = spawned.findIndex((value, index) => value !== board[index]);
  if (newIndex !== -1) arrivals.push(newIndex);
  return { game: { board: spawned, score: game.score + gained }, travel, arrivals };
}

export function playMove2048(game: Game2048, direction: Direction2048, random: () => number = Math.random): Game2048 {
  return planMove2048(game, direction, random)?.game ?? game;
}

export function isGameOver2048(board: readonly number[]): boolean {
  if (board.some((tile) => tile === 0)) return false;
  for (let index = 0; index < board.length; index += 1) {
    const nextColumn = index % BOARD_DIMENSION + 1;
    if (nextColumn < BOARD_DIMENSION && board[index] === board[index + 1]) return false;
    const below = index + BOARD_DIMENSION;
    if (below < board.length && board[index] === board[below]) return false;
  }
  return true;
}
