const game = new Chess();

let selected = null;
let playerColor = "w";
let busy = false;
let aiThinking = false;

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const coachEl = document.getElementById("coachMessage");
const movesEl = document.getElementById("moves");
const suggestionsEl = document.getElementById("suggestions");
const evalWhiteEl = document.getElementById("evalWhite");
const evalTextEl = document.getElementById("evalText");
const moveBadgeEl = document.getElementById("moveBadge");
const askAIButton = document.getElementById("askAI");
const aiLoadingEl = document.getElementById("aiLoading");

const glyphs = {
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟"
};

const centerSquares = ["d4", "d5", "e4", "e5"];

const developmentSquares = [
  "c3", "f3", "c6", "f6",
  "c4", "f4", "c5", "f5"
];

const pieceValues = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0
};

const pieceSquare = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20
  ]
};

function render() {
  boardEl.innerHTML = "";

  const board = game.board();

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const file = String.fromCharCode(97 + col);
      const rank = 8 - row;
      const square = file + rank;

      const cell = document.createElement("div");
      cell.className = "square " + (((row + col) % 2) ? "dark" : "light");
      cell.dataset.square = square;

      if (rank === 1) {
        cell.insertAdjacentHTML(
          "beforeend",
          `<span class="coord file">${file}</span>`
        );
      }

      if (file === "a") {
        cell.insertAdjacentHTML(
          "beforeend",
          `<span class="coord rank">${rank}</span>`
        );
      }

      const piece = board[row][col];

      if (piece) {
        cell.insertAdjacentHTML(
          "beforeend",
          `<span class="piece ${piece.color}">${glyphs[piece.type]}</span>`
        );
      }

      if (selected === square) {
        cell.classList.add("selected");
      }

      if (selected) {
        const legalMoves = game.moves({
          square: selected,
          verbose: true
        });

        if (legalMoves.some(move => move.to === square)) {
          cell.classList.add("legal");

          if (piece) {
            cell.classList.add("capture");
          }
        }
      }

      cell.onclick = () => onSquareClick(square);
      boardEl.appendChild(cell);
    }
  }

  updateStatus();
  updateEvalBar();
}

function onSquareClick(square) {
  if (busy || game.game_over()) return;

  const moves = game.moves({
    square: square,
    verbose: true
  });

  if (selected) {
    const move = game
      .moves({ square: selected, verbose: true })
      .find(item => item.to === square);

    if (move) {
      makeMove(move);
      return;
    }
  }

  if (moves.length && game.turn() === playerColor) {
    selected = square;
  } else {
    selected = null;
  }

  render();
}

function makeMove(move) {
  const colorBefore = game.turn();

  const candidates = game.moves({ verbose: true }).map(candidate => {
    game.move(candidate);

    const score = -search(2, -Infinity, Infinity);

    game.undo();

    return {
      move: candidate,
      score
    };
  });

  candidates.sort((a, b) => b.score - a.score);

  const bestScore = candidates[0].score;
  const chosen = candidates.find(item => item.move.san === move.san);
  const chosenScore = chosen ? chosen.score : bestScore;
  const loss = Math.max(0, bestScore - chosenScore);

  game.move(move);
  selected = null;

  render();
  logMove(move.san);
  showMoveBadge(move, loss, colorBefore);
  clearSuggestions();

  if (game.game_over()) {
    coach(
      game.in_checkmate()
        ? "Chiếu hết. Xem lại nước cuối để tìm điểm sai."
        : "Ván kết thúc."
    );

    return;
  }

  if (game.turn() !== playerColor) {
    busy = true;
    coach("AI đang suy nghĩ...");
    setTimeout(botMove, 80);
  }
}

function botMove() {
  const level = Number(document.getElementById("level").value);
  const moves = game.moves({ verbose: true });

  if (!moves.length) {
    busy = false;
    return;
  }

  let choice;

  if (level === 1 && Math.random() < 0.25) {
    choice = moves[Math.floor(Math.random() * moves.length)];
  } else {
    const depth = level === 1 ? 2 : level === 2 ? 3 : 3;
    const noise = level === 1 ? 0.22 : level === 2 ? 0.05 : 0;

    choice = bestMove(moves, depth, noise);
  }

  makeMove(choice);
  busy = false;
}

