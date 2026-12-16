// watch.js: watch Blue (the MPC) play three opponents.

const NAMES = ['Blue', 'Orange', 'Purple', 'Gray'];
let game = null;
let settings = null;
let playing = false;
let lastStepAt = 0;
let stepIsDue = false;
let stepAskedAt = 0;

// Blue's cost weights, editable in the Weights panel (victory points stay at 1)
const WEIGHT_ROWS = [
  ['production', 'Production', 0, 10, 'Expected cards per round from Blue\'s buildings, each card valued by how much Blue needs it.'],
  ['room', 'Room', 0, 4, 'Free building spots Blue can reach soon, plus the income of the best one.'],
  ['hand', 'Useful hand', 0, 2, 'Cards in hand that a build can use (up to one settlement or city).'],
  ['ports', 'Ports', 0, 4, 'Cards per round Blue can trade cheaper than 4:1 at its own ports.'],
  ['longestRoad', 'Longest Road', 0, 4, 'Being close to taking Longest Road (worth up to 2).'],
  ['overSeven', 'Over 7', -2, 0, 'Per card over 7, the risk of discarding when a 7 is rolled. Negative is a penalty.']
];
let weights = Object.assign({}, Catan.WEIGHTS);

function setup() {
  createCanvas(windowWidth, windowHeight);
  document.getElementById('stepButton').addEventListener('click', function () {
    setPlaying(false);
    askForStep();
  });
  document.getElementById('playButton').addEventListener('click', function () {
    setPlaying(!playing);
  });
  document.getElementById('newBoardButton').addEventListener('click', function () {
    pickRandomSeed();
    startGame();
  });
  document.getElementById('saveButton').addEventListener('click', function () {
    const w = WEIGHT_ROWS.map(function (row) { return row[0] + ' ' + weights[row[0]]; }).join(', ');
    saveLog(game, NAMES, 'watch; ' + settingsText(settings) + '; weights ' + w, 'catan_watch_seed' + game.seed + '.csv');
  });
  for (const id of ['lookaheadSelect', 'costSelect', 'opponentSelect', 'seedInput', 'tradingToggle']) {
    document.getElementById(id).addEventListener('change', startGame);
  }
  makeWeightsPanel();
  startGame();
}

function askForStep() {
  stepIsDue = true;
  stepAskedAt = frameCount;
}

function setPlaying(on) {
  playing = on;
  document.getElementById('playButton').textContent = on ? 'Pause' : 'Play';
}

function startGame() {
  settings = readSettings();
  const players = [Catan.mpcPlayer({ N: settings.N, cost: settings.cost, weights: weights })];
  for (let p = 1; p < 4; p++) {
    if (settings.opponents === 'scripted') {
      players.push(Catan.scriptedPlayer());
    } else {
      players.push(Catan.mpcPlayer({ N: settings.opponents === 'greedy' ? 0 : 1 }));
    }
  }
  const firstPlayer = Catan.hashInts(settings.seed, 9) % 4;   // who starts changes with the seed
  game = Catan.newGame({ seed: settings.seed, players: players, firstPlayer: firstPlayer, trading: settings.trading });
  setPlaying(false);
  stepIsDue = false;
}

