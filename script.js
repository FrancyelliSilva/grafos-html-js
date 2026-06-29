const COLORS = [
  { id:'red',    hex:'#e53935', name:'Vermelho' },
  { id:'orange', hex:'#fb8c00', name:'Laranja' },
  { id:'yellow', hex:'#fdd835', name:'Amarelo' },
  { id:'green',  hex:'#43a047', name:'Verde' },
  { id:'blue',   hex:'#1e88e5', name:'Azul' },
  { id:'purple', hex:'#8e24aa', name:'Roxo' },
  { id:'pink',   hex:'#e91e8c', name:'Rosa' },
  { id:'teal',   hex:'#00897b', name:'Turquesa' },
];

const LEVELS = [
  {
    name:'Nível 1 — Fácil', minColors: 3,
    nodes:[
      {id:0,x:90,y:80},{id:1,x:220,y:60},{id:2,x:300,y:150},
      {id:3,x:220,y:230},{id:4,x:90,y:210}
    ],
    edges:[[0,1],[1,2],[2,3],[3,4],[4,0],[1,3]]
  },
  {
    name:'Nível 2 — Médio', minColors: 3,
    nodes:[
      {id:0,x:70,y:100},{id:1,x:180,y:50},{id:2,x:290,y:100},
      {id:3,x:290,y:210},{id:4,x:180,y:260},{id:5,x:70,y:210},
      {id:6,x:180,y:155}
    ],
    edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6]]
  },
  {
    name:'Nível 3 — Difícil', minColors: 4,
    nodes:[
      {id:0,x:60,y:70},{id:1,x:180,y:50},{id:2,x:300,y:70},
      {id:3,x:340,y:180},{id:4,x:280,y:265},{id:5,x:160,y:275},
      {id:6,x:60,y:210},{id:7,x:180,y:155}
    ],
    edges:[
      [0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],
      [0,7],[1,7],[2,7],[3,7],[4,7],[5,7],[6,7],
      [0,2],[1,4]
    ]
  },
  {
    name:'Nível 4 — Expert', minColors: 4,
    nodes:[
      {id:0,x:90,y:60},{id:1,x:260,y:60},{id:2,x:320,y:180},
      {id:3,x:200,y:265},{id:4,x:50,y:200},{id:5,x:175,y:145},
      {id:6,x:260,y:190},{id:7,x:90,y:160},{id:8,x:175,y:60}
    ],
    edges:[
      [0,1],[1,2],[2,3],[3,4],[4,0],[0,8],[8,1],
      [0,5],[5,1],[1,6],[6,2],[2,5],[5,6],
      [4,7],[7,5],[3,6],[7,3]
    ]
  }
];

let currentLevel = 0;
let selectedColor = null;
let nodeColors = {};
let score = 0;
let hintUsed = false;

const canvas = document.getElementById('graph-canvas');
const ctx = canvas.getContext('2d');
const palette = document.getElementById('palette');
const conflictList = document.getElementById('conflict-list');
const successBanner = document.getElementById('success-banner');
const successText = document.getElementById('success-text');
const levelBadge = document.getElementById('level-badge');
const colorsUsedEl = document.getElementById('colors-used');
const scoreEl = document.getElementById('score');
const nextBtn = document.getElementById('next-btn');
const objectiveText = document.getElementById('objective-text');

function buildPalette() {
  palette.innerHTML = '';
  COLORS.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'color-btn' + (selectedColor === c.id ? ' selected' : '');
    btn.style.background = c.hex;
    btn.title = c.name;
    btn.onclick = () => {
      selectedColor = c.id;
      buildPalette();
    };
    palette.appendChild(btn);
  });
}

document.getElementById('eraser-btn').onclick = () => {
  selectedColor = null;
  buildPalette();
};

function getLevel() { return LEVELS[currentLevel]; }

function getConflicts() {
  const lv = getLevel();
  const conflicts = [];
  lv.edges.forEach(([a,b]) => {
    if (nodeColors[a] && nodeColors[b] && nodeColors[a] === nodeColors[b]) {
      conflicts.push([a,b]);
    }
  });
  return conflicts;
}

function countColors() {
  const used = new Set(Object.values(nodeColors).filter(Boolean));
  return used.size;
}

function isComplete() {
  const lv = getLevel();
  return lv.nodes.every(n => nodeColors[n.id]) && getConflicts().length === 0;
}

