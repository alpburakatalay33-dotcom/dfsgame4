// Maze Generation - Recursive Backtracking
function generateMaze(size, seed) {
  const maze = Array(size).fill().map(() => Array(size).fill(1));
  
  function carve(x, y, random) {
    maze[y][x] = 0;
    const dirs = [[0, -2], [2, 0], [0, 2], [-2, 0]].sort(() => random() - 0.5);
    
    for(let [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if(nx > 0 && nx < size && ny > 0 && ny < size && maze[ny][nx] === 1) {
        maze[y + dy/2][x + dx/2] = 0;
        carve(nx, ny, random);
      }
    }
  }
  
  const seededRandom = ((seed) => {
    return () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
  })(seed);
  
  carve(1, 1, seededRandom);
  maze[0][1] = "S";
  maze[size-1][size-2] = "E";
  return maze;
}

function getDifficulty(level) {
  if(level <= 50)   return { name: "Kolay",     size: 9 };
  if(level <= 150)  return { name: "Kolay",     size: 11 };
  if(level <= 300)  return { name: "Orta",      size: 13 };
  if(level <= 500)  return { name: "Orta",      size: 15 };
  if(level <= 700)  return { name: "Zor",       size: 17 };
  if(level <= 850)  return { name: "Zor",       size: 19 };
  if(level <= 950)  return { name: "Çok Zor",   size: 21 };
  return { name: "Efsane", size: 23 }; // 23x23 for last levels
}

function getOptimalSteps(level) {
  const diff = getDifficulty(level);
  return Math.floor((diff.size * diff.size) / 2.8);
}

let currentLevel = 1;
let player = { x: 1, y: 0 };
let userPath = [];
let startTime = null, gameFinished = false;
let timerInterval = null;
let completedLevels = new Set();
let mazeCache = {};

function getMap() {
  if(!mazeCache[currentLevel]) {
    const diff = getDifficulty(currentLevel);
    mazeCache[currentLevel] = generateMaze(diff.size, currentLevel * 12345);
  }
  return mazeCache[currentLevel];
}

function getSize() {
  return getDifficulty(currentLevel).size;
}

function initLevelButtons() {
  const sel = document.getElementById('levelSelector');
  sel.innerHTML = '';
  for(let i = 1; i <= 1000; i++) {
    const btn = document.createElement('button');
    btn.className = 'level-btn' + (i === 1 ? ' active' : '');
    btn.id = `lbtn-${i}`;
    btn.textContent = i;
    btn.innerHTML += `<span class="badge">✓</span>`;
    btn.onclick = () => switchLevel(i);
    sel.appendChild(btn);
  }
}

function switchLevel(n) {
  currentLevel = n;
  document.querySelectorAll('.level-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.id.split('-')[1]) === n);
  });
  const diff = getDifficulty(n);
  document.getElementById('lvlNum').textContent = n;
  document.getElementById('lvlSize').textContent = `${diff.size}×${diff.size}`;
  document.getElementById('lvlDiff').textContent = diff.name;
  resetGame();
}

function drawMaze() {
  const mazeEl = document.getElementById("maze");
  const map = getMap();
  const sz = getSize();
  mazeEl.style.gridTemplateColumns = `repeat(${sz}, 20px)`;
  mazeEl.style.gridTemplateRows = `repeat(${sz}, 20px)`;
  mazeEl.innerHTML = "";
  for(let y=0; y<sz; y++) {
    for(let x=0; x<sz; x++) {
      let div = document.createElement("div");
      let cell = map[y][x];
      if(cell === 1) {
        div.className = "cell wall";
      } else if(cell === "E") {
        div.className = "cell end-cell";
        div.innerText = "🏁";
      } else {
        div.className = "cell path";
      }
      div.id = `c-${x}-${y}`;
      if(x === player.x && y === player.y) div.classList.add("player");
      mazeEl.appendChild(div);
    }
  }
}

window.addEventListener("keydown", e => {
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
  if(gameFinished || !e.key.startsWith("Arrow")) return;

  if(!startTime) {
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 50);
  }

  const map = getMap();
  const sz = getSize();
  let { x, y } = player;
  if(e.key === "ArrowUp") y--;
  else if(e.key === "ArrowDown") y++;
  else if(e.key === "ArrowLeft") x--;
  else if(e.key === "ArrowRight") x++;

  if(y>=0 && y<sz && x>=0 && x<sz && map[y][x] !== 1) {
    player = { x, y };
    userPath.push({ x, y });
    drawMaze();
    if(map[y][x] === "E") finishGame();
  }
});

function updateTimer() {
  if(!startTime) return;
  const t = ((Date.now() - startTime) / 1000).toFixed(2);
  document.getElementById("liveTimer").textContent = t + "s";
}

