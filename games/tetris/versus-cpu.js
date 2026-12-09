// Normal Tetris CPU opponent. Uses the same spawn and clockwise turns as the player.
(function (root) {
  'use strict';
  const GOAL_HEIGHT = 20;
  const SPAWN_X = 3;

  function clockwise(matrix) {
    return matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
  }

  function key(matrix) {
    return matrix.map(row => row.join('')).join('/');
  }

  function collides(board, matrix, x, y) {
    const width = board[0].length;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const bx = x + c, by = y + r;
        if (bx < 0 || bx >= width || by >= board.length) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  }

  // Explore translations and turns at spawn only. Every candidate includes a
  // real legal route; a free destination on the far side of a stack isn't enough.
  function landings(board, matrix) {
    if (collides(board, matrix, SPAWN_X, 0)) return [];
    const rotations = [matrix];
    let m = clockwise(matrix);
    while (key(m) !== key(matrix) && rotations.length < 4) {
      rotations.push(m);
      m = clockwise(m);
    }
    const width = board[0].length;
    const seen = new Uint8Array(width * rotations.length);
    const queue = [{x: SPAWN_X, r: 0, moves: []}];
    const choices = [];
    seen[SPAWN_X] = 1;

    for (let i = 0; i < queue.length; i++) {
      const {x, r, moves} = queue[i];
      const shape = rotations[r];
      let y = 0;
      while (!collides(board, shape, x, y + 1)) y++;
      choices.push({matrix: shape, x, y, moves});

      const neighbors = [
        [x - 1, r, 'left'], [x + 1, r, 'right'],
        [x, (r + 1) % rotations.length, 'rotate']
      ];
      for (const [nx, nr, move] of neighbors) {
        if (nx < 0 || nx >= width || seen[nr * width + nx]) continue;
        if (collides(board, rotations[nr], nx, 0)) continue;
        seen[nr * width + nx] = 1;
        queue.push({x: nx, r: nr, moves: moves.concat(move)});
      }
    }
    return choices;
  }

  function simulate(board, landing) {
    const {matrix, x, y} = landing;
    const next = board.map(row => row.slice());
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c]) next[y + r][x + c] = 1;
      }
    }
    const width = next[0].length;
    const survivors = next.filter(row => row.some(cell => !cell));
    const cleared = next.length - survivors.length;
    for (let i = 0; i < cleared; i++) survivors.unshift(Array(width).fill(0));
    return {board: survivors, cleared};
  }

  function evaluate(board, cleared, level) {
    const h = board.length, w = board[0].length;
    const heights = Array(w).fill(0);
    let holes = 0, covered = 0, aggregate = 0, max = 0, bump = 0;
    for (let x = 0; x < w; x++) {
      let filled = 0;
      for (let y = 0; y < h; y++) {
        if (board[y][x]) {
          if (!filled) heights[x] = h - y;
          filled++;
        } else if (filled) {
          holes++;
          covered += Math.min(4, filled);
        }
      }
      const height = heights[x];
      aggregate += height;
      max = Math.max(max, height);
      if (x) bump += Math.abs(height - heights[x - 1]);
    }

    // Keep one edge well available when well below the ceiling (hard only).
    let edgeWell = 0;
    if (level === 'hard' && max <= 11) {
      for (const [edge, inner] of [[0, 1], [w - 1, w - 2]]) {
        const difference = heights[inner] - heights[edge];
        if (difference >= 2 && difference <= 5) {
          edgeWell = Math.max(edgeWell, difference * .52);
        }
      }
    }
    const danger = Math.max(0, max - (h - 6));
    const lineValue = (
      level === 'hard' ? [0, 3.8, 8.7, 15.2, 26] : [0, 5.7, 10.8, 16.2, 22]
    )[cleared] || 0;
    return lineValue + edgeWell - aggregate * .49 - holes * (level === 'easy' ? 1.7 : 3.65)
      - covered * .17 - bump * .31 - max * .19 - danger * danger * 1.6;
  }

  function choose(board, matrix, difficulty, nextMatrix, rng) {
    if (!Array.isArray(board) || board.length !== GOAL_HEIGHT ||
        !Array.isArray(board[0]) || board[0].length !== 10 ||
        !Array.isArray(matrix) || !matrix.length || !matrix[0].length) return null;
    rng = typeof rng === 'function' ? rng : Math.random;
    const level = difficulty === 'easy' || difficulty === 'hard' ? difficulty : 'normal';
    const choices = landings(board, matrix).map(landing => {
      const result = simulate(board, landing);
      return {landing, result, value: evaluate(result.board, result.cleared, level)};
    });
    if (!choices.length) return null;

    if (level === 'hard' && Array.isArray(nextMatrix) && nextMatrix.length && nextMatrix[0].length) {
      for (const choice of choices) {
        const following = landings(choice.result.board, nextMatrix);
        if (!following.length) {
          choice.value -= 10000;
          continue;
        }
        let bestNext = -Infinity;
        for (const next of following) {
          const out = simulate(choice.result.board, next);
          bestNext = Math.max(bestNext, evaluate(out.board, out.cleared, level));
        }
        choice.value += bestNext * .68;
      }
    }

    choices.sort((a, b) => b.value - a.value ||
      a.landing.moves.length - b.landing.moves.length ||
      a.landing.x - b.landing.x);
    // Easy deliberately samples middling drops. Normal occasionally picks a
    // near-best drop; only Hard evaluates the visible next piece every turn.
    const roll = level === 'hard' ? 1 : rng();
    const mistake = level === 'easy' ? .55 : .2;
    const poolSize = Math.min(choices.length, level === 'easy' ? 12 : 4);
    const index = roll < mistake ? Math.min(poolSize - 1, Math.floor(rng() * poolSize)) : 0;
    const {matrix: chosen, x, y, moves} = choices[index].landing;
    return {matrix: chosen.map(row => row.slice()), x, y, moves: moves.slice()};
  }

  root.TetrisVersusCPU = Object.freeze({choose});
})(typeof window !== 'undefined' ? window : globalThis);
