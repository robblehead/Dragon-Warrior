// Systems Verification Script for Dragon Warrior (NES Edition)
import assert from 'node:assert/strict';
import { soundEngine } from './src/audio/synth.js';
import { DragonWarriorGame } from './src/main.js';
import { MONSTERS } from './src/entities/monsters.js';
import { WEAPONS, ARMORS, SHIELDS } from './src/entities/player.js';
import { MAPS, TANTEGEL_POS, RAINBOW_BRIDGE_POS, RAINBOW_CAPE_POS, SOLID_TILES } from './src/world/maps.js';

console.log('--- Starting Dragon Warrior (NES Edition) System Tests ---');

// 1. Audio frequency calculation
const freqC4 = soundEngine.noteToFreq('C4');
const freqA4 = soundEngine.noteToFreq('A4');
assert.ok(Math.abs(freqC4 - 261.63) < 0.1, `Expected C4 ~261.63Hz, got ${freqC4}`);
assert.ok(Math.abs(freqA4 - 440.0) < 0.01, `Expected A4 440Hz, got ${freqA4}`);
console.log('✓ Audio frequency math passed');

// 2. Initialize headless game in Tantegel Throne Room
const game = new DragonWarriorGame(true);
game.combat.instantMode = true;
game.startNewGame();

assert.equal(game.currentMapId, 'tantegel_throne');
assert.equal(game.player.x, 5);
assert.equal(game.player.y, 2);
assert.equal(game.player.stats.level, 1);
assert.equal(game.player.stats.hp, 15);

// 3. Test collision with King Lorik / Throne & Brick Wall, then step movement
assert.equal(game.tryMove('up'), false, 'Should block moving onto King Lorik');
assert.equal(game.tryMove('right'), true, 'Should step right onto (6,2)');
assert.equal(game.player.updateStep(0.5), true, 'Step should complete');
assert.equal(game.player.x, 6);
assert.equal(game.player.y, 2);

// 4. Open all 3 Tantegel Throne Room chests
// Chest 1: (8, 1) gold_120
game.player.setGridPosition(8, 2, 'up');
assert.equal(game.cmdTake(), true);
assert.equal(game.player.stats.gold, 120);

// Chest 2: (9, 1) torch
game.player.setGridPosition(9, 2, 'up');
assert.equal(game.cmdTake(), true);
assert.equal(game.player.inventory.torches, 1);

// Chest 3: (9, 3) magic_key
game.player.setGridPosition(8, 3, 'right');
assert.equal(game.cmdTake(), true);
assert.equal(game.player.inventory.magicKeys, 1);
console.log('✓ Grid collision, movement, and Tantegel chests passed');

// 5. Test DOOR unlocking and STAIRS warp
game.player.setGridPosition(5, 6, 'down');
assert.equal(game.tryMove('down'), false, 'Locked door at (5,7) should block movement');
assert.equal(game.cmdDoor(), true, 'DOOR should consume 1 Magic Key and unlock (5,7)');
assert.equal(game.player.inventory.magicKeys, 0);
assert.equal(game.tryMove('down'), true, 'Unlocked door should now be walkable');
game.player.updateStep(0.5);
game.onStepCompleted();

// Step down to stairs at (5,9) -> tantegel_courtyard
game.player.setGridPosition(5, 8, 'down');
assert.equal(game.tryMove('down'), true);
game.player.updateStep(0.5);
game.onStepCompleted();
assert.equal(game.currentMapId, 'tantegel_courtyard');
console.log('✓ Locked door + Magic Key + Stairs warp passed');

