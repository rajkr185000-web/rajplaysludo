/**
 * Classic Ludo – Matching reference image exactly
 * Green=TL, Yellow=TR, Red=BL, Blue=BR
 * Features: Corner pawn positions, color selection, ranking system, bonus move on finish, TEAM MODE
 */

const COLORS = { 0: '#4CAF50', 1: '#FFEB3B', 2: '#2196F3', 3: '#F44336' };
const NAMES = ['Green', 'Yellow', 'Blue', 'Red'];
const CSS_NAMES = ['green', 'yellow', 'blue', 'red'];

function hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
function lighten(h, p) { const [r, g, b] = hexToRgb(h); const f = p / 100; return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); }
function darken(h, p) { const [r, g, b] = hexToRgb(h); const f = 1 - p / 100; return rgbToHex(r * f, g * f, b * f); }

// 52 shared-path cells {r,c} clockwise
const PATH = [
    { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 },
    { r: 5, c: 6 }, { r: 4, c: 6 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 }, { r: 0, c: 6 },
    { r: 0, c: 7 }, { r: 0, c: 8 },
    { r: 1, c: 8 }, { r: 2, c: 8 }, { r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 },
    { r: 6, c: 9 }, { r: 6, c: 10 }, { r: 6, c: 11 }, { r: 6, c: 12 }, { r: 6, c: 13 }, { r: 6, c: 14 },
    { r: 7, c: 14 }, { r: 8, c: 14 },
    { r: 8, c: 13 }, { r: 8, c: 12 }, { r: 8, c: 11 }, { r: 8, c: 10 }, { r: 8, c: 9 },
    { r: 9, c: 8 }, { r: 10, c: 8 }, { r: 11, c: 8 }, { r: 12, c: 8 }, { r: 13, c: 8 }, { r: 14, c: 8 },
    { r: 14, c: 7 }, { r: 14, c: 6 },
    { r: 13, c: 6 }, { r: 12, c: 6 }, { r: 11, c: 6 }, { r: 10, c: 6 }, { r: 9, c: 6 },
    { r: 8, c: 5 }, { r: 8, c: 4 }, { r: 8, c: 3 }, { r: 8, c: 2 }, { r: 8, c: 1 }, { r: 8, c: 0 },
    { r: 7, c: 0 }, { r: 6, c: 0 }
];

const HOME_LANES = {
    0: [{ r: 7, c: 1 }, { r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }],
    1: [{ r: 1, c: 7 }, { r: 2, c: 7 }, { r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }],
    2: [{ r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }],
    3: [{ r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }],
};

const BASES = {
    0: [{ r: 1, c: 1 }, { r: 1, c: 4 }, { r: 4, c: 1 }, { r: 4, c: 4 }],
    1: [{ r: 1, c: 10 }, { r: 1, c: 13 }, { r: 4, c: 10 }, { r: 4, c: 13 }],
    2: [{ r: 10, c: 10 }, { r: 10, c: 13 }, { r: 13, c: 10 }, { r: 13, c: 13 }],
    3: [{ r: 10, c: 1 }, { r: 10, c: 4 }, { r: 13, c: 1 }, { r: 13, c: 4 }],
};

const PLAYER_CFG = {
    0: { start: 0, homeEntry: 51 },
    1: { start: 13, homeEntry: 12 },
    2: { start: 26, homeEntry: 25 },
    3: { start: 39, homeEntry: 38 },
};

const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const QUADRANT_MAP = { tl: 0, tr: 1, br: 2, bl: 3 };

/* ============ AUDIO ============ */
let sfxVolume = 100;
let bgmVolume = 50;

const SFX = {
    ctx: null,
    init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); },
    tone(f, t, d, v) {
        if (sfxVolume === 0 || !this.ctx) return;
        const vol = v * (sfxVolume / 100);
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = t; o.frequency.value = f;
        g.gain.setValueAtTime(Math.min(vol, 1), this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + d);
        o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + d);
    },
    dice() { this.tone(150, 'triangle', 0.1, 0.2); setTimeout(() => this.tone(200, 'triangle', 0.1, 0.2), 50); },
    move() { this.tone(400, 'sine', 0.08, 0.1); },
    capture() { this.tone(600, 'sawtooth', 0.1, 0.2); setTimeout(() => this.tone(300, 'sawtooth', 0.15, 0.2), 100); },
    finish() { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => this.tone(f, 'sine', 0.15, 0.25), i * 80)); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 'sine', 0.3, 0.2), i * 150)); },
};

const BGM = {
    el: null, started: false,
    init() { if (!this.el) this.el = document.getElementById('bgm'); this.setVolume(bgmVolume); },
    play() {
        if (!this.el) this.init();
        const p = this.el.play();
        if (p) p.catch(() => {
            const resume = () => { this.el.play().catch(() => { }); document.removeEventListener('click', resume); };
            document.addEventListener('click', resume, { once: true });
        });
        this.started = true;
    },
    pause() { if (this.el) this.el.pause(); },
    setVolume(v) { bgmVolume = v; if (this.el) this.el.volume = Math.min(v / 200, 1.0); },
};

/* ============ STATE ============ */
let S = null, numPlayers = 4, moving = false;
let activeColorIds = [0, 1, 2, 3];

/* ============ TEAM MODE STATE ============ */
let teamMode = false;
let teams = null; // { 0: [colorA, colorB], 1: [colorC, colorD] }
let teamAssignment = { 0: 0, 1: 1, 2: 0, 3: 1 }; // default: Green+Blue vs Yellow+Red

function areTeammates(a, b) {
    if (!teamMode || !teams) return false;
    for (const tid in teams) { if (teams[tid].includes(a) && teams[tid].includes(b)) return true; }
    return false;
}
function getTeammate(colorId) {
    if (!teamMode || !teams) return null;
    for (const tid in teams) { if (teams[tid].includes(colorId)) return teams[tid].find(c => c !== colorId); }
    return null;
}
function getTeamIndex(colorId) {
    if (!teamMode || !teams) return -1;
    for (const tid in teams) { if (teams[tid].includes(colorId)) return parseInt(tid); }
    return -1;
}
function getTeamName(teamIdx) { return teamIdx === 0 ? 'Team A' : 'Team B'; }

