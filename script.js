if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
    .register("./sw.js")
    .then((reg) => console.log("SW registered:", reg.scope))
    .catch((err) => console.error("SW registration failed:", err));
  });
}

const GRID_SIZE = 6;
const MUD_COLOR = "rgb(153, 102, 51)";
const YELLOW_COLOR = "rgb(255, 255, 153)";

function isTileMud(row, col) {
  return tiles?.[row]?.[col]?.color === MUD_COLOR;
}

const actionButtons = [
  "btn-p1-walk", "btn-p1-poop-walk", "btn-p1-clean",
"btn-p2-walk", "btn-p2-poop-walk", "btn-p2-clean"
];

const directionButtons = [
  "btn-p1-left", "btn-p1-up", "btn-p1-down", "btn-p1-right",
"btn-p2-left", "btn-p2-up", "btn-p2-down", "btn-p2-right"
];

// Players state (for testing symbol rendering)
const players = {
  P1: { row: 0, col: 0 },
  P2: { row: 5, col: 5 }
};

const PLAYER_DIR_DELTAS = {
  P1: {
    up: [-1, 0],
    down: [1, 0],
    left: [0, -1],
    right: [0, 1],
  },
  P2: {
    up: [1, 0],     // visually "up" for P2 = down in grid rows
    down: [-1, 0],  // visually "down" for P2 = up in grid rows
    left: [0, 1],   // visually "left" for P2 = right in grid cols
    right: [0, -1], // visually "right" for P2 = left in grid cols
  },
};

const selectedMode = {
  P1: "walk",
  P2: "walk",
};

let currentTurn = "P1";
let gameOver = false;
let winner = null; // null, "P1", "P2", or "TIE"


function setTurn(nextPlayer) {
  currentTurn = nextPlayer;
  selectedMode[nextPlayer] = "walk";
}

function parseButtonId(id) {
  const parts = id.split("-");
  return {
    player: parts[1]?.toUpperCase(), // "P1" or "P2"
    detail: parts.slice(2).join("-"), // "down", "poop-walk", etc.
  };
}

function getPlayerToken(player) {
  if (gameOver && winner && winner !== "TIE" && winner !== player) {
    return "💩";
  }
  return player === "P1" ? "⚫" : "🔵";
}


function getMoveCost(player, mode = selectedMode[player]) {
  if (mode === "poop-walk") return 3;
  const { row, col } = players[player];
  return isTileMud(row, col) ? 4 : 1;
}

function canMove(player, dir) {
  if (gameOver || currentTurn !== player) return false;
  const delta = PLAYER_DIR_DELTAS[player]?.[dir];
  if (!delta) return false;

  const [dRow, dCol] = delta;
  const nextRow = players[player].row + dRow;
  const nextCol = players[player].col + dCol;
  if (nextRow < 0 || nextRow >= GRID_SIZE || nextCol < 0 || nextCol >= GRID_SIZE) {
    return false;
  }

  const mode = selectedMode[player];
  if (mode === "poop-walk" && !canAct(player, "poop-walk")) return false;

  return playerEnergy[player] >= getMoveCost(player, mode);
}

// Factory function to create a single tile object with all adjustable properties
function createTile() {
  return {
    color: "#ffffff",
    p1Symbol: `<span class="player-emoji player-emoji--p1" aria-label="P1">⚫</span>`,
    p2Symbol: `<span class="player-emoji player-emoji--p2" aria-label="P2">🔵</span>`,
    bothPlayersSymbol: `<span class="player-emoji-pair" aria-label="P1 and P2"><span>⚫</span><span>🔵</span></span>`,
    mudProbability: 0.0,
  };
}

// 1. Initialize the 2D array: tiles[row][col]
// tiles[0][0] = upper left,  tiles[0][5] = upper right
// tiles[5][0] = lower left,  tiles[5][5] = lower right
const tiles = [];