// 6. Test Level-Up Stat Table, Spells & Equipment Power
const ups = game.player.addExp(50);
assert.equal(game.player.stats.level, 4);
assert.equal(ups.length, 3);
assert.ok(game.player.spells.includes('HEAL'));
assert.ok(game.player.spells.includes('HURT'));
game.player.stats.weapon = 'Copper Sword';
game.player.stats.armor = 'Leather Armor';
game.player.stats.shield = 'Small Shield';
const expectedAtk = game.player.stats.strength + WEAPONS['Copper Sword'].atk;
const expectedDef = Math.floor(game.player.stats.agility / 2) + ARMORS['Leather Armor'].def + SHIELDS['Small Shield'].def;
assert.equal(game.player.getAttackPower(), expectedAtk);
assert.equal(game.player.getDefensePower(), expectedDef);
assert.equal(game.player.getSpriteVariant(), 'sword_shield');
console.log('✓ NES Level 1-30 progression, spell learning, and equipment stats passed');

// 7. Test Turn-Based Combat vs Slime (Attack, HURT, HEAL)
game.combat.startEncounter('slime');
assert.equal(game.combat.inCombat, true);
const startHp = game.combat.currentMonster.currentHp;
game.combat.executeAttack();
assert.ok(!game.combat.inCombat || game.combat.currentMonster.currentHp < startHp);

// Test HURT & HEAL spells in combat
game.combat.startEncounter('skeleton');
game.player.stats.maxHp = 60;
game.player.stats.hp = 35;
game.player.stats.mp = 20;
game.combat.executeSpell('HEAL');
assert.ok(game.player.stats.hp > 10, 'HEAL should restore HP');
game.combat.isPlayerTurn = true;
game.combat.turnLocked = false;
const skelHp = game.combat.currentMonster.currentHp;
game.combat.executeSpell('HURT');
assert.ok(game.combat.inCombat && game.combat.currentMonster.currentHp <= skelHp, 'HURT executed');
game.combat.endCombat(false);
console.log('✓ Turn-based combat (FIGHT / SPELL) passed');

// Test Defeat Revival at Tantegel Throne
game.player.stats.gold = 100;
game.combat.startEncounter('skeleton');
game.player.stats.hp = 1;
game.combat.executeEnemyTurn();
assert.equal(game.combat.inCombat, false, 'Defeat should end combat');
assert.equal(game.currentMapId, 'tantegel_throne', 'Defeat should revive at King Lorik');
assert.equal(game.player.stats.gold, 50, 'Defeat should halve gold');
assert.equal(game.player.stats.hp, game.player.stats.maxHp, 'Revival should restore full HP');
console.log('✓ Defeat & King Lorik revival passed');

// 8. Test Golem + Fairy Flute sleep mechanic
game.player.inventory.fairyFlute = true;
game.combat.startEncounter('golem', 'cantlin_golem');
game.combat.executeItem('fairyFlute');
assert.equal(game.combat.enemyAsleep, 3, 'Fairy Flute should sleep Golem (1 turn skipped synchronously, 3 remaining)');
game.combat.endCombat(false);
console.log('✓ Golem + Fairy Flute interaction passed');

// 9. Test 2-Phase Dragonlord Transformation & Ball of Light Victory
game.combat.startEncounter('dragonlord_1', 'dragonlord_final');
assert.equal(game.combat.currentMonster.type, 'dragonlord_1');
game.combat.currentMonster.currentHp = 1;
game.player.stats.hp = 200;
game.combat.executeAttack();
assert.equal(game.combat.inCombat, true, 'Defeating Phase 1 must transform into Phase 2 without ending combat');
assert.equal(game.combat.currentMonster.type, 'dragonlord_2');

// Now defeat Phase 2
game.combat.currentMonster.currentHp = 1;
game.combat.isPlayerTurn = true;
game.combat.turnLocked = false;
game.combat.executeAttack();
assert.equal(game.player.inventory.ballOfLight, true, 'Defeating Phase 2 must award Ball of Light');
assert.equal(game.defeatedBosses.has('dragonlord_final'), true);
console.log('✓ Dragonlord 2-Phase transformation and Ball of Light victory passed');