function countTeamPawnsAtPos(pos, teamIdx) {
    if (!S) return 0;
    let count = 0;
    S.players.forEach(pl => {
        if (getTeamIndex(pl.id) === teamIdx) {
            pl.pieces.forEach(pc => { if (pc.status === 'active' && pc.pos === pos) count++; });
        }
    });
    return count;
}

/* ============ DICE POSITION MAP ============ */
// Positions for each color's dice area (relative to board corners)
// 0=Green(TL), 1=Yellow(TR), 2=Blue(BR), 3=Red(BL)
const DICE_POSITIONS = {
    0: { corner: 'tl' }, // Green - top left
    1: { corner: 'tr' }, // Yellow - top right
    2: { corner: 'br' }, // Blue - bottom right
    3: { corner: 'bl' }, // Red - bottom left
};

function newGame(n, colorIds, isTeam, teamCfg) {
    numPlayers = n;
    activeColorIds = colorIds || [0, 1, 2, 3];
    teamMode = isTeam || false;
    teams = teamCfg || null;

    S = {
        players: activeColorIds.map(cid => ({
            id: cid, name: NAMES[cid], color: COLORS[cid],
            pieces: [0, 1, 2, 3].map(pid => ({ id: pid, playerId: cid, status: 'base', pos: pid })),
            won: false,
        })),
        turn: 0,
        dice: null, phase: 'idle', sixes: 0,
        rankings: [],
        gameOver: false,
        log: [teamMode ? 'Team game started! 🛡️⚔️' : 'Game started!'],
        delegatedTurn: false,
        delegatedFrom: null, // color ID of the finished player whose turn this is
        teamsFinished: [],
        undoUsed: {}, // tracks { playerId: count } or { teamIdx: count }
        // Track which player (by color ID) the current turn "belongs to" in the clockwise order
        // This is the player whose turn slot it is, even if they delegate
        turnOwner: null,
    };
    moving = false;
    historyStack = [];
    document.getElementById('game-area').classList.remove('hidden');
    buildBoard();
    render();
    BGM.init();
    BGM.play();
}

/* ============ HISTORY / UNDO SYSTEM ============ */
let historyStack = [];