function bestMove(moves, depth, noise) {
  const scored = moves.map(move => {
    game.move(move);

    const score = -search(depth - 1, -Infinity, Infinity);

    game.undo();

    return {
      move,
      score
    };
  });

  scored.sort((a, b) => b.score - a.score);

  if (noise > 0) {
    const pool = scored.slice(
      0,
      Math.max(2, Math.round(scored.length * 0.25))
    );

    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  return scored[0].move;
}

function search(depth, alpha, beta) {
  if (game.game_over()) {
    if (game.in_checkmate()) {
      const mateScore = 100000 - game.history().length;

      return game.turn() === "w" ? -mateScore : mateScore;
    }

    return 0;
  }

  if (depth <= 0) {
    return quiescence(alpha, beta);
  }

  const moves = game.moves({ verbose: true });

  if (game.turn() === "w") {
    let value = -Infinity;

    for (const move of moves) {
      game.move(move);

      value = Math.max(
        value,
        search(depth - 1, alpha, beta)
      );

      game.undo();

      alpha = Math.max(alpha, value);

      if (alpha >= beta) break;
    }

    return value;
  }

  let value = Infinity;

  for (const move of moves) {
    game.move(move);

    value = Math.min(
      value,
      search(depth - 1, alpha, beta)
    );

    game.undo();

    beta = Math.min(beta, value);

    if (alpha >= beta) break;
  }

  return value;
}

function quiescence(alpha, beta) {
  const standPat = evaluate();

  if (game.turn() === "w") {
    if (standPat >= beta) return beta;
    alpha = Math.max(alpha, standPat);
  } else {
    if (standPat <= alpha) return alpha;
    beta = Math.min(beta, standPat);
  }

  const captures = game
    .moves({ verbose: true })
    .filter(move => move.captured || move.promotion);

  for (const move of captures) {
    game.move(move);

    const score = -quiescence(-beta, -alpha);

    game.undo();

    if (game.turn() === "w") {
      if (score >= beta) return beta;
      alpha = Math.max(alpha, score);
    } else {
      if (score <= alpha) return alpha;
      beta = Math.min(beta, score);
    }
  }

  return game.turn() === "w" ? alpha : beta;
}

function evaluate() {
  if (game.in_checkmate()) {
    return game.turn() === "w" ? -100000 : 100000;
  }

  if (game.in_draw() || game.in_stalemate()) {
    return 0;
  }

  let score = 0;
  const board = game.board();

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];

      if (!piece) continue;

      const material = pieceValues[piece.type];

      const index = piece.color === "w"
        ? row * 8 + col
        : (7 - row) * 8 + col;

      const positional =
        piece.type === "k" ? 0 : pieceSquare[piece.type][index];

      score +=
        (piece.color === "w" ? 1 : -1) *
        (material + positional);
    }
  }

  if (game.in_check()) {
    score += game.turn() === "w" ? -25 : 25;
  }

  return game.turn() === "w" ? score : -score;
}

function askAI() {
  if (aiThinking || busy || game.game_over()) return;

  aiThinking = true;
  aiLoadingEl.classList.remove("hidden");
  coach("AI đang phân tích thế cờ...");
  clearSuggestions();

  setTimeout(() => {
    const color = game.turn();
    const legalMoves = game.moves({ verbose: true });

    if (!legalMoves.length) {
      aiLoadingEl.classList.add("hidden");
      aiThinking = false;
      return;
    }

    const quick = legalMoves.map(move => {
      game.move(move);

      const score = -search(1, -Infinity, Infinity);

      game.undo();

      return {
        move,
        score
      };
    });

    quick.sort((a, b) => b.score - a.score);

    const topCandidates = quick.slice(0, 6);

    const candidates = topCandidates.map(item => {
      game.move(item.move);

      const score = -search(2, -Infinity, Infinity);
      const reason = buildReason(item.move, color);

      game.undo();

      return {
        move: item.move,
        score,
        reason
      };
    });

    candidates.sort((a, b) => b.score - a.score);

    const top = candidates.slice(0, 3);

    renderSuggestions(top);

    coach(
      `Nước ưu tiên: ${top[0].move.san} — ${top[0].reason}.`
    );

    aiLoadingEl.classList.add("hidden");
    aiThinking = false;
  }, 700);
}

