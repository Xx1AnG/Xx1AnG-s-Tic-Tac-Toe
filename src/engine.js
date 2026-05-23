(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.TicTacToeEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const EMPTY = "";
  const MARKS = ["X", "O"];
  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  function createBoard() {
    return Array(9).fill(EMPTY);
  }

  function assertBoard(board) {
    if (!Array.isArray(board) || board.length !== 9) {
      throw new Error("Board must be an array with 9 cells.");
    }
  }

  function assertMark(mark) {
    if (!MARKS.includes(mark)) {
      throw new Error("Mark must be X or O.");
    }
  }

  function otherMark(mark) {
    assertMark(mark);
    return mark === "X" ? "O" : "X";
  }

  function availableMoves(board) {
    assertBoard(board);
    return board.reduce((moves, cell, index) => {
      if (cell === EMPTY) moves.push(index);
      return moves;
    }, []);
  }

  function getOutcome(board) {
    assertBoard(board);

    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { over: true, winner: board[a], line, draw: false };
      }
    }

    const draw = availableMoves(board).length === 0;
    return { over: draw, winner: null, line: [], draw };
  }

  function takeMove(board, index, mark) {
    assertBoard(board);
    assertMark(mark);

    if (!Number.isInteger(index) || index < 0 || index > 8) {
      throw new Error("Move index must be between 0 and 8.");
    }
    if (board[index] !== EMPTY) {
      throw new Error("Cell is already occupied.");
    }
    if (getOutcome(board).over) {
      throw new Error("Game is already over.");
    }

    const next = board.slice();
    next[index] = mark;
    return next;
  }

  function findImmediateMove(board, mark) {
    for (const move of availableMoves(board)) {
      const outcome = getOutcome(takeMove(board, move, mark));
      if (outcome.winner === mark) return move;
    }
    return null;
  }

  function minimax(board, turn, aiMark, depth, cache) {
    const outcome = getOutcome(board);
    if (outcome.over) {
      if (outcome.draw) return 0;
      return outcome.winner === aiMark ? 10 - depth : depth - 10;
    }

    const key = board.join("-") + "|" + turn + "|" + aiMark;
    if (cache.has(key)) return cache.get(key);

    const moves = availableMoves(board);
    const scores = moves.map((move) => {
      const next = takeMove(board, move, turn);
      return minimax(next, otherMark(turn), aiMark, depth + 1, cache);
    });

    const best =
      turn === aiMark ? Math.max(...scores) : Math.min(...scores);
    cache.set(key, best);
    return best;
  }

  function findBestMove(board, aiMark) {
    assertBoard(board);
    assertMark(aiMark);
    if (getOutcome(board).over) return null;

    const cache = new Map();
    const moves = availableMoves(board);
    let bestMove = moves[0] ?? null;
    let bestScore = -Infinity;

    for (const move of moves) {
      const next = takeMove(board, move, aiMark);
      const score = minimax(next, otherMark(aiMark), aiMark, 1, cache);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  function pickRandom(items, random = Math.random) {
    if (!items.length) return null;
    return items[Math.floor(random() * items.length)];
  }

  function findMediumMove(board, aiMark, random = Math.random) {
    const humanMark = otherMark(aiMark);
    const winningMove = findImmediateMove(board, aiMark);
    if (winningMove !== null) return winningMove;

    const blockMove = findImmediateMove(board, humanMark);
    if (blockMove !== null) return blockMove;

    if (board[4] === EMPTY) return 4;

    const corners = [0, 2, 6, 8].filter((index) => board[index] === EMPTY);
    if (corners.length) return pickRandom(corners, random);

    return pickRandom(availableMoves(board), random);
  }

  function getAiMove(board, aiMark, difficulty, random = Math.random) {
    assertBoard(board);
    assertMark(aiMark);

    const moves = availableMoves(board);
    if (!moves.length || getOutcome(board).over) return null;

    if (difficulty === "easy") {
      return pickRandom(moves, random);
    }

    if (difficulty === "impossible") {
      return findBestMove(board, aiMark);
    }

    return findMediumMove(board, aiMark, random);
  }

  return {
    EMPTY,
    MARKS,
    WIN_LINES,
    createBoard,
    otherMark,
    availableMoves,
    getOutcome,
    takeMove,
    findImmediateMove,
    findBestMove,
    getAiMove,
  };
});