function saveState() {
    if (!S) return;
    historyStack.push({ S: JSON.parse(JSON.stringify(S)) });
    if (historyStack.length > 30) historyStack.shift(); // Limit to 30 actions
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function undoAction() {
    if (historyStack.length === 0 || moving || S.gameOver) return;

    const past = historyStack[historyStack.length - 1];
    const actorId = past.S.players[past.S.turn].id;
    const key = teamMode ? getTeamIndex(actorId) : actorId;
    const limit = teamMode ? 3 : 1;

    if ((S.undoUsed[key] || 0) >= limit) {
        showToast(`No undos left for ${teamMode ? getTeamName(key) : NAMES[actorId]}!`);
        return;
    }

    const currentUndoUsed = JSON.parse(JSON.stringify(S.undoUsed));
    currentUndoUsed[key] = (currentUndoUsed[key] || 0) + 1;

    historyStack.pop();
    S = past.S;
    S.undoUsed = currentUndoUsed; // preserve the used count across the undo

    render();
    S.log.push(`↩️ Action undone by ${NAMES[actorId]} (${limit - S.undoUsed[key]} left)`);
    document.getElementById('log').innerHTML = S.log.map(m => `<div>${m}</div>`).join('');
}

/* ============ GAME LOGIC ============ */
function rollDice() {
    return Math.floor(Math.random() * 6) + 1;
}

// Check if a path position has a block (2 or more pawns) from an opposing player
function isBlockedFor(playerId, pos) {
    if (!S) return false;
    let blocked = false;
    S.players.forEach(pl => {
        if (pl.id === playerId) return;
        if (areTeammates(playerId, pl.id)) return;
        let count = 0;
        pl.pieces.forEach(pc => {
            if (pc.status === 'active' && pc.pos === pos) count++;
        });
        if (count >= 2) blocked = true;
    });
    return blocked;
}
function stepsToHome(pos, pid) { const he = PLAYER_CFG[pid].homeEntry; if (pos === he) return 0; if (pos <= he) return he - pos; return (52 - pos) + he; }

function currentPlayer() { return S.players[S.turn]; }

// In team delegation mode, get the pieces that CAN be moved
// If delegated, the current player controls teammate's pieces
function getControlledPlayer() {
    // Normal: control own pieces
    return currentPlayer();
}

function validMoves(dice) {
    const p = currentPlayer(); const ids = [];
    p.pieces.forEach(pc => {
        if (pc.status === 'base') {
            if (dice === 6 && !isBlockedFor(p.id, PLAYER_CFG[p.id].start)) ids.push(pc.id);
        }
        else if (pc.status === 'active') {
            const sth = stepsToHome(pc.pos, p.id);
            if (sth === 0) {
                if (dice <= 6) ids.push(pc.id);
            }
            else if (dice <= sth) {
                let clear = true;
                let cur = pc.pos;
                for (let i = 1; i <= dice; i++) {
                    cur = (cur + 1) % 52;
                    if (isBlockedFor(p.id, cur)) { clear = false; break; }
                }
                if (clear) ids.push(pc.id);
            }
            else {
                const hd = dice - sth - 1;
                if (hd <= 5) {
                    let clear = true;
                    let cur = pc.pos;
                    for (let i = 1; i <= sth; i++) {
                        cur = (cur + 1) % 52;
                        if (isBlockedFor(p.id, cur)) { clear = false; break; }
                    }
                    if (clear) ids.push(pc.id);
                }
            }
        }
        else if (pc.status === 'home-lane') {
            if (pc.pos + dice <= 5) ids.push(pc.id);
        }
    });
    return ids;
}

function getMovePath(pc, dice) {
    const pid = pc.playerId; const cfg = PLAYER_CFG[pid]; const steps = [];
    if (pc.status === 'base' && dice === 6) { steps.push({ status: 'active', pos: cfg.start }); return steps; }
    if (pc.status === 'active') {
        let cur = pc.pos;
        for (let i = 0; i < dice; i++) {
            const sth = stepsToHome(cur, pid);
            if (sth === 0) {
                const remaining = dice - i;
                for (let k = 0; k < remaining; k++) {
                    if (k < 5) steps.push({ status: 'home-lane', pos: k });
                    else if (k === 5) steps.push({ status: 'finished', pos: 0 });
                }
                return steps;
            } else { cur = (cur + 1) % 52; steps.push({ status: 'active', pos: cur }); }
        }
        return steps;
    }
    if (pc.status === 'home-lane') {
        for (let i = 1; i <= dice; i++) { const np = pc.pos + i; if (np < 5) steps.push({ status: 'home-lane', pos: np }); else if (np === 5) steps.push({ status: 'finished', pos: 0 }); }
        return steps;
    }
    return steps;
}

function nextTurn() {
    const n = S.players.length;
    let next = (S.turn + 1) % n;
    S.delegatedTurn = false;
    S.delegatedFrom = null;

    // Find the next player who can play
    for (let i = 0; i < n; i++) {
        const candidate = S.players[next];
        if (!candidate.won) {
            // This player is still active, give them the turn
            S.turn = next;
            S.dice = null; S.phase = 'idle'; S.sixes = 0;
            return;
        }

        // This player has won. In team mode, delegate to teammate
        if (teamMode) {
            const tmId = getTeammate(candidate.id);
            if (tmId !== null) {
                const tmIdx = S.players.findIndex(p => p.id === tmId);
                if (tmIdx !== -1 && !S.players[tmIdx].won) {
                    // Delegate: teammate gets this turn as a bonus
                    S.turn = tmIdx;
                    S.dice = null; S.phase = 'idle'; S.sixes = 0;
                    S.delegatedTurn = true;
                    S.delegatedFrom = candidate.id;
                    return;
                }
            }
        }

        // Skip this finished player entirely (or team also finished)
        next = (next + 1) % n;
    }

    // Fallback
    S.turn = next; S.dice = null; S.phase = 'idle'; S.sixes = 0;
}

/* ============ BUILD BOARD ============ */
function buildBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';

    const startMap = { 0: 'start-green', 13: 'start-yellow', 26: 'start-blue', 39: 'start-red' };
    const arrowMap = { 0: { txt: '▶', col: '#388E3C' }, 13: { txt: '▼', col: '#F9A825' }, 26: { txt: '◀', col: '#1565C0' }, 39: { txt: '▲', col: '#C62828' } };
    const safeColorMap = { 8: 'safe-sq', 21: 'safe-sq', 34: 'safe-sq', 47: 'safe-sq' };

    function isInnerBox(r, c) {
        if (r >= 1 && r <= 4 && c >= 1 && c <= 4) return 'green';
        if (r >= 1 && r <= 4 && c >= 10 && c <= 13) return 'yellow';
        if (r >= 10 && r <= 13 && c >= 1 && c <= 4) return 'red';
        if (r >= 10 && r <= 13 && c >= 10 && c <= 13) return 'blue';
        return null;
    }
    function getCorner(r, c) {
        const corners = [];
        if (r === 1 && c === 1) corners.push('tl-corner');
        if (r === 1 && c === 4) corners.push('tr-corner');
        if (r === 4 && c === 1) corners.push('bl-corner');
        if (r === 4 && c === 4) corners.push('br-corner');
        if (r === 1 && c === 10) corners.push('tl-corner');
        if (r === 1 && c === 13) corners.push('tr-corner');
        if (r === 4 && c === 10) corners.push('bl-corner');
        if (r === 4 && c === 13) corners.push('br-corner');
        if (r === 10 && c === 1) corners.push('tl-corner');
        if (r === 10 && c === 4) corners.push('tr-corner');
        if (r === 13 && c === 1) corners.push('bl-corner');
        if (r === 13 && c === 4) corners.push('br-corner');
        if (r === 10 && c === 10) corners.push('tl-corner');
        if (r === 10 && c === 13) corners.push('tr-corner');
        if (r === 13 && c === 10) corners.push('bl-corner');
        if (r === 13 && c === 13) corners.push('br-corner');
        return corners;
    }

    const baseCirclePosMap = {};
    for (let pid = 0; pid < 4; pid++) {
        if (!activeColorIds.includes(pid)) continue;
        BASES[pid].forEach(b => { baseCirclePosMap[`${b.r}-${b.c}`] = CSS_NAMES[pid]; });
    }

    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 15; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.r = r; cell.dataset.c = c;

            if (r < 6 && c < 6) cell.classList.add('q-green');
            else if (r < 6 && c > 8) cell.classList.add('q-yellow');
            else if (r > 8 && c > 8) cell.classList.add('q-blue');
            else if (r > 8 && c < 6) cell.classList.add('q-red');
            else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add('center');

            const ib = isInnerBox(r, c);
            if (ib) {
                cell.classList.add('base-inner');
                getCorner(r, c).forEach(cn => cell.classList.add(cn));
                const bcKey = `${r}-${c}`;
                if (baseCirclePosMap[bcKey]) {
                    const circle = document.createElement('div');
                    circle.className = `base-circle bc-${baseCirclePosMap[bcKey]}`;
                    cell.appendChild(circle);
                }
            }

            const pathIdx = PATH.findIndex(p => p.r === r && p.c === c);
            if (pathIdx !== -1) {
                cell.classList.add('path-cell');
                if (startMap[pathIdx]) {
                    cell.classList.remove('path-cell');
                    cell.classList.add(startMap[pathIdx]);
                    const arrInfo = arrowMap[pathIdx];
                    const arrow = document.createElement('span');
                    arrow.className = 'arrow'; arrow.textContent = arrInfo.txt;
                    arrow.style.color = arrInfo.col;
                    cell.appendChild(arrow);
                }
                if (SAFE.has(pathIdx)) {
                    const star = document.createElement('span'); star.className = 'star'; star.textContent = '☆'; cell.appendChild(star);
                    if (safeColorMap[pathIdx]) { cell.classList.add(safeColorMap[pathIdx]); }
                }
            }

            for (let pid = 0; pid < 4; pid++) {
                if (HOME_LANES[pid].findIndex(h => h.r === r && h.c === c) !== -1)
                    cell.classList.add(`hl-${CSS_NAMES[pid]}`);
            }

            board.appendChild(cell);
        }
    }

    // Center triangles SVG
    const cs = board.clientWidth / 15;
    const cx = 7.5 * cs, cy = 7.5 * cs, tl = 6 * cs, tr = 9 * cs;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'center-triangles');
    svg.setAttribute('width', board.clientWidth);
    svg.setAttribute('height', board.clientHeight);
    svg.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;z-index:5;';
    const tris = [
        { points: `${tl},${tl} ${tr},${tl} ${cx},${cy}`, fill: '#FFEB3B' },
        { points: `${tr},${tl} ${tr},${tr} ${cx},${cy}`, fill: '#2196F3' },
        { points: `${tl},${tr} ${tr},${tr} ${cx},${cy}`, fill: '#F44336' },
        { points: `${tl},${tl} ${tl},${tr} ${cx},${cy}`, fill: '#4CAF50' },
    ];
    tris.forEach(t => {
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', t.points); poly.setAttribute('fill', t.fill);
        poly.setAttribute('stroke', '#fff'); poly.setAttribute('stroke-width', '2');
        svg.appendChild(poly);
    });
    board.appendChild(svg);

    // Team labels on home areas
    if (teamMode) {
        renderTeamLabels(board);
    }
}