function buildReason(move, color) {
  const tags = [];

  if (move.captured) {
    tags.push(`Ăn ${pieceName(move.captured)}`);
  }

  if (game.in_check()) {
    tags.push("Tạo chiếu");
  }

  if (move.promotion) {
    tags.push("Phong cấp");
  }

  if (move.flags.includes("k") || move.flags.includes("q")) {
    tags.push("Nhập thành");
  }

  if (centerSquares.includes(move.to)) {
    tags.push("Kiểm soát trung tâm");
  }

  if (developmentSquares.includes(move.to)) {
    tags.push("Phát triển quân");
  }

  if (move.piece === "q" && game.history().length < 8) {
    tags.push("Hậu ra sớm");
  }

  if (!tags.length) {
    tags.push("Cải thiện thế cờ");
  }

  return tags.slice(0, 2).join(" · ");
}

function renderSuggestions(top) {
  suggestionsEl.innerHTML = "";

  top.forEach((item, index) => {
    const element = document.createElement("div");
    element.className = "suggestion";

    element.innerHTML = `
      <div class="suggestion-main">
        <div class="suggestion-move">
          ${index + 1}. ${item.move.san}
        </div>
        <div class="suggestion-reason">
          ${item.reason}
        </div>
      </div>
      <div class="suggestion-score">
        ${formatScore(item.score)}
      </div>
    `;

    element.onclick = () => makeMove(item.move);

    suggestionsEl.appendChild(element);
  });
}

function clearSuggestions() {
  suggestionsEl.innerHTML = "";
}

function updateEvalBar() {
  const turn = game.turn();
  const score = evaluate();
  const whiteScore = turn === "w" ? score : -score;

  const percent = 50 + Math.max(-45, Math.min(45, whiteScore / 22));

  evalWhiteEl.style.width = `${percent}%`;

  evalTextEl.textContent =
    whiteScore > 0 ? `+${(whiteScore / 100).toFixed(2)}` :
    whiteScore < 0 ? (whiteScore / 100).toFixed(2) : "0.00";
}

function showMoveBadge(move, loss, color) {
  const result = classifyMove(move, loss, color);

  moveBadgeEl.className = `move-badge ${result.className}`;
  moveBadgeEl.textContent = `${result.label} · ${result.reason}`;
  moveBadgeEl.classList.remove("hidden");

  setTimeout(() => {
    moveBadgeEl.classList.add("hidden");
  }, 4200);
}

function classifyMove(move, loss, color) {
  const isSacrifice = isSacrificeMove(move, color);

  const isTactical =
    game.in_check() ||
    move.captured ||
    move.promotion ||
    move.flags.includes("k") ||
    move.flags.includes("q");

  if (isSacrifice && loss <= 30) {
    return {
      className: "badge-brilliant",
      label: "Thiên tài‼️",
      reason: "Thí quân có mục đích"
    };
  }

  if (loss <= 10 && isTactical) {
    return {
      className: "badge-great",
      label: "Tuyệt vời👍",
      reason: tacticalReason(move)
    };
  }

  if (loss <= 10) {
    return {
      className: "badge-best",
      label: "Tốt nhất⭐",
      reason: "Lựa chọn tối ưu"
    };
  }

  if (loss <= 30) {
    return {
      className: "badge-good",
      label: "Tuyệt vời❗",
      reason: "Rất mạnh"
    };
  }

  if (loss <= 70) {
    return {
      className: "badge-good",
      label: "Chuẩn ✅",
      reason: "Nước ổn"
    };
  }

  if (loss <= 140) {
    return {
      className: "badge-inaccuracy",
      label: "Chưa chính xác⁉️",
      reason: "Bỏ lỡ phương án tốt hơn"
    };
  }

  if (loss <= 280) {
    return {
      className: "badge-mistake",
      label: "Sai lầm❓",
      reason: "Thế cờ xấu đi"
    };
  }

  return {
    className: "badge-blunder",
    label: "Nhảm❓❓",
    reason: lossReason(move)
  };
}

