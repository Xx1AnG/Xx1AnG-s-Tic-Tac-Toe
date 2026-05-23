const assert = require("assert");
const Engine = require("../src/engine");

function board(cells) {
  return cells.split("").map((cell) => (cell === "-" ? "" : cell));
}

const rowWin = board("XXX------");
assert.deepStrictEqual(Engine.getOutcome(rowWin), {
  over: true,
  winner: "X",
  line: [0, 1, 2],
  draw: false,
});

const diagonalWin = board("O---O---O");
assert.strictEqual(Engine.getOutcome(diagonalWin).winner, "O");

const draw = board("XOXOOXXXO");
assert.deepStrictEqual(Engine.getOutcome(draw), {
  over: true,
  winner: null,
  line: [],
  draw: true,
});

const original = board("X--------");
const next = Engine.takeMove(original, 4, "O");
assert.strictEqual(original[4], "");
assert.strictEqual(next[4], "O");

assert.strictEqual(Engine.findImmediateMove(board("OO-XX----"), "O"), 2);
assert.strictEqual(Engine.findImmediateMove(board("XX-OO----"), "X"), 2);

const mustWin = board("OO-XX----");
assert.strictEqual(Engine.findBestMove(mustWin, "O"), 2);

const mustBlock = board("XX-O-----");
assert.strictEqual(Engine.findBestMove(mustBlock, "O"), 2);

const firstMove = Engine.findBestMove(Engine.createBoard(), "X");
assert.ok([0, 4].includes(firstMove));

const impossibleBlocks = Engine.getAiMove(board("XX-O-----"), "O", "impossible");
assert.strictEqual(impossibleBlocks, 2);

console.log("engine tests passed");
