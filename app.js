const game = new Chess();

let selected = null;
let playerColor = "w";
let busy = false;

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const coachEl = document.getElementById("coachMessage");
const movesEl = document.getElementById("moves");
const suggestionsEl = document.getElementById("suggestions");

const symbols = {
  p: "♙", n: "♘", b: "♗", r: "♖", q: "♕", k: "♔",
  P: "♙", N: "♘", B: "♗", R: "♖", Q: "♕", K: "♔"
};

const centerSquares = ["d4", "d5", "e4", "e5"];
const developmentSquares = ["c3", "c6", "f3", "f6", "c4", "c5", "f4", "f5"];

function render() {
  boardEl.innerHTML = "";

  const board = game.board();

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = String.fromCharCode(97 + col) + (8 - row);

      const cell = document.createElement("div");
      cell.className = "square " + (((row + col) % 2) ? "dark" : "light");
      cell.dataset.square = square;

      const piece = board[row][col];

      if (piece) {
        cell.innerHTML =
          `<span class="piece ${piece.color}">${symbols[piece.type.toUpperCase()]}</span>`;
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
    coach("Ván đã kết thúc. Hãy bấm “Ván mới” để luyện tiếp.");
    clearSuggestions();
    return;
  }

  updateLiveCoach();

  if (game.turn() !== playerColor) {
    busy = true;
    setTimeout(botMove, 350);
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

/* AI quan sát thế cờ hiện tại và đề xuất nước tiếp theo */
function updateLiveCoach() {
  const sideToMove = game.turn();
  const legalMoves = game.moves({ verbose: true });

  if (!legalMoves.length) {
    clearSuggestions();
    return;
  }

  const analyzed = [];

  for (const move of legalMoves) {
    game.move(move);

    const score = -search(2, -Infinity, Infinity);
    const reason = explainMove(move, sideToMove);

    game.undo();

    analyzed.push({
      move,
      score,
      reason
    });
  }

  analyzed.sort((a, b) => b.score - a.score);

  const topMoves = analyzed.slice(0, 3);

  showSuggestions(topMoves, sideToMove);

  const best = topMoves[0];

  coach(
    `AI đang quan sát: lượt của ${sideToMove === "w" ? "Trắng" : "Đen"}. ` +
    `Nước đáng chú ý nhất là ${best.move.san}. ${best.reason} ` +
    `So với lựa chọn tốt nhất, hãy tránh nước làm mất quân, mở đường Vua hoặc bỏ qua cơ hội tấn công.`
  );
}

function explainMove(move, color) {
  const reasons = [];

  if (game.in_check()) {
    reasons.push("Nước này tạo chiếu, buộc đối phương phải phản ứng ngay.");
  }

  if (move.captured) {
    reasons.push(
      `Nước này ăn ${pieceName(move.captured)}, tăng vật chất và giảm lực lượng đối phương.`
    );
  }

  if (move.promotion) {
    reasons.push("Nước này phong cấp Tốt, tạo ra quân mạnh mới.");
  }

  if (move.flags.includes("k") || move.flags.includes("q")) {
    reasons.push("Nước này nhập thành, bảo vệ Vua và kết nối Xe.");
  }

  if (centerSquares.includes(move.to)) {
    reasons.push("Nước này kiểm soát hoặc chiếm trung tâm, giúp quân hoạt động rộng hơn.");
  }

  if (developmentSquares.includes(move.to)) {
    reasons.push("Nước này phát triển quân từ hàng đầu, tăng khả năng tham gia trận đấu.");
  }

  if (move.piece === "q" && game.history().length < 8) {
    reasons.push("Cẩn thận: đưa Hậu ra sớm có thể bị Mã hoặc Tượng tấn công.");
  }

  if (reasons.length === 0) {
    reasons.push(
      "Nước này cải thiện thế cờ theo đánh giá AI: có thể chuẩn bị phát triển, bảo vệ quân hoặc tạo mối đe dọa trong các nước tiếp theo."
    );
  }

  return reasons.slice(0, 3).join(" ");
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

function showSuggestions(topMoves, color) {
  suggestionsEl.innerHTML = "";

  topMoves.forEach((item, index) => {
    const element = document.createElement("div");
    element.className = "suggestion";

    const scoreText =
      item.score > 0 ? `+${(item.score / 100).toFixed(2)}` :
      item.score < 0 ? (item.score / 100).toFixed(2) : "0.00";

    element.innerHTML = `
      <div class="suggestion-top">
        <span class="suggestion-move">
          ${index + 1}. ${item.move.san}
        </span>
        <span class="suggestion-score">${scoreText}</span>
      </div>
      <div class="suggestion-reason">
        ${item.reason}
      </div>
    `;

    element.onclick = () => {
      makeMove(item.move);
    };

    suggestionsEl.appendChild(element);
  });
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
      (game.in_check() ? " - Chiếu!" : "");
  }
}

function newGame() {
  game.reset();
  selected = null;
  busy = false;
  movesEl.innerHTML = "";
  clearSuggestions();

  playerColor = document.getElementById("playerColor").value;

  coach(
    "AI sẽ quan sát từng nước của bạn. Hãy mở bằng e4 hoặc d4, " +
    "phát triển Mã/Tượng và nhập thành sớm."
  );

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