function initTiles() {
  // 1. Create the empty 6x6 grid of tile objects
  for (let i = 0; i < GRID_SIZE; i++) {
    tiles[i] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      tiles[i][j] = createTile();
    }
  }

  // 2. Set mudProbability for all 36 tiles (adjust any value freely from 0 to 1)
  // Row 0
  tiles[0][0].mudProbability = 0;
  tiles[0][1].mudProbability = 0.00;
  tiles[0][2].mudProbability = 0.00;
  tiles[0][3].mudProbability = 0.00;
  tiles[0][4].mudProbability = 0.00;
  tiles[0][5].mudProbability = 0.00;

  // Row 1
  tiles[1][0].mudProbability = 0.00;
  tiles[1][1].mudProbability = 0.00;
  tiles[1][2].mudProbability = 0.00;
  tiles[1][3].mudProbability = 0.00;
  tiles[1][4].mudProbability = 0.00;
  tiles[1][5].mudProbability = 0.00;

  // Row 2
  tiles[2][0].mudProbability = 0.85;
  tiles[2][1].mudProbability = 0.85;
  tiles[2][2].mudProbability = 0.85;
  tiles[2][3].mudProbability = 0.85;
  tiles[2][4].mudProbability = 0.85;
  tiles[2][5].mudProbability = 0.85;

  // Row 3
  tiles[3][0].mudProbability = 0.85;
  tiles[3][1].mudProbability = 0.85;
  tiles[3][2].mudProbability = 0.85;
  tiles[3][3].mudProbability = 0.85;
  tiles[3][4].mudProbability = 0.85;
  tiles[3][5].mudProbability = 0.85;

  // Row 4
  tiles[4][0].mudProbability = 0.00;
  tiles[4][1].mudProbability = 0.00;
  tiles[4][2].mudProbability = 0.00;
  tiles[4][3].mudProbability = 0.00;
  tiles[4][4].mudProbability = 0.00;
  tiles[4][5].mudProbability = 0.00;

  // Row 5
  tiles[5][0].mudProbability = 0.00;
  tiles[5][1].mudProbability = 0.00;
  tiles[5][2].mudProbability = 0.00;
  tiles[5][3].mudProbability = 0.00;
  tiles[5][4].mudProbability = 0.00;
  tiles[5][5].mudProbability = 0;

  // 3. Roll each tile's probability to assign mud or yellow
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      const isMud = Math.random() < tiles[i][j].mudProbability;
      tiles[i][j].color = isMud ? MUD_COLOR : YELLOW_COLOR;
    }
  }

}
function getEndgameToken(player, fallbackSymbol) {
  if (gameOver && winner && winner !== player) {
    return "💩";
  }
  return fallbackSymbol;
}

function renderTokenSpan(token, isPair = false) {
  const baseClass = isPair ? "player-emoji-pair" : "player-emoji";
  const loserClass = token === "💩" ? " player-emoji-loser" : "";
  return `<span class="${baseClass}${loserClass}">${token}</span>`;
}

// 2. Function to convert a single tile(i, j) into its HTML string
function tile(i, j) {
  const t = tiles[i][j];

  const hasP1 = players.P1.row === i && players.P1.col === j;
  const hasP2 = players.P2.row === i && players.P2.col === j;

  const p1Token = getEndgameToken("P1", t.p1Symbol);
  const p2Token = getEndgameToken("P2", t.p2Symbol);

  let content = "";
  let textColor = "#000000";

  if (hasP1 && hasP2) {
    if (gameOver && winner) {
      content =
      renderTokenSpan(p1Token, true) + renderTokenSpan(p2Token, true);
    } else {
      content = renderTokenSpan(t.bothPlayersSymbol, true);
    }
  } else if (hasP1) {
    content = renderTokenSpan(p1Token);
    textColor = "black";
  } else if (hasP2) {
    content = renderTokenSpan(p2Token);
    textColor = "blue";
  }

  const style = [
    `background-color: ${t.color}`,
    `color: ${textColor}`,
  ].join("; ");

  return `<div id="tile-${i}-${j}" class="cell" style="${style}" data-row="${i}" data-col="${j}" data-mud="${t.mudProbability}">${content}</div>`;
}



// 3. Assemble the grid HTML using the nested loop
function renderGrid() {
  let html = "";
  for (let i = 0; i <= 5; i++) {
    for (let j = 0; j <= 5; j++) {
      html += tile(i, j);
    }
  }
  document.getElementById("game").innerHTML = html;
}

const MAX_JEWELS = 13;

const playerEnergy = {
  P1: 13,
  P2: 13
};

function renderJewelBar(playerKey, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const max = typeof MAX_JEWELS === "number" ? MAX_JEWELS : 13;
  const rawEnergy = playerEnergy?.[playerKey] ?? 0;
  const current = Math.max(0, Math.min(max, rawEnergy));

  if (container.children.length !== max) {
    let html = "";
    for (let i = 0; i < max; i++) {
      html += `<span class="jewel" data-index="${i}" aria-hidden="true"></span>`;
    }
    container.innerHTML = html;
  }

  const jewels = container.children;
  for (let i = 0; i < max; i++) {
    const isFilled = i < current;
    jewels[i].classList.toggle("filled", isFilled);
    jewels[i].dataset.filled = String(isFilled);
  }
}

function renderJewels() {
  renderJewelBar("P2", "p2-jewels");
  renderJewelBar("P1", "p1-jewels");
}

function setPlayerEnergy(playerKey, amount) {
  playerEnergy[playerKey] = Math.max(0, Math.min(MAX_JEWELS, amount));
  renderJewels();
}

