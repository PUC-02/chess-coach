const game = new Chess();

let selected = null;
let playerColor = "w";
let busy = false;

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const coachEl = document.getElementById("coachMessage");
const movesEl = document.getElementById("moves");
const suggestionsEl = document.getElementById("suggestions");

const glyphs = {
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
};

const centerSquares = ["d4", "d5", "e4", "e5"];
const developmentSquares = [
  "c3", "f3", "c6", "f6",
  "c4", "f4", "c5", "f5"
];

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
      .find(m => m.to === square);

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
  game.move(move);
  selected = null;

  render();
  logMove(move.san);

  if (game.game_over()) {
    coach(game.in_checkmate()
      ? "Chiếu hết. Xem lại nước cuối cùng để tìm điểm sai."
      : "Ván kết thúc.");
    clearSuggestions();
    return;
  }

  updateLiveCoach();

  if (game.turn() !== playerColor) {
    busy = true;
    setTimeout(botMove, 300);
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

  if (level === 1 && Math.random() < 0.30) {
    choice = moves[Math.floor(Math.random() * moves.length)];
  } else {
    const depth =
      level === 1 ? 1 :
      level === 2 ? 2 :
      level === 3 ? 2 :
      level === 4 ? 3 : 3;

    const noise =
      level >= 4 ? 0.08 :
      level === 3 ? 0.18 : 0.30;

    choice = bestMove(moves, depth, noise);
  }

  makeMove(choice);
  busy = false;
}

function bestMove(moves, depth, noise) {
  let best = null;
  let bestScore = -Infinity;

  for (const move of moves) {
    game.move(move);

    const score = -search(depth - 1, -Infinity, Infinity);

    game.undo();

    const noisyScore = noise
      ? score + (Math.random() - 0.5) * noise * 10
      : score;

    if (noisyScore > bestScore) {
      bestScore = noisyScore;
      best = move;
    }
  }

  return best || moves[0];
}

function search(depth, alpha, beta) {
  if (depth <= 0 || game.game_over()) {
    return evaluate();
  }

  const moves = game.moves({ verbose: true });

  if (game.turn() === "w") {
    let value = -Infinity;

    for (const move of moves) {
      game.move(move);
      value = Math.max(value, search(depth - 1, alpha, beta));
      game.undo();

      alpha = Math.max(alpha, value);

      if (alpha >= beta) break;
    }

    return value;
  }

  let value = Infinity;

  for (const move of moves) {
    game.move(move);
    value = Math.min(value, search(depth - 1, alpha, beta));
    game.undo();

    beta = Math.min(beta, value);

    if (alpha >= beta) break;
  }

  return value;
}

function evaluate() {
  if (game.in_checkmate()) {
    return game.turn() === "w" ? -9999 : 9999;
  }

  if (game.in_draw() || game.in_stalemate()) {
    return 0;
  }

  const values = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 0
  };

  let score = 0;

  for (const row of game.board()) {
    for (const piece of row) {
      if (piece) {
        score += (piece.color === "w" ? 1 : -1) * values[piece.type];
      }
    }
  }

  const fen = game.fen();

  score += count(fen, "N") * 8;
  score += count(fen, "B") * 8;

  return game.turn() === "w" ? score : -score;
}

function count(text, character) {
  return (text.match(new RegExp(character, "g")) || []).length;
}

/* AI phân tích trực tiếp thế cờ hiện tại */
function updateLiveCoach() {
  const color = game.turn();
  const legalMoves = game.moves({ verbose: true });

  if (!legalMoves.length) {
    clearSuggestions();
    return;
  }

  const candidates = legalMoves.map(move => {
    game.move(move);

    const score = -search(2, -Infinity, Infinity);
    const reason = buildReason(move, color);

    game.undo();

    return { move, score, reason };
  });

  candidates.sort((a, b) => b.score - a.score);

  const top = candidates.slice(0, 3);

  renderSuggestions(top);
  coach(`Nước ưu tiên: ${top[0].move.san} — ${top[0].reason}.`);
}

/* Lý giải ngắn, tạo trực tiếp từ đặc điểm nước đi */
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

function renderSuggestions(top) {
  suggestionsEl.innerHTML = "";

  top.forEach((item, index) => {
    const element = document.createElement("div");
    element.className = "suggestion";

    const score = formatScore(item.score);

    element.innerHTML = `
      <div class="suggestion-main">
        <div class="suggestion-move">
          ${index + 1}. ${item.move.san}
        </div>
        <div class="suggestion-reason">
          ${item.reason}
        </div>
      </div>
      <div class="suggestion-score">${score}</div>
    `;

    element.onclick = () => makeMove(item.move);

    suggestionsEl.appendChild(element);
  });
}

function formatScore(score) {
  const value = score / 100;

  if (value > 0) return `+${value.toFixed(2)}`;
  if (value < 0) return value.toFixed(2);

  return "0.00";
}

function clearSuggestions() {
  suggestionsEl.innerHTML = "";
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

newGame();