/* ============ TEAM LABELS ON HOME AREAS ============ */
function renderTeamLabels(board) {
    const cs = board.clientWidth / 15;
    // For each active color, show team name on their home area
    activeColorIds.forEach(cid => {
        const tIdx = getTeamIndex(cid);
        if (tIdx === -1) return;
        const center = HOME_AREA_CENTERS[cid];
        const label = document.createElement('div');
        label.className = `team-home-label team-home-${tIdx === 0 ? 'a' : 'b'}`;
        label.textContent = getTeamName(tIdx);
        label.style.left = (center.c * cs - cs * 1.5) + 'px';
        label.style.top = (center.r * cs + cs * 0.8) + 'px';
        label.style.width = (cs * 3) + 'px';
        board.appendChild(label);
    });
}

/* ============ RENDERING ============ */
function getCellCenter(r, c) {
    const board = document.getElementById('board');
    const cs = board.clientWidth / 15;
    return { x: c * cs + cs / 2, y: r * cs + cs / 2 };
}

function getPiecePos(pc) {
    if (pc.status === 'base') { const b = BASES[pc.playerId][pc.pos]; return getCellCenter(b.r, b.c); }
    if (pc.status === 'active') { const p = PATH[pc.pos]; return getCellCenter(p.r, p.c); }
    if (pc.status === 'home-lane') { const h = HOME_LANES[pc.playerId][pc.pos]; return getCellCenter(h.r, h.c); }
    return getCellCenter(7, 7);
}

function render() {
    if (!S) return;
    const board = document.getElementById('board');
    const p = currentPlayer();
    board.querySelectorAll('.piece').forEach(el => el.remove());
    board.querySelectorAll('.rank-overlay').forEach(el => el.remove());
    board.querySelectorAll('.stack-shield').forEach(el => el.remove());
    const valid = (S.phase === 'rolled' && S.dice) ? validMoves(S.dice) : [];

    const posMap = {};
    S.players.forEach(pl => {
        pl.pieces.forEach(pc => {
            if (pc.status === 'finished') return;
            const pos = getPiecePos(pc); const key = `${Math.round(pos.x)}-${Math.round(pos.y)}`;
            if (!posMap[key]) posMap[key] = []; posMap[key].push(pc);
        });
    });

    S.players.forEach(pl => {
        pl.pieces.forEach(pc => {
            if (pc.status === 'finished') return;
            const pos = getPiecePos(pc); const key = `${Math.round(pos.x)}-${Math.round(pos.y)}`;
            const group = posMap[key]; const idx = group.indexOf(pc);
            const offsets = [{ x: -7, y: -7 }, { x: 7, y: -7 }, { x: -7, y: 7 }, { x: 7, y: 7 }];
            const off = group.length > 1 ? offsets[idx % 4] : { x: 0, y: 0 };

            const el = document.createElement('div');
            el.className = 'piece'; el.style.color = pl.color;
            el.style.left = (pos.x - 12 + off.x) + 'px'; el.style.top = (pos.y - 16 + off.y) + 'px';
            el.style.zIndex = 10 + idx;
            el.style.setProperty('--pscale', group.length > 1 ? '0.85' : '1');

            const head = document.createElement('div'); head.className = 'pawn-head';
            head.style.background = `radial-gradient(circle at 35% 35%,${lighten(pl.color, 40)},${pl.color} 60%,${darken(pl.color, 30)})`;
            const body = document.createElement('div'); body.className = 'pawn-body';
            body.style.background = `linear-gradient(135deg,${lighten(pl.color, 20)},${pl.color} 40%,${darken(pl.color, 25)})`;
            const base = document.createElement('div'); base.className = 'pawn-base';
            base.style.background = `linear-gradient(to bottom,${darken(pl.color, 15)},${darken(pl.color, 35)})`;
            el.appendChild(head); el.appendChild(body); el.appendChild(base);

            if (!p.won && pl.id === p.id && S.phase === 'rolled' && valid.includes(pc.id)) {
                el.classList.add('can-move'); el.onclick = () => onPieceClick(pc.id);
            }
            board.appendChild(el);
        });
    });

    // Stack shields
    if (teamMode) renderStackShields(board, posMap);

    // Rank overlays
    renderRankOverlays(board);

    // Turn badge
    document.getElementById('turn-dot').style.backgroundColor = p.color;
    let turnText = `${p.name}'s Turn`;
    let badgeHtml = '';
    let delegatedHtml = '';

    if (teamMode) {
        const tIdx = getTeamIndex(p.id);
        badgeHtml = ` <span class="team-badge badge-${tIdx === 0 ? 'a' : 'b'}">${getTeamName(tIdx)}</span>`;
        if (S.delegatedTurn && S.delegatedFrom !== null) {
            turnText = `${NAMES[S.delegatedFrom]} → ${p.name}`;
            delegatedHtml = ' <span class="delegated-label">⚡ Bonus</span>';
        }
    }
    document.getElementById('turn-name').innerHTML = turnText + badgeHtml + delegatedHtml;

    // Dynamic dice positioning
    positionDice(p.id);

    const cube = document.getElementById('dice-cube');
    const scene = document.getElementById('dice-scene');
    const dMsg = document.getElementById('dice-msg');
    scene.classList.toggle('dice-disabled', S.phase !== 'idle' || S.gameOver);
    if (S.dice && S.phase !== 'rolling') {
        const rot = { 1: 'rotateY(0)', 2: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 5: 'rotateX(-90deg)', 6: 'rotateX(90deg)' };
        cube.style.transform = rot[S.dice];
    }
    dMsg.textContent = '';
    document.getElementById('log').innerHTML = S.log.map(m => `<div>${m}</div>`).join('');

    if (S.gameOver && !S.rankingsShown) {
        S.rankingsShown = true;
        showRankings();
    }
}