function tacticalReason(move) {
  if (game.in_check()) return "Tạo chiếu";
  if (move.promotion) return "Phong cấp";
  if (move.captured) return `Ăn ${pieceName(move.captured)}`;
  if (move.flags.includes("k") || move.flags.includes("q")) return "Nhập thành";

  return "Tạo đe dọa";
}

function lossReason(move) {
  if (move.captured) {
    return `Mất ${pieceName(move.captured)}`;
  }

  if (game.in_check()) {
    return "Mở đường Vua";
  }

  return "Mất ưu thế lớn";
}

function isSacrificeMove(move, color) {
  if (!move.captured) return false;

  const gained = pieceValues[move.captured] || 0;

  if (gained < 300) return false;

  game.move(move);

  const attacked = game.moves({
    verbose: true
  }).some(candidate => candidate.to === move.to);

  game.undo();

  return attacked;
}

function pieceName(type) {
  const names = {
    p: "Tốt",
    n: "Mã",
    b: "Tượng",
    r: "Xe",
    q: "Hậu",
    k: "Vua"
  };

  return names[type] || "quân";
}

function formatScore(score) {
  const value = score / 100;

  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return value.toFixed(2);

  return "0.00";
}

function coach(text) {
  coachEl.textContent = text;
}

function logMove(san) {
  const moveElement = document.createElement("div");
  moveElement.textContent = `${game.history().length}. ${san}`;
  movesEl.prepend(moveElement);
}

function updateStatus() {
  if (game.in_checkmate()) {
    statusEl.textContent =
      (game.turn() === "w" ? "Đen" : "Trắng") + " chiếu hết!";
  } else if (game.in_draw()) {
    statusEl.textContent = "Hòa!";
  } else {
    statusEl.textContent =
      (game.turn() === "w" ? "Trắng" : "Đen") + " đi" +
      (game.in_check() ? " · Chiếu" : "");
  }
}

function newGame() {
  game.reset();
  selected = null;
  busy = false;
  aiThinking = false;
  movesEl.innerHTML = "";
  clearSuggestions();
  aiLoadingEl.classList.add("hidden");

  playerColor = document.getElementById("playerColor").value;

  coach("Bấm “Hỏi AI” để được phân tích nước đi tiếp theo.");

  render();
}

document.getElementById("newGame").onclick = newGame;

document.getElementById("undo").onclick = () => {
  game.undo();

  if (game.turn() !== playerColor) {
    game.undo();
  }

  selected = null;
  render();
  clearSuggestions();
};

askAIButton.onclick = askAI;