function updateUI() {
  const conflicts = getConflicts();
  const used = countColors();
  colorsUsedEl.textContent = used;
  scoreEl.textContent = score;

  if (conflicts.length === 0) {
    conflictList.innerHTML = '<li style="font-size:13px;color:var(--text-muted);">Nenhum conflito</li>';
  } else {
    conflictList.innerHTML = conflicts.map(([a,b]) =>
      `<li class="conflict-item"><i class="ti ti-alert-triangle" style="font-size:13px" aria-hidden="true"></i> Nó ${a} ↔ Nó ${b}</li>`
    ).join('');
  }

  if (isComplete()) {
    const lv = getLevel();
    const bonus = hintUsed ? 0 : 50;
    const colorBonus = Math.max(0, (lv.minColors - used + 1) * 20);
    const gained = 100 + bonus + colorBonus;
    score += gained;
    scoreEl.textContent = score;
    successText.textContent = `🎉 Perfeito! ${used} cores usadas. +${gained} pontos!`;
    successBanner.classList.add('show');
    nextBtn.style.display = currentLevel < LEVELS.length - 1 ? 'inline-flex' : 'none';
    canvas.style.pointerEvents = 'none';
  }
}

function drawGraph() {
  const lv = getLevel();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const conflicts = getConflicts();
  const conflictSet = new Set(conflicts.map(([a,b]) => `${Math.min(a,b)}-${Math.max(a,b)}`));

  lv.edges.forEach(([a,b]) => {
    const na = lv.nodes[a], nb = lv.nodes[b];
    const key = `${Math.min(a,b)}-${Math.max(a,b)}`;
    const isConflict = conflictSet.has(key);
    ctx.beginPath();
    ctx.moveTo(na.x, na.y);
    ctx.lineTo(nb.x, nb.y);
    ctx.strokeStyle = isConflict ? '#e53935' : 'rgba(150,150,150,0.5)';
    ctx.lineWidth = isConflict ? 2.5 : 1.5;
    if (isConflict) {
      ctx.setLineDash([5,4]);
    } else {
      ctx.setLineDash([]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  });

  lv.nodes.forEach(n => {
    const col = nodeColors[n.id];
    const colorHex = col ? COLORS.find(c => c.id === col)?.hex : null;
    const r = 24;

    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    if (colorHex) {
      ctx.fillStyle = colorHex;
    } else {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--surface-2') || '#fff';
    }
    ctx.fill();
    ctx.strokeStyle = colorHex ? colorHex : (getComputedStyle(document.documentElement).getPropertyValue('--border-strong') || '#bbb');
    ctx.lineWidth = colorHex ? 3 : 1.5;
    ctx.stroke();

    ctx.fillStyle = colorHex ? '#fff' : (getComputedStyle(document.documentElement).getPropertyValue('--text-primary') || '#222');
    ctx.font = '500 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.id, n.x, n.y);
  });
}

function loadLevel(idx) {
  currentLevel = idx;
  nodeColors = {};
  hintUsed = false;
  successBanner.classList.remove('show');
  nextBtn.style.display = 'none';
  canvas.style.pointerEvents = '';
  const lv = getLevel();
  levelBadge.textContent = lv.name;
  objectiveText.textContent = `Pinte todos os ${lv.nodes.length} nós sem conflitos! Mínimo: ${lv.minColors} cores.`;
  buildPalette();
  drawGraph();
  updateUI();
}

canvas.onclick = (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width;
  const sy = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * sx;
  const my = (e.clientY - rect.top) * sy;
  const lv = getLevel();

  for (const n of lv.nodes) {
    const dx = mx - n.x, dy = my - n.y;
    if (Math.sqrt(dx*dx + dy*dy) < 26) {
      if (selectedColor === null) {
        delete nodeColors[n.id];
      } else {
        nodeColors[n.id] = selectedColor;
      }
      drawGraph();
      updateUI();
      return;
    }
  }
};

document.getElementById('hint-btn').onclick = () => {
  hintUsed = true;
  const lv = getLevel();
  const conflicts = getConflicts();
  let targetNode = null;

  if (conflicts.length > 0) {
    targetNode = conflicts[0][0];
  } else {
    const uncolored = lv.nodes.find(n => !nodeColors[n.id]);
    if (uncolored) targetNode = uncolored.id;
  }

  if (targetNode === null) { alert('Tudo certo! Sem dicas necessárias.'); return; }

  const adj = lv.edges
    .filter(([a,b]) => a === targetNode || b === targetNode)
    .map(([a,b]) => a === targetNode ? b : a);
  const usedByAdj = new Set(adj.map(n => nodeColors[n]).filter(Boolean));
  const avail = COLORS.find(c => !usedByAdj.has(c.id));
  if (avail) {
    nodeColors[targetNode] = avail.id;
    drawGraph();
    updateUI();
  }
};

document.getElementById('reset-btn').onclick = () => loadLevel(currentLevel);

nextBtn.onclick = () => {
  if (currentLevel < LEVELS.length - 1) loadLevel(currentLevel + 1);
  else sendPrompt('Parabéns! Completei todos os níveis do Rainbow Graph Coloring! Qual é o número cromático de um grafo completo K5?');
};

loadLevel(0);
buildPalette();