/* ============ DYNAMIC DICE POSITIONING ============ */
function positionDice(colorId) {
    const diceContainer = document.getElementById('dice-area-wrapper');
    const board = document.getElementById('board');
    const boardAndDice = document.querySelector('.board-and-dice');
    if (!diceContainer || !board || !boardAndDice) return;

    const cellSize = board.clientWidth / 15;
    const diceSize = cellSize * 1.5; // Slightly smaller than 2x2 board cells
    const diceGap = Math.max(8, cellSize * 0.3);
    const boardStyles = window.getComputedStyle(boardAndDice);

    diceContainer.style.setProperty('--dice-size', `${diceSize}px`);
    diceContainer.style.setProperty('--dice-pip-size', `${Math.max(6, diceSize * 0.18)}px`);
    diceContainer.style.setProperty('--dice-gap', `${diceGap}px`);
    diceContainer.style.setProperty('--dice-offset-top', boardStyles.paddingTop);
    diceContainer.style.setProperty('--dice-offset-bottom', boardStyles.paddingBottom);

    const pos = DICE_POSITIONS[colorId] || DICE_POSITIONS[0];
    diceContainer.className = 'dice-area-wrapper dice-pos-' + pos.corner;

    // Add player color glow
    diceContainer.style.borderColor = COLORS[colorId];
    diceContainer.style.boxShadow = `0 0 20px ${COLORS[colorId]}33`;
}

/* ============ STACK SHIELD INDICATORS ============ */
function renderStackShields(board, posMap) {
    const checked = new Set();
    for (const key in posMap) {
        const group = posMap[key];
        const activePawns = group.filter(pc => pc.status === 'active');
        if (activePawns.length < 2) continue;
        for (let i = 0; i < activePawns.length; i++) {
            for (let j = i + 1; j < activePawns.length; j++) {
                const a = activePawns[i], b = activePawns[j];
                if (areTeammates(a.playerId, b.playerId) || a.playerId === b.playerId) {
                    if (checked.has(key)) continue;
                    checked.add(key);
                    const pos = getPiecePos(a);
                    const shield = document.createElement('div');
                    shield.className = 'stack-shield';
                    shield.textContent = '🛡️';
                    shield.style.left = (pos.x - 6) + 'px';
                    shield.style.top = (pos.y + 12) + 'px';
                    board.appendChild(shield);
                }
            }
        }
    }
}

/* ============ RANK OVERLAYS ============ */
const HOME_AREA_CENTERS = {
    0: { r: 2.5, c: 2.5 },
    1: { r: 2.5, c: 11.5 },
    2: { r: 11.5, c: 11.5 },
    3: { r: 11.5, c: 2.5 },
};

function renderRankOverlays(board) {
    const cs = board.clientWidth / 15;
    S.rankings.forEach((player, i) => {
        if (S.gameOver) return;
        const center = HOME_AREA_CENTERS[player.id];
        const overlay = document.createElement('div');
        overlay.className = 'rank-overlay';
        const ordinals = ['1st', '2nd', '3rd', '4th'];
        const medals = ['🥇', '🥈', '🥉', '4️⃣'];
        overlay.innerHTML = `<span class="rank-medal">${medals[i]}</span><span class="rank-text">${ordinals[i]}</span>`;
        overlay.style.left = (center.c * cs - cs * 2) + 'px';
        overlay.style.top = (center.r * cs - cs * 1) + 'px';
        overlay.style.width = (cs * 4) + 'px';
        overlay.style.height = (cs * 2) + 'px';
        board.appendChild(overlay);
    });
}