newGame(); ${top[0].move.san} — ${top[0].reason}.`);
}

function buildReason(move, color) {
  const tags = [];

  if (move.captured) {
    tags.push(`Ăn ${pieceName(move.captured)}`);
  }

  if (game.in_check()) {
    tags.push("Tạo chiếu");
  }

  if (move.promotion) {
    tags.push("Phong cấp");
  }

  if (move.flags.includes("k") || move.flags.includes("q")) {
    tags.push("Nhập thành");
  }

  if (centerSquares.includes(move.to)) {
    tags.push("Kiểm soát trung tâm");
  }

  if (developmentSquares.includes(move.to)) {
    tags.push("Phát triển quân");
  }

  if (move.piece === "q" && game.history().length < 8) {
    tags.push("Hậu ra sớm");
  }

  if (!tags.length) {
    tags.push("Cải thiện thế cờ");
  }

  return tags.slice(0, 2).join(" · ");
}

function renderSuggestions(top) {
  suggestionsEl.innerHTML = "";

  top.forEach((item, index) => {
    const element = document.createElement("div");
    element.className = "suggestion";

    element.innerHTML = `
      <div class="suggestion-main">
        <div class="suggestion-move">
          ${index + 1}. ${item.move.san}
        </div>
        <div class="suggestion-reason">
          ${item.reason}
        </div>
      </div>
      <div class="suggestion-score">
        ${formatScore(item.score)}
      </div>
    `;

    element.onclick = () => makeMove(item.move);

    suggestionsEl.appendChild(element);
  });
}

function clearSuggestions() {
  suggestionsEl.innerHTML = "";
}

function updateEvalBar() {
  const turn = game.turn();
  const score = evaluate();
  const whiteScore = turn === "w" ? score : -score;

  const percent = 50 + Math.max(-45, Math.min(45, whiteScore / 22));

  evalWhiteEl.style.width = `${percent}%`;

  evalTextEl.textContent =
    whiteScore > 0 ? `+${(whiteScore / 100).toFixed(2)}` :
    whiteScore < 0 ? (whiteScore / 100).toFixed(2) : "0.00";
}

function showMoveBadge(move, loss, color) {
  const result = classifyMove(move, loss, color);

  moveBadgeEl.className = `move-badge ${result.className}`;
  moveBadgeEl.textContent = `${result.label} · ${result.reason}`;
  moveBadgeEl.classList.remove("hidden");

  setTimeout(() => {
    moveBadgeEl.classList.add("hidden");
  }, 4200);
}

function classifyMove(move, loss, color) {
  const isSacrifice = isSacrificeMove(move, color);

  const isTactical =
    game.in_check() ||
    move.captured ||
    move.promotion ||
    move.flags.includes("k") ||
    move.flags.includes("q");

  if (isSacrifice && loss <= 30) {
    return {
      className: "badge-brilliant",
      label: "Thiên tài‼️",
      reason: "Thí quân có mục đích"
    };
  }

  if (loss <= 10 && isTactical) {
    return {
      className: "badge-great",
      label: "Tuyệt vời👍",
      reason: tacticalReason(move)
    };
  }

  if (loss <= 10) {
    return {
      className: "badge-best",
      label: "Tốt nhất⭐",
      reason: "Lựa chọn tối ưu"
    };
  }

  if (loss <= 30) {
    return {
      className: "badge-good",
      label: "Tuyệt vời❗",
      reason: "Rất mạnh"
    };
  }

  if (loss <= 70) {
    return {
      className: "badge-good",
      label: "Chuẩn ✅",
      reason: "Nước ổn"
    };
  }

  if (loss <= 140) {
    return {
      className: "badge-inaccuracy",
      label: "Chưa chính xác⁉️",
      reason: "Bỏ lỡ phương án tốt hơn"
    };
  }

  if (loss <= 280) {
    return {
      className: "badge-mistake",
      label: "Sai lầm❓",
      reason: "Thế cờ xấu đi"
    };
  }

  return {
    className: "badge-blunder",
    label: "Nhảm❓❓",
    reason: lossReason(move)
  };
}

function tacticalReason(move) {
  if (game.in_check()) return "Tạo chiếu";
  if (move.promotion) return "Phong cấp";
  if (move.captured) return `Ăn ${pieceName(move.captured)}`;
  if (move.flags.includes("k") || move.flags.includes("q")) return "Nhập thành";

  return "Tạo đe dọa";
}

function lossReason(move) {
  if (move.captured) {
    return `Mất ${pieceName(move.captured)}`;
  }

  if (game.in_check()) {
    return "Mở đường Vua";
  }

  return "Mất ưu thế lớn";
}

function isSacrificeMove(move, color) {
  if (!move.captured) return false;

  const gained = pieceValues[move.captured] || 0;

  if (gained < 300) return false;

  game.move(move);

  const attacked = game.moves({
    verbose: true
  }).some(candidate => candidate.to === move.to);

  game.undo();

  return attacked;
}

function pieceName(type) {
  const names = {
    p: "Tốt",
    n: "Mã",
    b: "Tượng",
    r: "Xe",
    q: "Hậu",
    k: "Vua"
  };

  return names[type] || "quân";
}

function formatScore(score) {
  const value = score / 100;

  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return value.toFixed(2);

  return "0.00";
}

function coach(text) {
  coachEl.textContent = text;
}

function logMove(san) {
  const moveElement = document.createElement("div");
  moveElement.textContent = `${game.history().length}. ${san}`;
  movesEl.prepend(moveElement);
}

function updateStatus() {
  if (game.in_checkmate()) {
    statusEl.textContent =
      (game.turn() === "w" ? "Đen" : "Trắng") + " chiếu hết!";
  } else if (game.in_draw()) {
    statusEl.textContent = "Hòa!";
  } else {
    statusEl.textContent =
      (game.turn() === "w" ? "Trắng" : "Đen") + " đi" +
      (game.in_check() ? " · Chiếu" : "");
  }
}

function newGame() {
  game.reset();
  selected = null;
  busy = false;
  movesEl.innerHTML = "";
  clearSuggestions();

  playerColor = document.getElementById("playerColor").value;

  coach("Bắt đầu bằng e4 hoặc d4 để tranh trung tâm.");

  render();
  updateLiveCoach();

  if (playerColor === "b") {
    busy = true;
    coach("AI đang suy nghĩ...");
    setTimeout(botMove, 400);
  }
}

document.getElementById("newGame").onclick = newGame;

document.getElementById("undo").onclick = () => {
  game.undo();

  if (game.turn() !== playerColor) {
    game.undo();
  }

  selected = null;
  render();
  updateLiveCoach();
};

newGame();) {
    tags.push("Nhập thành");
  }

  if (centerSquares.includes(move.to)) {
    tags.push("Kiểm soát trung tâm");
  }

  if (developmentSquares.includes(move.to)) {
    tags.push("Phát triển quân");
  }

  if (move.piece === "q" && game.history().length < 8) {
    tags.push("Hậu ra sớm");
  }

  if (!tags.length) {
    tags.push("Cải thiện thế cờ");
  }

  return tags.slice(0, 2).join(" · ");
}

function renderSuggestions(top) {
  suggestionsEl.innerHTML = "";

  top.forEach((item, index) => {
    const element = document.createElement("div");
    element.className = "suggestion";

    element.innerHTML = `
      <div class="suggestion-main">
        <div class="suggestion-move">
          ${index + 1}. ${item.move.san}
        </div>
        <div class="suggestion-reason">
          ${item.reason}
        </div>
      </div>
      <div class="suggestion-score">
        ${formatScore(item.score)}
      </div>
    `;

    element.onclick = () => makeMove(item.move);

    suggestionsEl.appendChild(element);
  });
}

function clearSuggestions() {
  suggestionsEl.innerHTML = "";
}

function updateEvalBar() {
  const turn = game.turn();
  const score = evaluate();
  const whiteScore = turn === "w" ? score : -score;

  const percent = 50 + Math.max(-45, Math.min(45, whiteScore / 22));

  evalWhiteEl.style.width = `${percent}%`;

  evalTextEl.textContent =
    whiteScore > 0 ? `+${(whiteScore / 100).toFixed(2)}` :
    whiteScore < 0 ? (whiteScore / 100).toFixed(2) : "0.00";
}

function showMoveBadge(move, loss, color) {
  const result = classifyMove(move, loss, color);

  moveBadgeEl.className = `move-badge ${result.className}`;
  moveBadgeEl.textContent = `${result.label} · ${result.reason}`;
  moveBadgeEl.classList.remove("hidden");

  setTimeout(() => {
    moveBadgeEl.classList.add("hidden");
  }, 4200);
}

function classifyMove(move, loss, color) {
  const isSacrifice = isSacrificeMove(move, color);

  const isTactical =
    game.in_check() ||
    move.captured ||
    move.promotion ||
    move.flags.includes("k") ||
    move.flags.includes("q");

  if (isSacrifice && loss <= 30) {
    return {
      className: "badge-brilliant",
      label: "Thiên tài‼️",
      reason: "Thí quân có mục đích"
    };
  }

  if (loss <= 10 && isTactical) {
    return {
      className: "badge-great",
      label: "Tuyệt vời👍",
      reason: tacticalReason(move)
    };
  }

  if (loss <= 10) {
    return {
      className: "badge-best",
      label: "Tốt nhất⭐",
      reason: "Lựa chọn tối ưu"
    };
  }

  if (loss <= 30) {
    return {
      className: "badge-good",
      label: "Tuyệt vời❗",
      reason: "Rất mạnh"
    };
  }

  if (loss <= 70) {
    return {
      className: "badge-good",
      label: "Chuẩn ✅",
      reason: "Nước ổn"
    };
  }

  if (loss <= 140) {
    return {
      className: "badge-inaccuracy",
      label: "Chưa chính xác⁉️",
      reason: "Bỏ lỡ phương án tốt hơn"
    };
  }

  if (loss <= 280) {
    return {
      className: "badge-mistake",
      label: "Sai lầm❓",
      reason: "Thế cờ xấu đi"
    };
  }

  return {
    className: "badge-blunder",
    label: "Nhảm❓❓",
    reason: lossReason(move)
  };
}

function tacticalReason(move) {
  if (game.in_check()) return "Tạo chiếu";
  if (move.promotion) return "Phong cấp";
  if (move.captured) return `Ăn ${pieceName(move.captured)}`;
  if (move.flags.includes("k") || move.flags.includes("q")) return "Nhập thành";

  return "Tạo đe dọa";
}

function lossReason(move) {
  if (move.captured) {
    return `Mất ${pieceName(move.captured)}`;
  }

  if (game.in_check()) {
    return "Mở đường Vua";
  }

  return "Mất ưu thế lớn";
}

function isSacrificeMove(move, color) {
  if (!move.captured) return false;

  const gained = pieceValues[move.captured] || 0;

  if (gained < 300) return false;

  game.move(move);

  const attacked = game.moves({
    verbose: true
  }).some(candidate => candidate.to === move.to);

  game.undo();

  return attacked;
}

function pieceName(type) {
  const names = {
    p: "Tốt",
    n: "Mã",
    b: "Tượng",
    r: "Xe",
    q: "Hậu",
    k: "Vua"
  };

  return names[type] || "quân";
}

function formatScore(score) {
  const value = score / 100;

  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return value.toFixed(2);

  return "0.00";
}

function coach(text) {
  coachEl.textContent = text;
}

function logMove(san) {
  const moveElement = document.createElement("div");
  moveElement.textContent = `${game.history().length}. ${san}`;
  movesEl.prepend(moveElement);
}

function updateStatus() {
  if (game.in_checkmate()) {
    statusEl.textContent =
      (game.turn() === "w" ? "Đen" : "Trắng") + " chiếu hết!";
  } else if (game.in_draw()) {
    statusEl.textContent = "Hòa!";
  } else {
    statusEl.textContent =
      (game.turn() === "w" ? "Trắng" : "Đen") + " đi" +
      (game.in_check() ? " · Chiếu" : "");
  }
}

function newGame() {
  game.reset();
  selected = null;
  busy = false;
  movesEl.innerHTML = "";
  clearSuggestions();

  playerColor = document.getElementById("playerColor").value;

  coach("Bắt đầu bằng e4 hoặc d4 để tranh trung tâm.");

  render();
  updateLiveCoach();

  if (playerColor === "b") {
    busy = true;
    setTimeout(botMove, 400);
  }
}

document.getElementById("newGame").onclick = newGame;

document.getElementById("undo").onclick = () => {
  game.undo();

  if (game.turn() !== playerColor) {
    game.undo();
  }

  selected = null;
  render();
  updateLiveCoach();
};

newGame();me();
