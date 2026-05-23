(function () {
  const Engine = window.TicTacToeEngine;
  const STORAGE_KEY = "tic-tac-toe-arena-state";
  const cells = Array.from(document.querySelectorAll(".cell"));
  const statusText = document.querySelector("#statusText");
  const roundText = document.querySelector("#roundText");
  const currentMark = document.querySelector("#currentMark");
  const moveCount = document.querySelector("#moveCount");
  const moveHistory = document.querySelector("#moveHistory");
  const scoreX = document.querySelector("#scoreX");
  const scoreO = document.querySelector("#scoreO");
  const scoreDraw = document.querySelector("#scoreDraw");
  const newRoundButton = document.querySelector("#newRoundButton");
  const resetButton = document.querySelector("#resetButton");
  const modeButtons = Array.from(document.querySelectorAll("[data-mode]"));
  const difficultyButtons = Array.from(document.querySelectorAll("[data-difficulty]"));
  const markButtons = Array.from(document.querySelectorAll("[data-mark]"));
  const difficultyControl = document.querySelector("#difficultyControl");
  const markControl = document.querySelector("#markControl");

  const defaultState = {
    board: Engine.createBoard(),
    mode: "ai",
    difficulty: "medium",
    humanMark: "X",
    aiMark: "O",
    current: "X",
    round: 1,
    scores: { X: 0, O: 0, draw: 0 },
    moves: [],
    busy: false,
  };

  let state = loadState();
  let aiTimer = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || typeof saved !== "object") return { ...defaultState };
      return {
        ...defaultState,
        ...saved,
        board: Array.isArray(saved.board) && saved.board.length === 9
          ? saved.board
          : Engine.createBoard(),
        scores: { ...defaultState.scores, ...saved.scores },
        moves: Array.isArray(saved.moves) ? saved.moves : [],
        busy: false,
      };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    const snapshot = { ...state, busy: false };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }

  function clearAiTimer() {
    if (aiTimer) {
      window.clearTimeout(aiTimer);
      aiTimer = null;
    }
    state.busy = false;
  }

  function setActive(buttons, value, key) {
    buttons.forEach((button) => {
      const active = button.dataset[key] === value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-checked", String(active));
    });
  }

  function displayName(mark) {
    if (state.mode === "local") return `玩家 ${mark}`;
    return mark === state.humanMark ? `你 (${mark})` : `AI (${mark})`;
  }

  function syncSettingsControls() {
    setActive(modeButtons, state.mode, "mode");
    setActive(difficultyButtons, state.difficulty, "difficulty");
    setActive(markButtons, state.humanMark, "mark");

    const isAi = state.mode === "ai";
    difficultyControl.classList.toggle("is-disabled", !isAi);
    markControl.classList.toggle("is-disabled", !isAi);
    difficultyButtons.forEach((button) => {
      button.disabled = !isAi;
    });
    markButtons.forEach((button) => {
      button.disabled = !isAi;
    });
  }

  function newRound(increment = true) {
    clearAiTimer();
    state.board = Engine.createBoard();
    state.current = "X";
    state.moves = [];
    if (increment) state.round += 1;
    render();
    saveState();
    maybeScheduleAi();
  }

  function resetScores() {
    clearAiTimer();
    state.scores = { X: 0, O: 0, draw: 0 };
    state.round = 1;
    state.board = Engine.createBoard();
    state.current = "X";
    state.moves = [];
    render();
    saveState();
    maybeScheduleAi();
  }

  function endTurn(outcome) {
    if (outcome.over) {
      if (outcome.draw) {
        state.scores.draw += 1;
      } else {
        state.scores[outcome.winner] += 1;
      }
      render();
      saveState();
      return;
    }

    state.current = Engine.otherMark(state.current);
    render();
    saveState();
    maybeScheduleAi();
  }

  function makeMove(index, mark) {
    state.board = Engine.takeMove(state.board, index, mark);
    state.moves.push({ mark, index, actor: displayName(mark) });
    endTurn(Engine.getOutcome(state.board));
  }

  function canHumanMove(index) {
    const outcome = Engine.getOutcome(state.board);
    if (outcome.over || state.busy || state.board[index]) return false;
    if (state.mode === "ai" && state.current !== state.humanMark) return false;
    return true;
  }

  function handleCellClick(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (!canHumanMove(index)) return;
    makeMove(index, state.current);
  }

  function maybeScheduleAi() {
    const outcome = Engine.getOutcome(state.board);
    if (state.mode !== "ai" || outcome.over || state.current !== state.aiMark) return;

    state.busy = true;
    render();
    aiTimer = window.setTimeout(() => {
      const currentOutcome = Engine.getOutcome(state.board);
      if (currentOutcome.over || state.mode !== "ai" || state.current !== state.aiMark) {
        state.busy = false;
        render();
        return;
      }
      const move = Engine.getAiMove(state.board, state.aiMark, state.difficulty);
      state.busy = false;
      aiTimer = null;
      if (move !== null) makeMove(move, state.aiMark);
    }, state.difficulty === "impossible" ? 420 : 320);
  }

  function statusFor(outcome) {
    if (outcome.over) {
      if (outcome.draw) return "平局";
      return `${displayName(outcome.winner)} 赢了`;
    }
    if (state.busy) return "AI 正在落子";
    if (state.mode === "ai") {
      return state.current === state.humanMark
        ? `你的回合 ${state.humanMark}`
        : `AI 回合 ${state.aiMark}`;
    }
    return `轮到玩家 ${state.current}`;
  }

  function cellLabel(index, value) {
    const row = Math.floor(index / 3) + 1;
    const column = (index % 3) + 1;
    return value
      ? `第 ${row} 行第 ${column} 列，${value}`
      : `第 ${row} 行第 ${column} 列，空`;
  }

  function renderBoard(outcome) {
    cells.forEach((cell, index) => {
      const value = state.board[index];
      cell.innerHTML = value
        ? `<span class="mark mark-${value.toLowerCase()}">${value}</span>`
        : "";
      cell.classList.toggle("win", outcome.line.includes(index));
      cell.setAttribute("aria-disabled", String(Boolean(value) || outcome.over || state.busy));
      cell.setAttribute("aria-label", cellLabel(index, value));
    });
  }

  function renderHistory() {
    moveHistory.innerHTML = "";
    const fragment = document.createDocumentFragment();
    state.moves.slice(-9).forEach((move, index) => {
      const item = document.createElement("li");
      const cellNumber = move.index + 1;
      item.innerHTML = `<strong>${index + 1}. ${move.mark}</strong><span>${cellNumber} 格</span>`;
      fragment.appendChild(item);
    });
    moveHistory.appendChild(fragment);
  }

  function renderScores() {
    scoreX.textContent = String(state.scores.X);
    scoreO.textContent = String(state.scores.O);
    scoreDraw.textContent = String(state.scores.draw);
  }

  function render() {
    const outcome = Engine.getOutcome(state.board);
    syncSettingsControls();
    renderBoard(outcome);
    renderScores();
    renderHistory();

    statusText.textContent = statusFor(outcome);
    roundText.textContent = `第 ${state.round} 局`;
    currentMark.textContent = outcome.over ? "-" : state.current;
    moveCount.textContent = String(state.moves.length);
  }

  function updateMode(mode) {
    if (state.mode === mode) return;
    clearAiTimer();
    state.mode = mode;
    state.aiMark = Engine.otherMark(state.humanMark);
    newRound(true);
  }

  function updateDifficulty(difficulty) {
    if (state.difficulty === difficulty) return;
    clearAiTimer();
    state.difficulty = difficulty;
    newRound(true);
  }

  function updateHumanMark(mark) {
    if (state.humanMark === mark) return;
    clearAiTimer();
    state.humanMark = mark;
    state.aiMark = Engine.otherMark(mark);
    newRound(true);
  }

  function handleBoardKeydown(event) {
    const currentIndex = cells.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    const row = Math.floor(currentIndex / 3);
    const col = currentIndex % 3;
    let nextIndex = currentIndex;

    if (event.key === "ArrowUp") nextIndex = ((row + 2) % 3) * 3 + col;
    if (event.key === "ArrowDown") nextIndex = ((row + 1) % 3) * 3 + col;
    if (event.key === "ArrowLeft") nextIndex = row * 3 + ((col + 2) % 3);
    if (event.key === "ArrowRight") nextIndex = row * 3 + ((col + 1) % 3);
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      document.activeElement.click();
      return;
    }

    if (nextIndex !== currentIndex) {
      event.preventDefault();
      cells[nextIndex].focus();
    }
  }

  cells.forEach((cell) => {
    cell.addEventListener("click", handleCellClick);
    cell.addEventListener("keydown", handleBoardKeydown);
  });

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => updateMode(button.dataset.mode));
  });

  difficultyButtons.forEach((button) => {
    button.addEventListener("click", () => updateDifficulty(button.dataset.difficulty));
  });

  markButtons.forEach((button) => {
    button.addEventListener("click", () => updateHumanMark(button.dataset.mark));
  });

  newRoundButton.addEventListener("click", () => newRound(true));
  resetButton.addEventListener("click", resetScores);

  render();
  maybeScheduleAi();
})();