function draw() {
  background(255);
  layoutPage();
  const x = game.x;
  drawBoard(x);

  let y = view.panelTop;
  let header = 'Turn ' + x.turn + ' · ' + NAMES[x.cur] + ' to move';
  if (x.phase === 'opening') {
    header = 'Opening ' + (x.openingStep + 1) + ' of 8 · ' + NAMES[x.cur] + ' to place';
  } else if (x.phase === 'over') {
    header = x.winner >= 0 ? NAMES[x.winner] + ' wins' : 'No winner';
  }
  const recent = game.log.slice(-8).reverse().map(function (entry) { return NAMES[entry.player] + ': ' + entry.text; });
  y = panelText(header, y, { bold: true, size: 18, hover: ['Recent moves'].concat(recent.length > 0 ? recent : ['Press Step Turn or Play.']) }) + 8;
  y = drawPlayers(x, NAMES, y);

  // Blue's last move, with the reason on hover
  const bluesMoves = game.log.filter(function (entry) { return entry.player === 0 && (entry.kind === 'plan' || entry.kind === 'opening'); });
  y = panelText("Blue's last move", y, { bold: true, color: '#025373', hover: ['How Blue decides',
    'Each turn Blue lists its possible plans, plays each one forward ' + settings.N + ' round(s) over 8 random dice sequences (the same 8 for every plan, then averaged), assuming every opponent makes its own best move, and picks the plan with the lowest expected cost.',
    'Cost = the best rival\'s value minus Blue\'s own value.', 'Then it does the same again next turn.'] });
  if (bluesMoves.length === 0) {
    y = panelText('None yet.', y);
  } else {
    const move = bluesMoves[bluesMoves.length - 1];
    const top = y;
    const lines = ['Why'];
    if (move.kind === 'opening') {
      lines.push('Opening picks go for the most pips, a mix of resources and ports, checking which spots rivals will take first.');
    } else {
      lines.push(move.why);
      lines.push('Plans compared (expected cost, lower is better):');
      for (const option of move.options.slice().sort(function (a, b) { return a.J - b.J; }).slice(0, 5)) {
        lines.push(option.J.toFixed(2) + '  ' + option.text);
      }
    }
    y = panelText(move.text, y, { hover: lines });
    if (mouseX >= view.panelLeft && mouseX <= view.panelLeft + view.panelWidth && mouseY >= top && mouseY <= y) {
      ringActions(move.actions);
    }
  }
  panelText(view.narrow ? 'Tap anything for details.' : 'Hover over anything for details.', y + 12, { size: 15, color: '#5a626c' });

  // advance the game; a step waits one frame so the "thinking" box shows first
  if (stepIsDue) {
    if (x.cur === 0 && x.phase === 'main' && settings.N >= 2) {
      drawThinking('Blue is thinking...');
    }
    if (frameCount > stepAskedAt) {
      Catan.step(game);
      stepIsDue = false;
      lastStepAt = frameCount;
      if (game.x.phase === 'over') {
        setPlaying(false);
      }
    }
  } else if (playing && frameCount > lastStepAt + 30) {
    askForStep();
  }
  drawTooltip(x, NAMES);
}

// The Weights button and its panel: one number per cost term, in steps of 0.5.
function makeWeightsPanel() {
  const button = document.createElement('button');
  button.textContent = 'Weights';
  button.title = 'How much Blue\'s cost counts each part of a position (victory points count 1). Used by Points + position and Just win.';
  const left = document.querySelector('.controls-left');
  const playButton = Array.from(left.children).find(function (b) { return b.textContent === 'Play against MPC'; });
  left.insertBefore(button, playButton || null);

  const panel = document.createElement('div');
  panel.style.cssText = 'position: fixed; left: 12px; z-index: 10; display: none; background: #fff;' +
    ' border: 2px solid #000; border-radius: 8px; padding: 10px 12px; font-size: 14px;';
  const grid = document.createElement('div');
  grid.style.cssText = 'display: grid; grid-template-columns: auto 72px; gap: 6px 10px; align-items: center;';
  const inputs = {};
  for (const [key, label, min, max, help] of WEIGHT_ROWS) {
    const name = document.createElement('label');
    name.textContent = label;
    name.title = help;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = min;
    input.max = max;
    input.step = 0.5;
    input.value = weights[key];
    input.title = help;
    input.style.cssText = 'width: 100%; box-sizing: border-box;';
    input.addEventListener('change', function () {
      const v = Math.min(max, Math.max(min, Math.round(parseFloat(input.value) * 2) / 2));
      weights[key] = isNaN(v) ? Catan.WEIGHTS[key] : v;
      input.value = weights[key];
      startGame();
    });
    inputs[key] = input;
    grid.appendChild(name);
    grid.appendChild(input);
  }
  panel.appendChild(grid);
  const reset = document.createElement('button');
  reset.textContent = 'Reset';
  reset.title = 'Back to the tuned weights';
  reset.style.marginTop = '8px';
  reset.addEventListener('click', function () {
    weights = Object.assign({}, Catan.WEIGHTS);
    for (const key in inputs) {
      inputs[key].value = weights[key];
    }
    startGame();
  });
  panel.appendChild(reset);
  document.body.appendChild(panel);
  button.addEventListener('click', function () {
    // open just above the control bar, whatever its height
    panel.style.bottom = (document.querySelector('.bottom-controls').offsetHeight + 8) + 'px';
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });
}
