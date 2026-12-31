// Button & Broom — standalone self-check (Node >= 22, no dependencies).
//
// Run:  node main.ts
//
// This verifies the shipped game file and replays the core curling rules
// (draw weight, curl, collisions, hog line, end scoring) against the same
// constants used in game/index.html. Results are written to out/self-check.json.
//
// Submission: copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json with buildDossier from the official kit's
// vendor/makefun-game.ts (copied unchanged), then runs the self-check.

import { readFileSync, mkdirSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here: string = dirname(fileURLToPath(import.meta.url));

/* ---------- 0. Hand in: copy game/ + screenshots/, write dossier.json ---------- */
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots")))
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
console.log(`Wrote ${join(outDir, "dossier.json")}`);

const checks: { name: string; ok: boolean; detail: string }[] = [];
function check(name: string, ok: boolean, detail: string): void {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

/* ---------- 1. Static checks on the game file ---------- */
const gamePath: string = join(here, "game", "index.html");
check("game/index.html exists", existsSync(gamePath), gamePath);
const html: string = readFileSync(gamePath, "utf8");
check("no network requests", !/https?:\/\/|fetch\(|XMLHttpRequest|WebSocket/.test(html),
  "no http(s) URLs, fetch, XHR or WebSocket in the game file");
for (const needle of ["<canvas", "scoreEnd", "aiChooseShot", "sweepLevel", "hammer",
                      "AudioContext", "requestAnimationFrame"]) {
  check(`contains ${needle}`, html.includes(needle), "core system present");
}
check("LICENSE exists", existsSync(join(here, "LICENSE")), "MIT license shipped");
check("README exists", existsSync(join(here, "README.md")), "how-to-play shipped");

/* ---------- 2. Physics replay (constants mirror game/index.html) ---------- */
const FRICTION = 118;               // px/s^2
const HACK_X = 150, HOUSE_X = 1032, HOG_X = 806, STONE_R = 21;
const speedFor = (power: number): number => 240 + power * 420;

type Stone = { x: number; y: number; vx: number; vy: number; team: number; spin: number; dead: boolean };
function simulate(stones: Stone[], seconds: number, sweep: number): Stone[] {
  const h = 1 / 240;
  for (let t = 0; t < seconds; t += h) {
    for (const s of stones) {
      if (s.dead) continue;
      const sp = Math.hypot(s.vx, s.vy);
      if (sp < 0.6) { s.vx = 0; s.vy = 0; continue; }
      const curl = s.spin * 14 * Math.max(0.15, Math.min(1, 1.15 - sp / 620)) * (1 - 0.75 * sweep);
      s.vx += (-s.vy / sp) * curl * h;
      s.vy += (s.vx / sp) * curl * h;
      const nsp = Math.max(0, sp - FRICTION * (1 - 0.22 * sweep) * h);
      s.vx *= nsp / sp; s.vy *= nsp / sp;
      s.x += s.vx * h; s.y += s.vy * h;
    }
    for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d === 0 || d >= STONE_R * 2) continue;
      const nx = dx / d, ny = dy / d, ov = (STONE_R * 2 - d) / 2;
      a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn >= 0) continue;
      const imp = -(1 + 0.94) * vn / 2;
      a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    }
    if (stones.every((s) => Math.hypot(s.vx, s.vy) === 0)) break;
  }
  return stones;
}
const thrown = (power: number, spin: number): Stone =>
  ({ x: HACK_X, y: 374, vx: speedFor(power), vy: 0, team: 0, spin, dead: false });

// Draw weight (~51%) should finish in the house.
const draw: Stone = simulate([thrown(0.51, 1)], 12, 0)[0];
const drawDist: number = Math.hypot(draw.x - HOUSE_X, draw.y - 374);
check("draw weight reaches the house", drawDist < 148,
  `51% power stops ${drawDist.toFixed(0)}px from the button (house radius 148)`);

// Curl: spin bends the stone sideways by a clearly visible amount.
const curled: Stone = simulate([thrown(0.51, 1)], 12, 0)[0];
const straight: Stone = simulate([thrown(0.51, 0)], 12, 0)[0];
check("curl bends the stone", Math.abs(curled.y - straight.y) > 25,
  `spin shifts finish by ${Math.abs(curled.y - straight.y).toFixed(0)}px`);

// Sweeping carries the stone farther.
const swept: Stone = simulate([thrown(0.46, 1)], 12, 0.9)[0];
const unswept: Stone = simulate([thrown(0.46, 1)], 12, 0)[0];
check("sweeping extends the slide", swept.x > unswept.x + 60,
  `swept finishes ${(swept.x - unswept.x).toFixed(0)}px farther`);

// Hog line: a soft throw stops short and would be removed.
const hogged: Stone = simulate([thrown(0.30, 1)], 12, 0)[0];
check("soft throw is hogged", hogged.x + STONE_R < HOG_X,
  `30% power stops at x=${hogged.x.toFixed(0)}, hog line at ${HOG_X}`);

// Takeout: a firm hit removes the target from the button area.
const target: Stone = { x: HOUSE_X, y: 374, vx: 0, vy: 0, team: 1, spin: 1, dead: false };
const shooter: Stone = thrown(0.80, 0);
simulate([shooter, target], 12, 0);
const targetMoved: number = Math.hypot(target.x - HOUSE_X, target.y - 374);
check("takeout moves the target", targetMoved > 120,
  `target displaced ${targetMoved.toFixed(0)}px by an 80% hit`);

/* ---------- 3. End scoring ---------- */
function scoreEnd(list: Stone[]): { winner: number; points: number } {
  const inHouse = list
    .map((s) => ({ s, d: Math.hypot(s.x - HOUSE_X, s.y - 374) }))
    .filter((e) => e.d <= 148 + STONE_R * 0.4)
    .sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { winner: -1, points: 0 };
  const winner: number = inHouse[0].s.team;
  const foe = inHouse.find((e) => e.s.team !== winner);
  const foeBest: number = foe ? foe.d : 1e9;
  return { winner, points: inHouse.filter((e) => e.s.team === winner && e.d < foeBest).length };
}
const mk = (x: number, y: number, team: number): Stone =>
  ({ x, y, vx: 0, vy: 0, team, spin: 1, dead: false });
const two = scoreEnd([mk(1022, 366, 0), mk(1058, 392, 0), mk(1108, 430, 1), mk(962, 318, 1)]);
check("scoring counts two", two.winner === 0 && two.points === 2,
  `closest team scores ${two.points}`);
const blank = scoreEnd([mk(700, 374, 0), mk(760, 300, 1)]);
check("blank end scores zero", blank.points === 0, "no stones in the house");
const steal = scoreEnd([mk(1040, 380, 1), mk(1000, 420, 0)]);
check("only closest team scores", steal.winner === 1 && steal.points === 1,
  "second-closest stone earns nothing");

/* ---------- Report ---------- */
const passed: number = checks.filter((c) => c.ok).length;
writeFileSync(join(outDir, "self-check.json"),
  JSON.stringify({ game: "Button & Broom", passed, total: checks.length, checks }, null, 2) + "\n");
console.log(`\n${passed}/${checks.length} checks passed. Wrote self-check.json to the output directory`);
if (passed !== checks.length) process.exit(1);
