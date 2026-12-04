"use strict";

// Eight row masks keep placement, collision and simultaneous line clears inexpensive.
const BlockBlastSolver = (() => {
 const FULL = 255;
 const bits = Array.from({length:256}, (_, n) => n.toString(2).replaceAll("0", "").length);
 const lineValue = [0, 0, 0, 0, 1, 3, 7, 13, 0];
 const profiles = new Map();

 function profile(piece) {
  const key = JSON.stringify(piece.shape);
  if (profiles.has(key)) return profiles.get(key);
  const height = Math.max(...piece.shape.map(([y]) => y)) + 1;
  const width = Math.max(...piece.shape.map(([, x]) => x)) + 1;
  const masks = Array(height).fill(0);
  for (const [y, x] of piece.shape) masks[y] |= 1 << x;
  const positions = [];
  for (let r = 0; r <= 8 - height; r++) {
   for (let c = 0; c <= 8 - width; c++) {
    positions.push({r, c, masks:masks.map(mask => mask << c)});
   }
  }
  const shape = {key, positions, size:piece.shape.length};
  profiles.set(key, shape);
  return shape;
 }

 const encode = board => board.map(row => row.reduce((mask, cell, c) => cell ? mask | (1 << c) : mask, 0));
 const fits = (rows, pos) => pos.masks.every((mask, dy) => !(rows[pos.r + dy] & mask));

 function simulate(node, pos) {
  const rows = node.rows.slice();
  for (let dy = 0; dy < pos.masks.length; dy++) rows[pos.r + dy] |= pos.masks[dy];
  const cols = rows.reduce((mask, row) => mask & row, FULL);
  let lines = bits[cols], found = 0, gems = node.gems;
  for (let r = 0; r < 8; r++) {
   const full = rows[r] === FULL;
   if (full) lines++;
   const removed = full ? FULL : cols;
   if (!removed) continue;
   if (gems && (gems[r] & removed)) {
    if (gems === node.gems) gems = gems.slice();
    found += bits[gems[r] & removed];
    gems[r] &= ~removed;
   }
   rows[r] &= ~removed;
  }
  return {rows, gems, lines, found};
 }

 function evaluate(rows, gems) {
  let value = 0, previous = 0, prevPair = 0;
  const columns = [0,0,0,0,0,0,0,0];
  for (let r = 0; r < 8; r++) {
   const row = rows[r], filled = bits[row], empty = FULL ^ row;
   value += lineValue[filled] - filled * 2;
   // Reward connected open areas that can accept several different shapes.
   const pairs = empty & (empty >> 1);
   const squares = pairs & previous;
   value += bits[squares] * 2 + bits[squares & (squares >> 1) & prevPair] * 3;
   previous = pairs;
   prevPair = squares;
   const neighbors = (empty << 1) | (empty >> 1) |
    (r ? FULL ^ rows[r-1] : 0) | (r < 7 ? FULL ^ rows[r+1] : 0);
   value -= bits[empty & ~neighbors] * 9;
   if (gems) value += bits[gems[r]] * lineValue[filled] * 0.6;
   for (let c = 0; c < 8; c++) columns[c] |= ((row >> c) & 1) << r;
  }
  for (const col of columns) value += lineValue[bits[col]];
  if (gems) for (let r = 0; r < 8; r++) {
   for (let c = 0; c < 8; c++) if (gems[r] & (1 << c)) value += lineValue[bits[columns[c]]] * 0.6;
  }
  return value;
 }

 function choose({board, gems, hand, holds}, width) {
  const pieces = [];
  function add(source, group) {
   group.forEach((piece, index) => {
    if (piece) pieces.push({type:source, index, shape:profile(piece)});
   });
  }
  add("hand", hand);
  const handMask = (1 << pieces.length) - 1;
  add("hold", holds);
  const outstanding = (1 << pieces.length) - 1;
  const root = {rows:encode(board), gems:gems ? encode(gems) : null, remaining:outstanding, gain:0};
  let frontier = [root], nodes = 0, depth = 0;
  const roots = new Map();
  const evaluated = new Map();
  let canRefill = false;
  for (let ply = 1; ply <= 3 && frontier.length; ply++) {
   const candidates = [];
   for (const node of frontier) {
    // Identical pieces from the same source have interchangeable moves.
    const seen = new Set();
    for (let i = 0; i < pieces.length; i++) {
     if (!(node.remaining & (1 << i))) continue;
     const piece = pieces[i], identity = piece.type + piece.shape.key;
     if (seen.has(identity)) continue;
     seen.add(identity);
     for (const pos of piece.shape.positions) {
      if (!fits(node.rows, pos)) continue;
      const next = simulate(node, pos);
      const remaining = node.remaining ^ (1 << i);
      const first = node.first ?? (i * 64 + pos.r * 8 + pos.c);
      const gain = node.gain + piece.shape.size + next.lines * 80 + next.found * 190;
      const key = String.fromCharCode(...next.rows) + (next.gems ? String.fromCharCode(...next.gems) : "");
      let boardValue = evaluated.get(key);
      if (boardValue === undefined) {
       boardValue = evaluate(next.rows, next.gems);
       evaluated.set(key, boardValue);
      }
      const refill = !(remaining & handMask);
      const score = gain + boardValue + (refill ? 32 : 0);
      // A fresh hand ends the known sequence. Prefer a route that can finish
      // it or survive the planning horizon before comparing scores.
      const survival = refill ? 3 : ply;
      const prior = roots.get(first);
      if (!prior || survival > prior.survival || (survival === prior.survival && score > prior.score)) {
       roots.set(first, {survival, score});
      }
      canRefill ||= refill;
      nodes++;
      depth = ply;
      if (!refill && ply < 3) candidates.push({...next, remaining, gain, first, score, key});
     }
    }
   }
   candidates.sort((a, b) => b.score - a.score);
   frontier = [];
   const seen = new Set();
   for (const candidate of candidates) {
    const key = candidate.key + candidate.remaining;
    if (seen.has(key)) continue;
    seen.add(key);
    frontier.push(candidate);
    if (frontier.length === width) break;
   }
  }
  const moves = [...roots].sort((a, b) => b[1].survival - a[1].survival || b[1].score - a[1].score)
   .slice(0, 3).map(([key]) => {
   const {type, index} = pieces[Math.floor(key / 64)];
   return {type, index, r:(key >> 3) & 7, c:key & 7};
  });
  // An empty hold gives a fresh random piece. Save a currently blocked piece
  // when the search cannot find a path to the next deal with the known pieces.
  const slot = holds.indexOf(null);
  if (moves.length && !canRefill && slot >= 0) {
   const blocked = pieces.find(p => p.type === "hand" && !p.shape.positions.some(pos => fits(root.rows, pos)));
   if (blocked) moves.unshift({type:"store", index:blocked.index, slot});
  }
  return {moves, depth, nodes};
 }
 return {choose};
})();

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
 self.onmessage = ({data}) => self.postMessage(BlockBlastSolver.choose(data.position, data.width));
}
