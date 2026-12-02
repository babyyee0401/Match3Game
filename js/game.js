'use strict';

(() => {
  const ROWS = 6, COLS = 7;

  const $ = (s) => document.querySelector(s);
  const boardEl = $('#board');
  const monstersEl = $('#monsters');
  const partyEl = $('#party');
  const comboEl = $('#combo');
  const bannerEl = $('#banner');
  const waveText = $('#waveText');
  const overlay = $('#overlay');

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const randType = () => GEM_TYPES[Math.floor(Math.random() * GEM_TYPES.length)];

  let grid = [];          // grid[r][c] = { type, r, c, el }
  let busy = false;       // 애니메이션 중 입력 막기
  let selected = null;    // 탭으로 선택된 블럭 {r, c}
  const S = { wave: 0, monsters: [], party: [], target: null, over: false };

  // ======================================================
  // 보드
  // ======================================================
  function posGem(g, r = g.r, c = g.c) {
    g.el.style.left = (c * 100 / COLS) + '%';
    g.el.style.top = (r * 100 / ROWS) + '%';
  }

  function createGem(type, r, c, startRow) {
    const el = document.createElement('div');
    el.className = 'gem gem-' + type;
    el.innerHTML = '<div class="core">' + GEM_ICONS[type] + '</div>';
    const g = { type, r, c, el };
    posGem(g, startRow === undefined ? r : startRow, c);
    boardEl.appendChild(el);
    return g;
  }

  const typesOf = () => grid.map((row) => row.map((g) => (g ? g.type : null)));

  // 가로/세로 3개 이상 연결 찾기
  function findMatches(t) {
    const set = new Set();
    const groups = [];
    const scan = (len1, len2, get, idx) => {
      for (let a = 0; a < len1; a++) {
        let b = 0;
        while (b < len2) {
          const type = get(a, b);
          let e = b + 1;
          while (e < len2 && type && get(a, e) === type) e++;
          if (type && e - b >= 3) {
            const cells = [];
            for (let k = b; k < e; k++) { const i = idx(a, k); cells.push(i); set.add(i); }
            groups.push({ type, cells });
          }
          b = e;
        }
      }
    };
    scan(ROWS, COLS, (r, c) => t[r][c], (r, c) => r * COLS + c);   // 가로
    scan(COLS, ROWS, (c, r) => t[r][c], (c, r) => r * COLS + c);   // 세로
    return { set, groups };
  }

  // 움직일 수 있는 수가 남아있는지
  function hasMoves(t) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r2 = r + dr, c2 = c + dc;
          if (r2 >= ROWS || c2 >= COLS) continue;
          [t[r][c], t[r2][c2]] = [t[r2][c2], t[r][c]];
          const ok = findMatches(t).set.size > 0;
          [t[r][c], t[r2][c2]] = [t[r2][c2], t[r][c]];
          if (ok) return true;
        }
      }
    }
    return false;
  }

  function buildBoard() {
    boardEl.querySelectorAll('.gem').forEach((e) => e.remove());
    let t;
    do {
      t = [];
      for (let r = 0; r < ROWS; r++) {
        t[r] = [];
        for (let c = 0; c < COLS; c++) {
          let type;
          do { type = randType(); } while (
            (c >= 2 && t[r][c - 1] === type && t[r][c - 2] === type) ||
            (r >= 2 && t[r - 1][c] === type && t[r - 2][c] === type)
          );
          t[r][c] = type;
        }
      }
    } while (!hasMoves(t));

    grid = t.map((row, r) => row.map((type, c) => createGem(type, r, c, r - ROWS)));
    void boardEl.offsetHeight; // reflow → 위에서 떨어지는 애니메이션
    grid.flat().forEach((g) => posGem(g));
  }

  function swapCells(r1, c1, r2, c2) {
    const a = grid[r1][c1], b = grid[r2][c2];
    grid[r1][c1] = b; grid[r2][c2] = a;
    a.r = r2; a.c = c2; b.r = r1; b.c = c1;
    posGem(a); posGem(b);
  }

  function applyGravity() {
    const fresh = [];
    for (let c = 0; c < COLS; c++) {
      let write = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        const g = grid[r][c];
        if (!g) continue;
        if (r !== write) {
          grid[write][c] = g; grid[r][c] = null;
          g.r = write; posGem(g);
        }
        write--;
      }
      let spawn = 0;
      for (let r = write; r >= 0; r--) {
        const g = createGem(randType(), r, c, -1 - spawn);
        grid[r][c] = g; fresh.push(g); spawn++;
      }
    }
    void boardEl.offsetHeight;
    fresh.forEach((g) => posGem(g));
  }

  // ======================================================
  // 입력 (스와이프 + 탭 두 번)
  // ======================================================
  let drag = null;

  function cellAt(x, y) {
    const rect = boardEl.getBoundingClientRect();
    const c = Math.floor((x - rect.left) / rect.width * COLS);
    const r = Math.floor((y - rect.top) / rect.height * ROWS);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    return { r, c, cell: rect.width / COLS };
  }

  function clearSelection() {
    if (selected && grid[selected.r][selected.c]) grid[selected.r][selected.c].el.classList.remove('selected');
    selected = null;
  }

  boardEl.addEventListener('pointerdown', (e) => {
    if (busy || S.over) return;
    const hit = cellAt(e.clientX, e.clientY);
    if (!hit) return;
    drag = { ...hit, x: e.clientX, y: e.clientY, moved: false };
    boardEl.setPointerCapture(e.pointerId);
  });

  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || drag.moved) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < drag.cell * 0.35) return;
    drag.moved = true;
    let r2 = drag.r, c2 = drag.c;
    if (Math.abs(dx) > Math.abs(dy)) c2 += Math.sign(dx); else r2 += Math.sign(dy);
    clearSelection();
    if (r2 >= 0 && r2 < ROWS && c2 >= 0 && c2 < COLS) trySwap(drag.r, drag.c, r2, c2);
  });

  const endDrag = () => {
    if (drag && !drag.moved && !busy) handleTap(drag.r, drag.c);
    drag = null;
  };
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', () => { drag = null; });

  function handleTap(r, c) {
    if (!selected) {
      selected = { r, c };
      grid[r][c].el.classList.add('selected');
      return;
    }
    const s = selected;
    clearSelection();
    if (s.r === r && s.c === c) return;
    if (Math.abs(s.r - r) + Math.abs(s.c - c) === 1) trySwap(s.r, s.c, r, c);
    else { selected = { r, c }; grid[r][c].el.classList.add('selected'); }
  }

  // ======================================================
  // 턴 진행
  // ======================================================
  async function trySwap(r1, c1, r2, c2) {
    busy = true;
    swapCells(r1, c1, r2, c2);
    await sleep(200);
    if (findMatches(typesOf()).set.size === 0) {
      swapCells(r1, c1, r2, c2); // 매치 없으면 되돌리기
      await sleep(200);
      busy = false;
      return;
    }
    await resolveBoard();
    await endTurn();
    if (!S.over) busy = false;
  }

  async function resolveBoard() {
    let combo = 0;
    for (;;) {
      const { set, groups } = findMatches(typesOf());
      if (!set.size) break;
      combo++;
      showCombo(combo);

      const counts = {};
      set.forEach((i) => {
        const g = grid[Math.floor(i / COLS)][i % COLS];
        counts[g.type] = (counts[g.type] || 0) + 1;
        g.el.classList.add('pop');
      });
      // 4개 이상 매치 보너스
      groups.forEach((gr) => { if (gr.cells.length >= 4) counts[gr.type] += gr.cells.length - 3; });

      await sleep(220);
      set.forEach((i) => {
        const r = Math.floor(i / COLS), c = i % COLS;
        grid[r][c].el.remove();
        grid[r][c] = null;
      });

      applyGravity();
      await partyAttack(counts, combo);
      await sleep(150);
    }
    comboEl.classList.remove('show');

    if (!hasMoves(typesOf())) {
      await showBanner('블럭 섞기!', 700);
      buildBoard();
      await sleep(450);
    }
  }

  function showCombo(n) {
    if (n < 2) return;
    comboEl.textContent = n + ' COMBO!';
    comboEl.classList.remove('show');
    void comboEl.offsetWidth;
    comboEl.classList.add('show');
  }

  async function showBanner(text, ms) {
    bannerEl.textContent = text;
    bannerEl.classList.add('show');
    await sleep(ms);
    bannerEl.classList.remove('show');
    await sleep(250);
  }

  async function endTurn() {
    if (aliveMonsters().length === 0) { await nextWave(); return; }

    for (const m of aliveMonsters()) {
      m.cd--;
      if (m.cd <= 0) {
        await monsterAttack(m);
        m.cd = m.maxCd;
      }
      updateMonster(m);
    }
    if (S.party.every((p) => p.hp <= 0)) gameOver(false);
  }

  async function nextWave() {
    S.wave++;
    if (S.wave >= WAVES.length) { gameOver(true); return; }
    await showBanner('웨이브 ' + (S.wave + 1), 900);
    spawnWave();
  }

  function gameOver(win) {
    S.over = true;
    busy = true;
    $('#ovTitle').textContent = win ? '승리!' : '패배...';
    $('#ovMsg').textContent = win ? '모든 웨이브를 클리어했어요.' : '파티가 전멸했어요.';
    overlay.classList.remove('hidden');
  }

  // ======================================================
  // 전투
  // ======================================================
  const aliveMonsters = () => S.monsters.filter((m) => m.hp > 0);

  function currentTarget() {
    if (S.target && S.target.hp > 0) return S.target;
    return aliveMonsters()[0] || null;
  }

  function floatText(parent, text, cls) {
    const d = document.createElement('div');
    d.className = 'float ' + cls;
    d.textContent = text;
    parent.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }

  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function hitMonster(m, dmg, color) {
    if (m.hp <= 0) return;
    m.hp = Math.max(0, m.hp - dmg);
    floatText(m.el, dmg, color);
    retrigger(m.el, 'hit');
    updateMonster(m);
    if (m.hp <= 0) {
      m.el.classList.add('dead');
      m.el.classList.remove('target');
      if (S.target === m) S.target = null;
    }
  }

  async function partyAttack(counts, combo) {
    const mult = 1 + (combo - 1) * 0.25;
    for (const p of S.party) {
      const n = counts[p.color];
      if (!n || p.hp <= 0) continue;
      p.charge = Math.min(100, p.charge + n * 7);
      updateCard(p);
      const target = currentTarget();
      if (!target) continue;
      retrigger(p.el, 'attack');
      setTimeout(() => p.el.classList.remove('attack'), 180);
      hitMonster(target, Math.round(p.atk * n * mult), p.color);
      await sleep(90);
    }
  }

  async function monsterAttack(m) {
    const alive = S.party.filter((p) => p.hp > 0);
    if (!alive.length) return;
    const p = alive[Math.floor(Math.random() * alive.length)];
    retrigger(m.el, 'attack');
    await sleep(200);
    p.hp = Math.max(0, p.hp - m.atk);
    floatText(p.el, '-' + m.atk, 'dmg');
    retrigger(p.el, 'hit');
    updateCard(p);
    await sleep(250);
  }

  async function useSkill(p) {
    if (busy || S.over || p.hp <= 0 || p.charge < 100) return;
    busy = true;
    p.charge = 0;
    updateCard(p);
    const sk = p.skill;
    await showBanner(p.name + ' · ' + sk.name, 600);

    if (sk.type === 'heal') {
      for (const q of S.party) {
        if (q.hp <= 0) continue;
        const amt = Math.round(q.maxHp * sk.power);
        q.hp = Math.min(q.maxHp, q.hp + amt);
        floatText(q.el, '+' + amt, 'heal');
        updateCard(q);
      }
    } else if (sk.type === 'all') {
      aliveMonsters().forEach((m) => hitMonster(m, p.atk * sk.power, p.color));
    } else {
      const t = currentTarget();
      if (t) hitMonster(t, p.atk * sk.power, p.color);
    }
    await sleep(400);
    if (aliveMonsters().length === 0) await nextWave();
    if (!S.over) busy = false;
  }

  // ======================================================
  // 렌더링
  // ======================================================
  function spawnWave() {
    waveText.textContent = '웨이브 ' + (S.wave + 1) + '/' + WAVES.length;
    monstersEl.innerHTML = '';
    S.target = null;
    S.monsters = WAVES[S.wave].map((d) => {
      const m = { ...d, maxHp: d.hp, maxCd: d.cd };
      const el = document.createElement('div');
      el.className = 'monster' + (d.boss ? ' boss' : '');
      el.innerHTML =
        '<div class="cd attr-' + d.color + '"></div>' +
        '<div class="face">' + d.face + '</div>' +
        '<div class="name">' + d.name + '</div>' +
        '<div class="hpbar"><i></i></div>';
      el.addEventListener('click', () => {
        if (m.hp <= 0) return;
        S.monsters.forEach((o) => o.el.classList.remove('target'));
        S.target = m;
        el.classList.add('target');
      });
      m.el = el;
      m.bar = el.querySelector('.hpbar > i');
      m.cdEl = el.querySelector('.cd');
      monstersEl.appendChild(el);
      updateMonster(m);
      return m;
    });
  }

  function updateMonster(m) {
    m.bar.style.width = (m.hp / m.maxHp * 100) + '%';
    m.cdEl.textContent = m.cd;
    m.cdEl.classList.toggle('warn', m.cd <= 1);
  }

  function buildParty() {
    partyEl.innerHTML = '';
    S.party = PARTY_DATA.map((d) => {
      const p = { ...d, maxHp: d.hp, charge: 0 };
      const el = document.createElement('div');
      el.className = 'card';
      el.innerHTML =
        '<div class="attr attr-' + d.color + '" title="' + ATTR_NAMES[d.color] + '"></div>' +
        '<div class="portrait">' + d.face + '</div>' +
        '<div class="name">' + d.name + '</div>' +
        '<div class="hpbar"><i></i></div>' +
        '<div class="hptext"></div>' +
        '<div class="gauge"><i></i></div>';
      el.addEventListener('click', () => useSkill(p));
      p.el = el;
      p.bar = el.querySelector('.hpbar > i');
      p.hpText = el.querySelector('.hptext');
      p.gauge = el.querySelector('.gauge > i');
      partyEl.appendChild(el);
      updateCard(p);
      return p;
    });
  }

  function updateCard(p) {
    p.bar.style.width = (p.hp / p.maxHp * 100) + '%';
    p.hpText.textContent = p.hp;
    p.gauge.style.width = p.charge + '%';
    p.el.classList.toggle('ready', p.charge >= 100 && p.hp > 0);
    p.el.classList.toggle('dead', p.hp <= 0);
  }

  // ======================================================
  // 시작
  // ======================================================
  function startGame() {
    overlay.classList.add('hidden');
    S.wave = 0;
    S.over = false;
    selected = null;
    buildParty();
    spawnWave();
    buildBoard();
    busy = false;
  }

  $('#ovBtn').addEventListener('click', startGame);
  startGame();
})();