/* ============ RANKINGS / WIN SCREEN ============ */
function showRankings() {
    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    const list = document.getElementById('rankings-list');
    list.innerHTML = '';

    // Update win screen title
    const winTitle = document.getElementById('win-title');

    if (teamMode) {
        // Build team results
        const teamResults = [];
        S.teamsFinished.forEach((tIdx, i) => {
            teamResults.push({ teamIdx: tIdx, members: teams[tIdx], rank: i });
        });
        for (const tid in teams) {
            const tIdx = parseInt(tid);
            if (!S.teamsFinished.includes(tIdx)) {
                teamResults.push({ teamIdx: tIdx, members: teams[tIdx], rank: teamResults.length });
            }
        }

        if (winTitle) {
            const winnerTeam = teamResults[0];
            const loserTeam = teamResults[1];
            const winnerNames = winnerTeam.members.map(c => NAMES[c]).join(' + ');
            winTitle.innerHTML = `🎉 ${getTeamName(winnerTeam.teamIdx)} Wins!`;
        }

        teamResults.forEach((tr, i) => {
            const row = document.createElement('div');
            row.className = 'rank-row team-rank-row';
            const memberNames = tr.members.map(cid => NAMES[cid]).join(' + ');
            const dotsHtml = tr.members.map(cid =>
                `<span class="rank-color-dot" style="background:${COLORS[cid]}"></span>`
            ).join('');
            const label = i === 0 ? '🏆 WINNER' : '💔 LOSER';
            row.innerHTML = `
                <span class="rank-pos">${medals[i] || (i + 1)}</span>
                <span class="rank-team-dots">${dotsHtml}</span>
                <span class="rank-name">${getTeamName(tr.teamIdx)} (${memberNames}) — ${label}</span>
            `;
            list.appendChild(row);
        });

        // Show individual rankings too
        if (S.rankings.length > 0) {
            const divider = document.createElement('div');
            divider.className = 'rank-divider';
            divider.innerHTML = '<hr style="border-color:rgba(255,255,255,0.1);margin:0.5rem 0"><span style="color:#64748b;font-size:0.75rem">Individual Finish Order</span>';
            list.appendChild(divider);
            S.rankings.forEach((player, i) => {
                const row = document.createElement('div');
                row.className = 'rank-row';
                row.innerHTML = `
                    <span class="rank-pos">${medals[i] || (i + 1)}</span>
                    <span class="rank-color-dot" style="background:${player.color}"></span>
                    <span class="rank-name">${player.name}</span>
                `;
                list.appendChild(row);
            });
        }
    } else {
        if (winTitle) winTitle.textContent = 'Final Rankings';
        S.rankings.forEach((player, i) => {
            const row = document.createElement('div');
            row.className = 'rank-row';
            row.innerHTML = `
                <span class="rank-pos">${medals[i] || (i + 1)}</span>
                <span class="rank-color-dot" style="background:${player.color}"></span>
                <span class="rank-name">${player.name}</span>
            `;
            list.appendChild(row);
        });
    }
    document.getElementById('win-screen').classList.remove('hidden');
    SFX.win(); fireConfetti();
}

/* ============ ACTIONS ============ */
function onDiceClick() {
    if (S.phase !== 'idle' || moving || S.gameOver) return;
    saveState(); // Save state before rolling
    SFX.init(); SFX.dice();
    S.phase = 'rolling';
    const cube = document.getElementById('dice-cube');
    cube.classList.add('rolling'); cube.style.transform = '';
    render();
    setTimeout(() => {
        cube.classList.remove('rolling');
        const val = rollDice(); S.dice = val; S.phase = 'rolled';
        const newSixes = val === 6 ? S.sixes + 1 : 0; S.sixes = newSixes;
        const p = currentPlayer();
        S.log.push(`${p.name} rolled ${val}${S.delegatedTurn ? ' (bonus from ' + NAMES[S.delegatedFrom] + ')' : ''}`);
        if (newSixes >= 3) { S.log.push(`${p.name} rolled three 6s – turn lost!`); render(); setTimeout(() => { nextTurn(); render(); }, 1200); return; }
        const vm = validMoves(val);
        // Skip immediately if no moves are possible
        if (vm.length === 0) { nextTurn(); render(); return; }
        if (vm.length === 1) { render(); setTimeout(() => onPieceClick(vm[0]), 400); return; }
        render();
    }, 800);
}

