// =========================================================
// 게임 데이터 — 블럭 / 캐릭터 / 몬스터 웨이브
// 수치나 캐릭터를 바꾸고 싶으면 이 파일만 수정하면 됩니다.
// =========================================================

// 블럭(보석) 속성: 빨강 / 초록 / 하양 / 검정 (4종)
const GEM_TYPES = ['red', 'green', 'white', 'black'];

const ATTR_NAMES = { red: '불', green: '자연', white: '빛', black: '어둠' };

// 블럭 아이콘 (SVG, viewBox 0 0 24 24)
const GEM_ICONS = {
  red:   '<svg viewBox="0 0 24 24"><path d="M12 1.5c.8 4.2 6.5 6.4 6.5 12.2a6.5 6.5 0 0 1-13 0c0-3.4 2.1-5.1 2.6-8 1.5 1.3 2.3 3 2.4 5 1.6-2.6 2.2-5.6 1.5-9.2z"/></svg>',
  green: '<svg viewBox="0 0 24 24"><path d="M4 20C4 10 10 4 21 3c0 11-6 17-15 17.5l-1.2 1.6L3 21l1.4-1.3C9 15 12 12 15 8c-4 3-7.5 6.5-11 12z"/></svg>',
  white: '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z"/></svg>',
  black: '<svg viewBox="0 0 24 24"><path d="M15.5 2.5A9.8 9.8 0 1 0 21.8 17 8 8 0 0 1 15.5 2.5z"/></svg>',
};

// 하단 파티: 5명 (빨강, 초록, 하양, 하양, 검정)
// skill.type: 'single' 단일 강타 / 'all' 전체 공격 / 'heal' 파티 회복
const PARTY_DATA = [
  { name: '블레이즈', color: 'red',   face: '🦊', hp: 552, atk: 30, skill: { name: '화염 강타', type: 'single', power: 12 } },
  { name: '리프',     color: 'green', face: '🐸', hp: 459, atk: 26, skill: { name: '덩굴 폭풍', type: 'all',    power: 6 } },
  { name: '루미',     color: 'white', face: '🐰', hp: 526, atk: 22, skill: { name: '치유의 빛', type: 'heal',   power: 0.3 } },
  { name: '솔',       color: 'white', face: '🐻', hp: 498, atk: 28, skill: { name: '태양 창',   type: 'single', power: 10 } },
  { name: '녹스',     color: 'black', face: '🦇', hp: 484, atk: 32, skill: { name: '그림자 비', type: 'all',    power: 6 } },
];

// 몬스터 웨이브
// cd = 몇 턴마다 공격하는지, atk = 공격력
const WAVES = [
  [
    { name: '불꽃 슬라임', face: '🔥', color: 'red',   hp: 700, atk: 45, cd: 3 },
    { name: '버섯돌이',   face: '🍄', color: 'green', hp: 800, atk: 40, cd: 2 },
    { name: '유령',       face: '👻', color: 'white', hp: 650, atk: 55, cd: 3 },
  ],
  [
    { name: '해골 병사', face: '💀', color: 'black', hp: 1100, atk: 60, cd: 2 },
    { name: '늑대',      face: '🐺', color: 'green', hp: 1000, atk: 70, cd: 3 },
    { name: '도깨비',    face: '👹', color: 'red',   hp: 1200, atk: 65, cd: 3 },
  ],
  [
    { name: '어둠의 용', face: '🐉', color: 'black', hp: 4500, atk: 110, cd: 2, boss: true },
  ],
];