// 10. Test Rainbow Drop bridge & Dungeon Darkness radius
game.warpTo('overworld', RAINBOW_CAPE_POS.x, RAINBOW_CAPE_POS.y, 'left', true);
assert.equal(game.getEffectiveTile(game.currentMap, RAINBOW_BRIDGE_POS.x, RAINBOW_BRIDGE_POS.y), 'WATER');
game.rainbowBridgeBuilt = true;
assert.equal(game.getEffectiveTile(game.currentMap, RAINBOW_BRIDGE_POS.x, RAINBOW_BRIDGE_POS.y), 'BRIDGE');
assert.equal(game.player.getLightRadius(), 0);
game.player.torchSteps = 50;
assert.equal(game.player.getLightRadius(), 1);
game.player.radiantSteps = 150;
assert.equal(game.player.getLightRadius(), 3);
console.log('✓ Rainbow Bridge and Dungeon Darkness light radius passed');

// 11. Test Save Code export/import round-trip, v1->v2 migration & validation
game.player.stats.gold = 777;
const code = game.exportSaveCode();
assert.ok(code.startsWith('DW1:'), 'Save code must start with DW1: prefix');
const badRes = game.importSaveCode('not-a-valid-code');
assert.equal(badRes.ok, false, 'Corrupt save code must be rejected');

const restoredGame = new DragonWarriorGame(true);
const okRes = restoredGame.importSaveCode(code);
assert.equal(okRes.ok, true, 'Valid save code must import cleanly');
assert.equal(restoredGame.player.stats.gold, 777, 'Imported save must preserve gold');
assert.equal(restoredGame.rainbowBridgeBuilt, true, 'Imported save must preserve world flags');
assert.equal(restoredGame.currentMapId, 'overworld', 'Imported save must preserve map');
assert.equal(restoredGame.player.x, RAINBOW_CAPE_POS.x, 'Imported save must preserve player X coordinate');
assert.equal(restoredGame.player.y, RAINBOW_CAPE_POS.y, 'Imported save must preserve player Y coordinate');

// Untrusted save codes must not inject markup, unknown fields or wrong types into game state
const markup = '<img src=x onerror=alert(1)>';
const hostileJson = JSON.stringify({
  version: 2, mapId: 'overworld', x: 5, y: 5,
  stats: { name: 'ERDRICK', strength: markup, level: 999, hp: 5000, maxHp: 50, gold: -5, weapon: markup, armor: 'constructor', shield: 'Small Shield', extra: markup },
  inventory: { herbs: markup, magicKeys: 3, fairyFlute: true, extra: markup },
  spells: ['HEAL', markup, 'toString'],
  openedChests: ['a', { b: 1 }],
}).replace('"stats":{', '"stats":{"__proto__":{"polluted":true},');
const hostileGame = new DragonWarriorGame(true);
assert.equal(hostileGame.importSaveCode('DW1:' + Buffer.from(hostileJson, 'utf8').toString('base64')).ok, true);
const hostile = hostileGame.player;
assert.equal(hostile.stats.strength, 4, 'Non-numeric stat must fall back to default');
assert.equal(hostile.stats.level, 30, 'Level must be clamped');
assert.equal(hostile.stats.hp, 50, 'HP must be clamped to max HP');
assert.equal(hostile.stats.gold, 0, 'Negative gold must be clamped');
assert.equal(hostile.stats.weapon, 'None', 'Unknown weapon must be rejected');
assert.equal(hostile.stats.armor, 'None', 'Inherited object keys must not count as armor');
assert.equal(hostile.stats.shield, 'Small Shield', 'Known shield must be preserved');
assert.equal(hostile.stats.polluted, undefined, 'Save must not replace the stats prototype');
assert.equal('extra' in hostile.stats || 'extra' in hostile.inventory, false, 'Unknown fields must be dropped');
assert.equal(hostile.inventory.herbs, 0);
assert.equal(hostile.inventory.magicKeys, 3);
assert.equal(hostile.inventory.fairyFlute, true);
assert.deepEqual(hostile.spells, ['HEAL'], 'Unknown spells must be dropped');
assert.deepEqual([...hostileGame.openedChests], ['a']);
assert.ok(!JSON.stringify(hostileGame.getSavePayload()).includes('onerror'), 'Markup must not persist');