async function onPieceClick(pieceId) {
    if (moving) return; if (S.phase !== 'rolled' || !S.dice) return;
    const p = currentPlayer(); const vm = validMoves(S.dice);
    if (!vm.includes(pieceId)) return;
    saveState(); // Save state before piece moves
    moving = true; S.phase = 'moving';
    const pc = p.pieces[pieceId]; const path = getMovePath(pc, S.dice);
    for (const step of path) {
        SFX.move(); pc.status = step.status; pc.pos = step.pos; render(); await sleep(180);
    }

    if (pc.status === 'finished') { SFX.finish(); }

    // Capture logic
    let captured = false;
    const capturedPieces = [];
    if (pc.status === 'active' && !SAFE.has(pc.pos)) {
        if (teamMode) {
            const attackerTeam = getTeamIndex(p.id);
            const attackerTeamPawnsHere = countTeamPawnsAtPos(pc.pos, attackerTeam);
            S.players.forEach((op) => {
                if (op.id === p.id) return;
                if (areTeammates(p.id, op.id)) return;
                op.pieces.forEach(opc => {
                    if (opc.status === 'active' && opc.pos === pc.pos) {
                        const defenderTeam = getTeamIndex(op.id);
                        const defenderTeamPawnsHere = countTeamPawnsAtPos(pc.pos, defenderTeam);
                        if (defenderTeamPawnsHere >= 2) {
                            if (attackerTeamPawnsHere >= 2) {
                                capturedPieces.push({ piece: opc, player: op });
                                captured = true;
                            }
                        } else {
                            capturedPieces.push({ piece: opc, player: op });
                            captured = true;
                        }
                    }
                });
            });
        } else {
            S.players.forEach((op) => {
                if (op.id === p.id) return;
                op.pieces.forEach(opc => {
                    if (opc.status === 'active' && opc.pos === pc.pos) {
                        capturedPieces.push({ piece: opc, player: op });
                        captured = true;
                    }
                });
            });
        }
    }

    // Animate captures
    if (capturedPieces.length > 0) {
        SFX.capture();
        for (const { piece: opc, player: op } of capturedPieces) {
            S.log.push(`${p.name} captured ${op.name}'s piece!`);
            const cfg = PLAYER_CFG[opc.playerId];
            const totalSteps = (opc.pos - cfg.start + 52) % 52;
            const stepDelay = Math.max(40, Math.min(120, 600 / (totalSteps || 1)));
            for (let i = 0; i < totalSteps; i++) {
                opc.pos = (opc.pos - 1 + 52) % 52;
                render(); await sleep(stepDelay);
            }
            opc.status = 'base'; opc.pos = opc.id;
            render(); await sleep(100);
        }
    }

    const pieceJustFinished = (pc.status === 'finished');

    // Check if player has finished all pieces
    if (p.pieces.every(x => x.status === 'finished') && !p.won) {
        p.won = true;
        S.rankings.push(p);
        const rank = S.rankings.length;
        const ordinal = rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : '4th';
        S.log.push(`🏆 ${p.name} finishes in ${ordinal} place!`);
        SFX.win();

        if (teamMode) {
            const tmId = getTeammate(p.id);
            const tmPlayer = S.players.find(pl => pl.id === tmId);
            const teamIdx = getTeamIndex(p.id);

            if (tmPlayer && tmPlayer.won) {
                // Both teammates finished — TEAM WINS
                if (!S.teamsFinished.includes(teamIdx)) {
                    S.teamsFinished.push(teamIdx);
                    S.log.push(`🎉 ${getTeamName(teamIdx)} (${p.name} + ${tmPlayer.name}) wins the game!`);
                }

                // Check if all teams done or just auto-finish
                // The other team auto-loses
                for (const tid in teams) {
                    const tIdx = parseInt(tid);
                    if (!S.teamsFinished.includes(tIdx)) {
                        S.teamsFinished.push(tIdx);
                    }
                }
                S.gameOver = true;
                render(); moving = false;
                return;
            } else {
                // Teammate still playing — this player's turns will delegate to teammate
                S.log.push(`${p.name} is done! 🎯 Future dice turns go to teammate ${tmPlayer ? tmPlayer.name : ''}!`);
                nextTurn();
                render(); moving = false;
                return;
            }
        } else {
            // Individual mode
            const remaining = S.players.filter(pl => !pl.won);
            if (remaining.length <= 1) {
                if (remaining.length === 1) {
                    S.rankings.push(remaining[0]);
                    remaining[0].won = true;
                    S.log.push(`${remaining[0].name} finishes in last place.`);
                }
                S.gameOver = true;
                render(); moving = false;
                return;
            }
            nextTurn();
            render(); moving = false;
            return;
        }
    }

    const dice = S.dice;

    // Bonus turns
    if (pieceJustFinished) {
        S.log.push(`${p.name} gets a bonus turn for reaching home!`);
        S.dice = null; S.phase = 'idle';
    }
    else if (dice === 6 && !captured) {
        S.log.push(`${p.name} gets another turn!`);
        S.dice = null; S.phase = 'idle';
    }
    else if (captured) {
        S.log.push(`${p.name} gets a bonus turn!`);
        S.dice = null; S.phase = 'idle';
    }
    else { nextTurn(); }
    render(); moving = false;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function fireConfetti() { if (typeof confetti === 'undefined') return; const end = Date.now() + 4000; const iv = setInterval(() => { if (Date.now() > end) return clearInterval(iv); confetti({ particleCount: 40, spread: 360, origin: { x: Math.random(), y: Math.random() - 0.2 }, zIndex: 200 }); }, 200); }

/* ============ COLOR PICKER LOGIC ============ */
function setupColorPicker() {
    const selPlayers = document.getElementById('sel-players');
    const colorBtns = document.querySelectorAll('.color-btn');
    const hint = document.getElementById('color-hint');

    function getSelectedColors() {
        return Array.from(colorBtns).filter(b => b.classList.contains('selected')).map(b => parseInt(b.dataset.color));
    }
    function updateHint() {
        const needed = parseInt(selPlayers.value);
        const selected = getSelectedColors().length;
        if (needed === 0 || isNaN(needed)) {
            hint.textContent = 'Choose number of players first';
            hint.style.color = '#64748b';
        } else if (selected === needed) {
            hint.textContent = '✓ Ready to start!';
            hint.style.color = '#4ade80';
        } else if (selected < needed) {
            hint.textContent = `Select ${needed - selected} more color${(needed - selected) > 1 ? 's' : ''}`;
            hint.style.color = '#64748b';
        } else {
            hint.textContent = `Deselect ${selected - needed} color${(selected - needed) > 1 ? 's' : ''}`;
            hint.style.color = '#f87171';
        }
    }

    colorBtns.forEach(btn => {
        btn.addEventListener('click', () => { btn.classList.toggle('selected'); updateHint(); updateModeVisibility(); });
    });

    selPlayers.addEventListener('change', () => {
        const needed = parseInt(selPlayers.value);
        const currentSelected = getSelectedColors();
        if (currentSelected.length > needed) {
            let toRemove = currentSelected.length - needed;
            for (let i = colorBtns.length - 1; i >= 0 && toRemove > 0; i--) {
                if (colorBtns[i].classList.contains('selected')) { colorBtns[i].classList.remove('selected'); toRemove--; }
            }
        } else if (currentSelected.length < needed) {
            let toAdd = needed - currentSelected.length;
            for (let i = 0; i < colorBtns.length && toAdd > 0; i++) {
                if (!colorBtns[i].classList.contains('selected')) { colorBtns[i].classList.add('selected'); toAdd--; }
            }
        }
        updateHint(); updateModeVisibility();
    });
    updateHint();
}

/* ============ TEAM MODE UI LOGIC ============ */
function updateModeVisibility() {
    const selPlayers = document.getElementById('sel-players');
    const needed = parseInt(selPlayers.value);
    const selected = Array.from(document.querySelectorAll('.color-btn.selected')).map(b => parseInt(b.dataset.color));
    const modeSection = document.getElementById('mode-section');
    const teamSection = document.getElementById('team-section');

    if (needed === 4 && selected.length === 4) {
        modeSection.classList.remove('hidden');
    } else {
        modeSection.classList.add('hidden');
        teamSection.classList.add('hidden');
    }

    const activeMode = document.querySelector('.mode-btn.active');
    if (activeMode && activeMode.dataset.mode === 'team' && needed === 4 && selected.length === 4) {
        teamSection.classList.remove('hidden');
        buildTeamSelector(selected);
    } else {
        teamSection.classList.add('hidden');
    }
}

function buildTeamSelector(selectedColors) {
    const teamAContainer = document.getElementById('team-a-colors');
    const teamBContainer = document.getElementById('team-b-colors');
    teamAContainer.innerHTML = '';
    teamBContainer.innerHTML = '';

    selectedColors.forEach(cid => {
        const chip = document.createElement('div');
        chip.className = 'team-color-chip';
        chip.dataset.color = cid;
        chip.innerHTML = `<span class="tc-dot" style="background:${COLORS[cid]}"></span>${NAMES[cid]}`;
        chip.onclick = () => {
            teamAssignment[cid] = teamAssignment[cid] === 0 ? 1 : 0;
            const teamACnt = selectedColors.filter(c => teamAssignment[c] === 0).length;
            if (teamACnt === 0 || teamACnt === 4) {
                teamAssignment[cid] = teamAssignment[cid] === 0 ? 1 : 0;
                return;
            }
            buildTeamSelector(selectedColors);
        };
        if (teamAssignment[cid] === 0) teamAContainer.appendChild(chip);
        else teamBContainer.appendChild(chip);
    });

    const teamACnt = selectedColors.filter(c => teamAssignment[c] === 0).length;
    const teamBCnt = selectedColors.filter(c => teamAssignment[c] === 1).length;
    const hint = document.getElementById('team-hint');
    if (teamACnt === 2 && teamBCnt === 2) {
        hint.textContent = '✓ Teams ready! Click colors to swap.';
        hint.style.color = '#4ade80';
    } else {
        hint.textContent = `Each team needs 2 colors (A: ${teamACnt}, B: ${teamBCnt})`;
        hint.style.color = '#f87171';
    }
}

function setupModeToggle() {
    const modeBtns = document.querySelectorAll('.mode-btn');
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            updateModeVisibility();
        });
    });
}