function finishGame() {
  gameFinished = true;
  clearInterval(timerInterval);
  const time = (Date.now() - startTime) / 1000;
  const steps = userPath.length;
  const optimal = getOptimalSteps(currentLevel);
  const tps = (steps / time).toFixed(2);
  const efficiency = ((optimal / steps) * 100).toFixed(1);

  completedLevels.add(currentLevel);
  document.getElementById(`lbtn-${currentLevel}`).classList.add('completed');
  updateProgress();

  document.getElementById("statsBox").style.display = "block";
  document.getElementById("sTime").textContent = time.toFixed(2) + "s";
  document.getElementById("sSteps").textContent = steps;
  document.getElementById("sTPS").textContent = tps;
  document.getElementById("sEff").textContent = "%" + efficiency;

  showFinalPath();

  setTimeout(() => {
    const name = prompt(`🏁 Seviye ${currentLevel} Tamamlandı!\n\nSüre: ${time.toFixed(2)}s\nTPS: ${tps}\nVerimlilik: %${efficiency}\n\nİsminiz:`) || "Anonim";
    saveScore(name, time, tps, efficiency);
  }, 400);
}

function updateProgress() {
  const done = completedLevels.size;
  document.getElementById('progText').textContent = `${done} / 1000`;
  document.getElementById('progFill').style.width = ((done/1000)*100) + '%';
  document.getElementById('completedCount').textContent = done;
  
  let total = 0;
  const scores = JSON.parse(localStorage.getItem("mazeV1000") || "[]");
  scores.forEach(s => total += Math.round(parseFloat(s.eff)));
  document.getElementById('totalScore').textContent = total;
}

function saveScore(name, time, tps, eff) {
  let scores = JSON.parse(localStorage.getItem("mazeV1000") || "[]");
  scores.push({ name, time, tps, eff, level: currentLevel, id: Date.now() });
  scores.sort((a,b) => a.time - b.time);
  localStorage.setItem("mazeV1000", JSON.stringify(scores.slice(0, 5)));
  updateTable();
}

function updateTable() {
  const scores = JSON.parse(localStorage.getItem("mazeV1000") || "[]");
  document.getElementById("rankingBody").innerHTML = scores.slice(0, 5).map((s, i) => `
    <tr class="${i===0?'rank-1':''}">
      <td class="rank-num">${i+1}</td>
      <td>${s.name}<span class="lv-tag">L${s.level}</span><span class="del-x" onclick="deleteSingle(${s.id})">×</span></td>
      <td><strong>${parseFloat(s.time).toFixed(2)}s</strong></td>
      <td>${s.tps}</td>
    </tr>
  `).join("");
}

function showFinalPath() {
  userPath.forEach((p, i) => {
    setTimeout(() => {
      const el = document.getElementById(`c-${p.x}-${p.y}`);
      if(el && !el.classList.contains('end-cell')) el.classList.add("user-path");
    }, i * 5);
  });
}

function startDFS() {
  resetGame();
  const map = getMap();
  const sz = getSize();
  let visited = new Set(), history = [];
  function solve(x, y) {
    if(y<0||y>=sz||x<0||x>=sz||map[y][x]===1||visited.has(`${x},${y}`)) return false;
    visited.add(`${x},${y}`);
    history.push({x, y, type: 'in'});
    if(map[y][x] === "E") return true;
    for(let [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1]]) if(solve(x+dx, y+dy)) return true;
    history.push({x, y, type: 'out'});
    return false;
  }
  solve(1, 0);
  let i = 0;
  let itv = setInterval(() => {
    if(i >= history.length) return clearInterval(itv);
    const {x, y, type} = history[i++];
    const el = document.getElementById(`c-${x}-${y}`);
    if(type === 'in') el.classList.add("dfs-active");
    else { el.classList.remove("dfs-active"); el.classList.add("dfs-backtrack"); }
  }, 10);
}

function deleteSingle(id) {
  if(document.getElementById("adminKey").value !== "1234") return alert("Şifre yanlış!");
  let scores = JSON.parse(localStorage.getItem("mazeV1000") || "[]").filter(s => s.id !== id);
  localStorage.setItem("mazeV1000", JSON.stringify(scores));
  updateTable();
}

function massDelete() {
  if(document.getElementById("adminKey").value !== "1234") return alert("Şifre yanlış!");
  if(confirm("Tüm veriler silinecek?")) { 
    localStorage.removeItem("mazeV1000"); 
    updateTable(); 
    updateProgress(); 
  }
}

function resetGame() {
  player = {x: 1, y: 0}; 
  userPath = []; 
  startTime = null; 
  gameFinished = false;
  clearInterval(timerInterval);
  document.getElementById("liveTimer").textContent = "0.00s";
  document.getElementById("statsBox").style.display = "none";
  drawMaze();
}

// Initialize
initLevelButtons();
updateTable();
updateProgress();
drawMaze();