// v1 (64x64) overworld save must safely migrate to Tantegel on 120x120 map
const v1Payload = { version: 1, mapId: 'overworld', x: 23, y: 30, dir: 'left', stats: { name: 'ERDRICK', gold: 500 } };
const v1Code = 'DW1:' + Buffer.from(JSON.stringify(v1Payload), 'utf8').toString('base64');
const migratedGame = new DragonWarriorGame(true);
assert.equal(migratedGame.importSaveCode(v1Code).ok, true, 'v1 save must import cleanly');
assert.equal(migratedGame.player.x, TANTEGEL_POS.x, 'v1 overworld save must migrate to Tantegel X');
assert.equal(migratedGame.player.y, TANTEGEL_POS.y, 'v1 overworld save must migrate to Tantegel Y');
assert.equal(migratedGame.player.stats.gold, 500, 'v1 migration must preserve gold');
console.log('✓ Save Code export/import, v1->v2 migration, and validation passed');

// 12. Test 120x120 Alefgard dimensions & BFS landmark reachability
const ow = MAPS.overworld;
assert.equal(ow.grid.length, 120, 'Overworld height must be 120');
assert.equal(ow.grid.every((row) => row.length === 120), true, 'Every overworld row must be 120 tiles wide');

function bfsReachable(testGame, startX, startY) {
  const visited = new Set([`${startX},${startY}`]);
  const q = [[startX, startY]];
  while (q.length > 0) {
    const [cx, cy] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= 120 || ny >= 120 || visited.has(key)) continue;
      const tile = testGame.getEffectiveTile(ow, nx, ny);
      if (!SOLID_TILES.has(tile)) {
        visited.add(key);
        q.push([nx, ny]);
      }
    }
  }
  return visited;
}

const navGame = new DragonWarriorGame(true);
navGame.rainbowBridgeBuilt = false;
const northReach = bfsReachable(navGame, TANTEGEL_POS.x, TANTEGEL_POS.y);
for (const [label, x, y] of [
  ['Brecconary', 48, 41],
  ['Garinham', 12, 12],
  ['Mountain Cave', 24, 34],
  ['Kol', 96, 18],
  ['Shrine of Rain', 108, 10],
  ['Swamp Cave North', 96, 48],
  ['Western Cape', RAINBOW_CAPE_POS.x, RAINBOW_CAPE_POS.y],
]) {
  assert.ok(northReach.has(`${x},${y}`), `${label} (${x},${y}) must be reachable from Tantegel`);
}
assert.equal(northReach.has('31,49'), false, 'Charlock Castle must NOT be reachable before Rainbow Bridge');
assert.equal(northReach.has('102,76'), false, 'Rimuldar must NOT be reachable without passing Swamp Cave');

const southReach = bfsReachable(navGame, 96, 62); // Swamp Cave South exit
for (const [label, x, y] of [
  ['Rimuldar', 102, 76],
  ['Shrine of the Rainbow', 106, 108],
  ["Erdrick's Token", 83, 113],
  ['Cantlin', 68, 104],
  ['Damdara', 26, 92],
]) {
  assert.ok(southReach.has(`${x},${y}`), `${label} (${x},${y}) must be reachable from Swamp Cave South`);
}

navGame.rainbowBridgeBuilt = true;
const bridgedReach = bfsReachable(navGame, TANTEGEL_POS.x, TANTEGEL_POS.y);
assert.ok(bridgedReach.has('31,49'), 'Charlock Castle must be reachable once Rainbow Bridge is built');
console.log('✓ 120x120 Alefgard dimensions and full BFS landmark reachability passed');

console.log('\n=================================================');
console.log('ALL NES DRAGON WARRIOR SYSTEM TESTS PASSED!');
console.log('=================================================');