/* ============ EVENT BINDINGS ============ */
document.getElementById('dice-scene').onclick = onDiceClick;
document.getElementById('btn-undo').onclick = undoAction;

document.getElementById('btn-volume-toggle').onclick = function () {
    document.getElementById('volume-panel').classList.toggle('hidden');
};

document.getElementById('vol-bgm').oninput = function () {
    bgmVolume = parseInt(this.value);
    document.getElementById('vol-bgm-val').textContent = this.value;
    BGM.setVolume(bgmVolume);
};

document.getElementById('vol-sfx').oninput = function () {
    sfxVolume = parseInt(this.value);
    document.getElementById('vol-sfx-val').textContent = this.value;
};

function resetToWelcome() {
    BGM.pause();
    document.getElementById('win-screen').classList.add('hidden');
    document.getElementById('volume-panel').classList.add('hidden');
    document.getElementById('log-panel').classList.add('hidden');
    document.getElementById('game-area').classList.add('hidden');
    document.getElementById('welcome').classList.remove('hidden');
    document.getElementById('mode-section').classList.add('hidden');
    document.getElementById('team-section').classList.add('hidden');
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.mode-btn[data-mode="individual"]').classList.add('active');
}

document.getElementById('btn-reset').onclick = () => { if (confirm('Restart?')) resetToWelcome(); };

/* ============ LOG TOGGLE ============ */
document.getElementById('btn-log-toggle').onclick = function () {
    document.getElementById('log-panel').classList.toggle('hidden');
};
document.getElementById('btn-log-close').onclick = function () {
    document.getElementById('log-panel').classList.add('hidden');
};

document.getElementById('btn-start').onclick = () => {
    const needed = parseInt(document.getElementById('sel-players').value);
    if (needed === 0 || isNaN(needed)) { alert('Please select the number of players first.'); return; }
    const selected = Array.from(document.querySelectorAll('.color-btn.selected')).map(b => parseInt(b.dataset.color));
    if (selected.length !== needed) { alert(`Please select exactly ${needed} colors to play.`); return; }

    const activeMode = document.querySelector('.mode-btn.active');
    const isTeam = activeMode && activeMode.dataset.mode === 'team' && needed === 4;

    if (isTeam) {
        const teamAMembers = selected.filter(c => teamAssignment[c] === 0);
        const teamBMembers = selected.filter(c => teamAssignment[c] === 1);
        if (teamAMembers.length !== 2 || teamBMembers.length !== 2) {
            alert('Each team must have exactly 2 colors!');
            return;
        }
        document.getElementById('welcome').classList.add('hidden');
        newGame(needed, selected, true, { 0: teamAMembers, 1: teamBMembers });
    } else {
        document.getElementById('welcome').classList.add('hidden');
        newGame(needed, selected, false, null);
    }
};

document.getElementById('btn-restart').onclick = resetToWelcome;

/* ============ THEME SYSTEM ============ */
let currentTheme = localStorage.getItem('ludo-theme') || 'dark';

function applyTheme(theme) {
    currentTheme = theme;
    if (theme === 'dark') {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', theme);
    }
    localStorage.setItem('ludo-theme', theme);
}

function showThemePopup() {
    // Remove existing popup if any
    document.querySelectorAll('.theme-popup-overlay, .theme-popup').forEach(e => e.remove());

    const overlay = document.createElement('div');
    overlay.className = 'theme-popup-overlay';
    overlay.onclick = () => { overlay.remove(); popup.remove(); };
    document.body.appendChild(overlay);

    const popup = document.createElement('div');
    popup.className = 'theme-popup';
    popup.innerHTML = `
        <h3>🎨 Select Theme</h3>
        <div class="theme-options">
            <button class="theme-option ${currentTheme === 'dark' ? 'active-theme' : ''}" data-theme="dark">
                <div class="theme-preview tp-dark"></div>
                🌙 Dark Mode
            </button>
            <button class="theme-option ${currentTheme === 'grey' ? 'active-theme' : ''}" data-theme="grey">
                <div class="theme-preview tp-grey"></div>
                🌫️ Grey Mode
            </button>
            <button class="theme-option ${currentTheme === 'light' ? 'active-theme' : ''}" data-theme="light">
                <div class="theme-preview tp-light"></div>
                ☀️ Light Mode
            </button>
        </div>
    `;
    document.body.appendChild(popup);

    popup.querySelectorAll('.theme-option').forEach(btn => {
        btn.onclick = () => {
            applyTheme(btn.dataset.theme);
            overlay.remove();
            popup.remove();
        };
    });
}

document.getElementById('btn-theme-toggle').onclick = showThemePopup;

let resizeTimer = null;
window.addEventListener('resize', () => {
    if (!S) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        buildBoard();
        render();
    }, 120);
});

// Apply saved theme on load
applyTheme(currentTheme);

// Init
setupColorPicker();
setupModeToggle();
teamAssignment = { 0: 0, 1: 1, 2: 0, 3: 1 };

// Greeting popup auto-dismiss
setTimeout(() => {
    const g = document.getElementById('greeting-popup');
    if (g) { g.classList.add('fade-out'); setTimeout(() => g.remove(), 600); }
}, 3000);