function adjustPlayerEnergy(playerKey, delta) {
  setPlayerEnergy(playerKey, playerEnergy[playerKey] + delta);
}

function checkGameOver(movingPlayer) {
  const otherPlayer = movingPlayer === "P1" ? "P2" : "P1";
  const { row, col } = players[movingPlayer];



  const reachedGoal =
  (movingPlayer === "P1" && row === 5 && col === 5) ||
  (movingPlayer === "P2" && row === 0 && col === 0);

  if (reachedGoal) {
    gameOver = true;
    winner = movingPlayer;
    console.log("checkGameOver", {
      movingPlayer,
      pos: [row, col],
      energy: playerEnergy[movingPlayer],
      gameOver,
      winner,
    });
    return true;
  }

  if (playerEnergy[movingPlayer] <= 0) {
    gameOver = true;
    winner = otherPlayer;
    return true;
  }

  return false;
}



function handleActionButton(actionId) {
  const { player, detail: action } = parseButtonId(actionId);
  if (!canAct(player, action)) return;

  if (action === "walk" || action === "poop-walk") {
    selectedMode[player] = action;
    syncControls();
    return;
  }

  if (action === "clean") {
    const { row, col } = players[player];
    tiles[row][col].color = YELLOW_COLOR;
    adjustPlayerEnergy(player, 0);

    const nextPlayer = player === "P1" ? "P2" : "P1";
    setTurn(nextPlayer);
    renderAll();
  }
}



actionButtons.forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("click", () => handleActionButton(id));
  }
});

function handleDirectionButton(dirId) {
  const { player, detail: dir } = parseButtonId(dirId);
  if (!canMove(player, dir)) return;

  const mode = selectedMode[player];
  const oldRow = players[player].row;
  const oldCol = players[player].col;

  const [dRow, dCol] = PLAYER_DIR_DELTAS[player][dir];
  const newRow = oldRow + dRow;
  const newCol = oldCol + dCol;

  let energyDelta = 0;

  if (mode === "poop-walk") {
    tiles[oldRow][oldCol].color = MUD_COLOR;
    energyDelta = -2;
  } else {
    const exitCost = isTileMud(oldRow, oldCol) ? 2 : 1;
    const entryToll = isTileMud(newRow, newCol) ? 1 : 0;
    energyDelta = -(exitCost + entryToll);
  }

  players[player].row = newRow;
  players[player].col = newCol;
  adjustPlayerEnergy(player, energyDelta);

  const nextPlayer = player === "P1" ? "P2" : "P1";

  if (!checkGameOver(player)) {
    setTurn(nextPlayer);
  }

  renderAll();
}



directionButtons.forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("click", () => handleDirectionButton(id));
  }
});

function canAct(player, action) {
  if (gameOver || currentTurn !== player) return false;

  const { row, col } = players[player];
  const onMud = isTileMud(row, col);
  const energy = playerEnergy[player];

  if (action === "walk") return energy >= (onMud ? 4 : 1);
  if (action === "poop-walk") return !onMud && energy >= 3;
  if (action === "clean") return onMud;

  return false;
}


function syncControls() {
  for (const player of ["P1", "P2"]) {
    const prefix = player.toLowerCase();
    const isTurn = !gameOver && currentTurn === player;

    for (const dir of ["up", "down", "left", "right"]) {
      const btn = document.getElementById(`btn-${prefix}-${dir}`);
      if (btn) {
        btn.disabled = !(isTurn && canMove(player, dir));
      }
    }

    for (const action of ["walk", "poop-walk", "clean"]) {
      const btn = document.getElementById(`btn-${prefix}-${action}`);
      if (!btn) continue;

      const enabled = isTurn && canAct(player, action);
      btn.disabled = !enabled;

      if (action === "walk" || action === "poop-walk") {
        const pressed = enabled && selectedMode[player] === action;
        btn.classList.toggle("is-pressed", pressed);
        btn.setAttribute("aria-pressed", String(pressed));
      }
    }
  }
}


function renderAll() {
  renderGrid();
  renderJewels();
  syncControls();
}
function resetGame() {
  players.P1 = { row: 0, col: 0 };
  players.P2 = { row: 5, col: 5 };
  playerEnergy.P1 = MAX_JEWELS;
  playerEnergy.P2 = MAX_JEWELS;
  currentTurn = "P1";
  gameOver = false;
  initTiles();
  renderAll();
}

// Initialize and render on load
resetGame();
console.log({
  currentTurn: typeof currentTurn !== "undefined" ? currentTurn : "MISSING",
  gameOver: typeof gameOver !== "undefined" ? gameOver : "MISSING",
  p2Disabled: actionButtons
  .filter((id) => id.includes("p2"))
  .map((id) => [id, document.getElementById(id)?.disabled]),
});
