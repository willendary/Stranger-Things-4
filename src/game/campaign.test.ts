import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_ORDER, CHARACTERS } from './characters';
import { GAME_MAPS, WORLD_MAP_NODES } from './maps';
import {
  addItemToInventory,
  applyXpGain,
  canConsumeItemEffectively,
  computeCharacterStats,
  createNewSaveData,
  isTileSolid,
  parseSaveData,
  resolveCircleTileMovement,
  serializeSaveData,
  unlockSkillNode,
  validatePuzzleAnswer,
} from './rules';
import {
  computeEnemyMaterialDrop,
  CRAFTING_RECIPES,
  HUNTING_CONTRACTS,
  SIDE_QUESTS,
} from './rpgSystems';
import {
  buildQuests,
  computeCampaignChapter,
  computeObjectiveGuidance,
  createInitialInventory,
  DIALOGUES,
  getActiveObjectiveText,
  ITEM_CATALOG,
  LORE_DOCUMENTS,
} from './story';
import type { EnemyKind, GameMapDefinition, MapId } from './types';

function computeReachableTiles(map: GameMapDefinition, startTx: number, startTy: number): Set<string> {
  const visited = new Set<string>();
  if (isTileSolid(map, startTx, startTy)) return visited;
  const queue: Array<[number, number]> = [[startTx, startTy]];
  visited.add(`${startTx},${startTy}`);
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      const key = `${nx},${ny}`;
      if (!visited.has(key) && !isTileSolid(map, nx, ny)) {
        visited.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return visited;
}

test('all 34 maps have reachable checkpoints, interactables, portals, and enemy spawns via BFS', () => {
  for (const map of Object.values(GAME_MAPS)) {
    const ts = map.tileSize;
    const spawnTx = Math.floor(map.defaultSpawn.x / ts);
    const spawnTy = Math.floor(map.defaultSpawn.y / ts);
    const reachable = computeReachableTiles(map, spawnTx, spawnTy);
    assert.ok(reachable.size > 40, `Map ${map.id} should have large reachable walkable area`);

    // Checkpoint must be reachable
    const cpTx = Math.floor(map.checkpointPos.x / ts);
    const cpTy = Math.floor(map.checkpointPos.y / ts);
    assert.ok(
      reachable.has(`${cpTx},${cpTy}`),
      `Map ${map.id} checkpoint (${cpTx},${cpTy}) must be reachable from defaultSpawn`
    );

    // Every interactable must have a reachable walkable tile within interaction range (<= 96px)
    for (const item of map.interactables) {
      let canReach = false;
      for (const key of reachable) {
        const [tx, ty] = key.split(',').map(Number);
        const wx = tx * ts + ts / 2;
        const wy = ty * ts + ts / 2;
        if (Math.hypot(wx - item.x, wy - item.y) <= 92) {
          canReach = true;
          break;
        }
      }
      assert.ok(
        canReach,
        `Map ${map.id} interactable "${item.id}" at (${item.x},${item.y}) must be reachable`
      );
    }

    // Every portal trigger box must overlap at least one reachable walkable tile
    for (const portal of map.portals) {
      let portalReachable = false;
      for (const key of reachable) {
        const [tx, ty] = key.split(',').map(Number);
        const wx = tx * ts + ts / 2;
        const wy = ty * ts + ts / 2;
        if (
          Math.abs(wx - portal.x) < portal.width * 0.5 &&
          Math.abs(wy - portal.y) < portal.height * 0.5
        ) {
          portalReachable = true;
          break;
        }
      }
      assert.ok(
        portalReachable,
        `Map ${map.id} portal "${portal.id}" must be reachable by walking`
      );
    }

    // Every enemy spawn must sit on a reachable walkable tile
    for (const enemy of map.enemySpawns) {
      const etx = Math.floor(enemy.x / ts);
      const ety = Math.floor(enemy.y / ts);
      assert.ok(
        reachable.has(`${etx},${ety}`),
        `Map ${map.id} enemy "${enemy.id}" at (${etx},${ety}) must spawn on reachable floor`
      );
    }
  }
});

test('portal transitions land safely outside return triggers and all 34 maps form a strongly connected graph', () => {
  const allMapIds = Object.keys(GAME_MAPS) as MapId[];
  assert.equal(allMapIds.length, 34);

  // Verify landing coordinates are walkable and do not immediately re-trigger destination portals
  for (const map of Object.values(GAME_MAPS)) {
    for (const portal of map.portals) {
      const dest = GAME_MAPS[portal.targetMap];
      assert.ok(dest, `Portal ${portal.id} targets missing map ${portal.targetMap}`);
      const tx = Math.floor(portal.targetX / dest.tileSize);
      const ty = Math.floor(portal.targetY / dest.tileSize);
      assert.equal(
        isTileSolid(dest, tx, ty),
        false,
        `Portal ${portal.id} landing (${tx},${ty}) in ${dest.id} must be walkable`
      );

      for (const destPortal of dest.portals) {
        const overlapsReturn =
          Math.abs(portal.targetX - destPortal.x) < destPortal.width * 0.5 &&
          Math.abs(portal.targetY - destPortal.y) < destPortal.height * 0.5;
        assert.equal(
          overlapsReturn,
          false,
          `Portal ${portal.id} landing in ${dest.id} must not overlap return portal ${destPortal.id}`
        );
      }
    }
  }

  // Forward reachability from hawkins
  const visitedForward = new Set<MapId>(['hawkins']);
  const q: MapId[] = ['hawkins'];
  while (q.length > 0) {
    const cur = q.shift()!;
    for (const p of GAME_MAPS[cur].portals) {
      if (!visitedForward.has(p.targetMap)) {
        visitedForward.add(p.targetMap);
        q.push(p.targetMap);
      }
    }
  }
  assert.equal(visitedForward.size, allMapIds.length, 'Every map must be reachable from hawkins');

  // Return reachability back to hawkins from every map (zero trap maps)
  for (const startId of allMapIds) {
    const seen = new Set<MapId>([startId]);
    const queue: MapId[] = [startId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const p of GAME_MAPS[cur].portals) {
        if (!seen.has(p.targetMap)) {
          seen.add(p.targetMap);
          queue.push(p.targetMap);
        }
      }
    }
    assert.ok(seen.has('hawkins'), `Player must be able to return to hawkins from ${startId}`);
  }

  // World map graph matches all 34 maps
  assert.equal(WORLD_MAP_NODES.length, 34);
  for (const node of WORLD_MAP_NODES) {
    assert.ok(GAME_MAPS[node.id], `World map node ${node.id} must exist in GAME_MAPS`);
    for (const conn of node.connections) {
      assert.ok(GAME_MAPS[conn], `Connection ${conn} from ${node.id} must exist`);
    }
  }
});

test('all story references (dialogues, lore documents, items, puzzles, portal flags) are valid and resolvable', () => {
  const obtainableFlags = new Set<string>([
    'school_lock_solved',
    'creel_clock_solved',
    'lab_terminal_solved',
    'byers_lights_solved',
    'arcade_cipher_solved',
    'bunker_reactor_solved',
    'creel_attic_chimes_solved',
    'alpha_demogorgon_defeated',
    'crimson_demogorgon_defeated',
    'henry_echo_defeated',
    'vecna_defeated',
    'boss_quarry_warden_defeated',
    'boss_steelworks_forge_defeated',
    'boss_dam_alpha_defeated',
    'boss_lab_echo_defeated',
    'boss_heart_vecna_defeated',
  ]);
  for (const dlg of Object.values(DIALOGUES)) {
    if (dlg.onCompleteFlag) obtainableFlags.add(dlg.onCompleteFlag);
    if (dlg.grantItemId) {
      assert.ok(ITEM_CATALOG[dlg.grantItemId], `Dialogue ${dlg.id} references missing item`);
    }
    if (dlg.grantDocumentId) {
      assert.ok(LORE_DOCUMENTS[dlg.grantDocumentId], `Dialogue ${dlg.id} references missing doc`);
    }
  }

  for (const map of Object.values(GAME_MAPS)) {
    for (const item of map.interactables) {
      if (item.flagToSet) obtainableFlags.add(item.flagToSet);
      if (item.dialogueId) {
        assert.ok(DIALOGUES[item.dialogueId], `Interactable ${item.id} references missing dialogue`);
      }
      if (item.documentId) {
        assert.ok(
          LORE_DOCUMENTS[item.documentId],
          `Interactable ${item.id} references missing document`
        );
      }
      if (item.itemId) {
        assert.ok(ITEM_CATALOG[item.itemId], `Interactable ${item.id} references missing item`);
      }
      if (item.puzzleId) {
        const validSolutions: Record<string, string[]> = {
          school_lock: ['RED', 'BLUE', 'RED'],
          creel_clock: ['3', '6', '9', '12'],
          lab_terminal: ['0', '0', '1', '1'],
          byers_lights: ['R', 'U', 'N'],
          arcade_cipher: ['UP', 'RIGHT', 'DOWN', 'LEFT'],
          bunker_reactor: ['A', 'C', 'B', 'D'],
          creel_attic_chimes: ['12', '9', '6', '3'],
        };
        assert.equal(
          validatePuzzleAnswer(item.puzzleId, validSolutions[item.puzzleId]),
          true,
          `Puzzle ${item.puzzleId} must have a working solution`
        );
      }
    }

    for (const portal of map.portals) {
      if (portal.requiredFlag) {
        assert.ok(
          obtainableFlags.has(portal.requiredFlag),
          `Portal ${portal.id} requires unobtainable flag "${portal.requiredFlag}"`
        );
      }
    }
  }
});

test('full 7-chapter campaign progresses cleanly from intro to Vecna victory without softlocks', () => {
  const save = createNewSaveData('eleven');

  // Chapter 1
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    1
  );

  // Complete Robin intro -> Chapter 2
  save.flags.met_robin = true;
  save.collectedDocuments.push('doc_hawkins_post');
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    2
  );

  // School investigation & lock -> Chapter 3
  save.collectedDocuments.push('doc_counselor_notes');
  assert.equal(validatePuzzleAnswer('school_lock', ['RED', 'BLUE', 'RED']), true);
  save.solvedPuzzles.push('school_lock');
  save.flags.school_lock_solved = true;
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    3
  );

  // Creel House diary & clock -> Chapter 4
  save.collectedDocuments.push('doc_creel_diary');
  assert.equal(validatePuzzleAnswer('creel_clock', ['3', '6', '9', '12']), true);
  save.solvedPuzzles.push('creel_clock');
  save.flags.creel_clock_solved = true;
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    4
  );

  // Lab Hopper + NINA Terminal -> Chapter 5
  save.flags.met_hopper = true;
  assert.equal(validatePuzzleAnswer('lab_terminal', ['0', '0', '1', '1']), true);
  save.solvedPuzzles.push('lab_terminal');
  save.flags.lab_terminal_solved = true;
  save.inventory = addItemToInventory(save.inventory, 'lab_keycard', 1);
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    5
  );

  // Underground Alpha Demogorgon -> Chapter 6
  save.defeatedBosses.push('alpha_demogorgon');
  save.flags.alpha_demogorgon_defeated = true;
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    6
  );

  // Upside Down 3 Psychic Anchors -> Chapter 7
  save.flags.anchor_1 = true;
  save.flags.anchor_2 = true;
  save.flags.anchor_3 = true;
  assert.equal(
    getActiveObjectiveText(save.flags, save.solvedPuzzles, save.defeatedBosses, save.collectedDocuments)
      .chapter,
    7
  );

  // Vecna defeated -> Act II opens (chapter 8, hospital)
  save.defeatedBosses.push('vecna');
  save.flags.vecna_defeated = true;
  const finalObj = getActiveObjectiveText(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments
  );
  assert.equal(finalObj.chapter, 8);
  assert.match(finalObj.text, /Hospital/i);

  const mainQuests = buildQuests(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments
  ).filter((q) => q.type === 'main');
  assert.equal(mainQuests.length, 14);
  for (const q of mainQuests.filter((q) => q.chapter <= 7)) {
    assert.ok(
      q.objectives.every((o) => o.completed),
      `Main quest ${q.id} should be complete at end of campaign`
    );
  }
});

test('save parser rejects invalid map IDs and safely recovers wall-clipped or malformed payloads', () => {
  // Invalid map ID must be rejected instead of crashing engine initialization
  const unknownMapPayload = JSON.stringify({
    activeCharacter: 'eleven',
    currentMap: 'nonexistent_dimension',
    playerX: 500,
    playerY: 500,
  });
  assert.equal(parseSaveData(unknownMapPayload), null);

  // Non-finite coordinates must be rejected
  assert.equal(
    parseSaveData(
      JSON.stringify({
        activeCharacter: 'eleven',
        currentMap: 'hawkins',
        playerX: null,
        playerY: 500,
      })
    ),
    null
  );

  // Coordinates stuck inside a solid border wall recover safely to map defaultSpawn
  const wallClipped = parseSaveData(
    JSON.stringify({
      activeCharacter: 'steve',
      currentMap: 'hawkins',
      playerX: 4,
      playerY: 4,
      chapter: 99,
      playerHp: -50,
      discoveredMaps: ['hawkins', 'invalid_map_xyz', 'forest'],
      inventory: [
        { id: 'eggo', name: 'Waffles Eggo', category: 'consumable', quantity: 2, description: '' },
        { id: 'broken', quantity: -3 },
      ],
    })
  );
  assert.ok(wallClipped);
  assert.equal(wallClipped.playerX, GAME_MAPS.hawkins.defaultSpawn.x);
  assert.equal(wallClipped.playerY, GAME_MAPS.hawkins.defaultSpawn.y);
  assert.equal(wallClipped.chapter, 7);
  assert.equal(wallClipped.playerHp, 1);
  assert.deepEqual(wallClipped.discoveredMaps, ['hawkins', 'forest']);
  assert.equal(wallClipped.inventory.length, 1);
});

test('switching among all 6 playable characters preserves independent progression across save round-trips', () => {
  const save = createNewSaveData('eleven');
  const leveledEleven = applyXpGain(save.characterProgress.eleven, 240).next;
  const skilledEleven = unlockSkillNode('eleven', leveledEleven, 'el_mind_1').next;
  save.characterProgress.eleven = skilledEleven;

  // Switch to Dustin and level him too
  save.activeCharacter = 'dustin';
  save.characterProgress.dustin = applyXpGain(save.characterProgress.dustin, 150).next;

  const restored = parseSaveData(serializeSaveData(save));
  assert.ok(restored);
  assert.equal(restored.activeCharacter, 'dustin');
  assert.equal(restored.characterProgress.eleven.level, skilledEleven.level);
  assert.equal(restored.characterProgress.eleven.unlockedSkills.el_mind_1, 1);
  assert.ok(restored.characterProgress.dustin.level >= 2);

  for (const cid of CHARACTER_ORDER) {
    const stats = computeCharacterStats(cid, restored.characterProgress[cid], restored.inventory);
    assert.ok(stats.maxHp > 0 && stats.attack > 0 && stats.speed > 0);
  }
});

test('computeObjectiveGuidance guides players across all 7 chapters both on-map and cross-map via BFS', () => {
  const save = createNewSaveData('eleven');

  // Cap 1: On hawkins -> points straight to Robin Buckley
  const g1 = computeObjectiveGuidance(save);
  assert.equal(g1.chapter, 1);
  assert.equal(g1.targetMap, 'hawkins');
  assert.ok(g1.targetWorldPos, 'Chapter 1 should provide exact world coordinates for Robin');
  assert.equal(g1.routeHint, null);

  // Cap 2: Still in hawkins after talking to Robin -> BFS points to school portal
  save.flags.met_robin = true;
  const g2FromHawkins = computeObjectiveGuidance(save);
  assert.equal(g2FromHawkins.chapter, 2);
  assert.equal(g2FromHawkins.targetMap, 'school');
  assert.ok(g2FromHawkins.targetWorldPos);
  assert.match(g2FromHawkins.routeHint || '', /Hawkins High School/i);

  // Cap 2: Once inside school -> points to counselor notes, then frequency lock
  save.currentMap = 'school';
  const g2InSchool = computeObjectiveGuidance(save);
  assert.equal(g2InSchool.routeHint, null);
  assert.ok(g2InSchool.targetWorldPos);

  // Cap 3: School solved -> from school routes back through hawkins toward Creel House
  save.collectedDocuments.push('doc_counselor_notes');
  save.solvedPuzzles.push('school_lock');
  save.flags.school_lock_solved = true;
  const g3FromSchool = computeObjectiveGuidance(save);
  assert.equal(g3FromSchool.chapter, 3);
  assert.equal(g3FromSchool.targetMap, 'creel_house');
  assert.ok(g3FromSchool.targetWorldPos);
  assert.ok(g3FromSchool.routeHint);

  // Cap 5: Underground Alpha Demogorgon -> from lab routes to underground
  save.collectedDocuments.push('doc_creel_diary', 'doc_nina_dossier');
  save.solvedPuzzles.push('creel_clock', 'lab_terminal');
  save.flags.creel_clock_solved = true;
  save.flags.met_hopper = true;
  save.flags.lab_terminal_solved = true;
  save.currentMap = 'lab';
  const g5 = computeObjectiveGuidance(save);
  assert.equal(g5.chapter, 5);
  assert.equal(g5.targetMap, 'underground');
  assert.ok(g5.targetWorldPos);
  assert.ok(g5.routeHint);

  // Cap 6 & 7: Inside Upside Down -> guides to psychic anchors and finally Vecna
  save.defeatedBosses.push('alpha_demogorgon');
  save.flags.alpha_demogorgon_defeated = true;
  save.currentMap = 'upside_down';
  const g6 = computeObjectiveGuidance(save);
  assert.equal(g6.chapter, 6);
  assert.equal(g6.targetMap, 'upside_down');
  assert.ok(g6.targetWorldPos);

  save.flags.anchor_1 = true;
  save.flags.anchor_2 = true;
  save.flags.anchor_3 = true;
  const g7 = computeObjectiveGuidance(save);
  assert.equal(g7.chapter, 7);
  assert.equal(g7.targetMap, 'upside_down');
  assert.ok(g7.targetWorldPos);
});

test('Cemetery Upside Down rift is gated by alpha_demogorgon_defeated and enemies keep safe clearance from spawns and portal landings', () => {
  const cemPortal = GAME_MAPS.cemetery.portals.find((p) => p.id === 'p_cem_upsidedown');
  assert.ok(cemPortal);
  assert.equal(cemPortal.requiredFlag, 'alpha_demogorgon_defeated');

  const MIN_SAFE_DIST = 135;

  // Gather incoming portal landing coordinates per map
  const landingsByMap = new Map<MapId, Array<{ label: string; x: number; y: number }>>();
  for (const map of Object.values(GAME_MAPS)) {
    landingsByMap.set(map.id, [
      { label: 'defaultSpawn', x: map.defaultSpawn.x, y: map.defaultSpawn.y },
      { label: 'checkpointPos', x: map.checkpointPos.x, y: map.checkpointPos.y },
    ]);
  }
  for (const map of Object.values(GAME_MAPS)) {
    for (const portal of map.portals) {
      landingsByMap.get(portal.targetMap)?.push({
        label: `portal:${portal.id}`,
        x: portal.targetX,
        y: portal.targetY,
      });
    }
  }

  for (const map of Object.values(GAME_MAPS)) {
    const safePoints = landingsByMap.get(map.id) || [];
    for (const enemy of map.enemySpawns) {
      for (const sp of safePoints) {
        const dist = Math.hypot(enemy.x - sp.x, enemy.y - sp.y);
        assert.ok(
          dist >= MIN_SAFE_DIST,
          `Map ${map.id} enemy "${enemy.id}" spawns too close (${Math.round(dist)}px < ${MIN_SAFE_DIST}px) to ${sp.label}`
        );
      }
    }
  }
});

test('all 34 maps satisfy player/boss circle collision clearance and incoming portal BFS connectivity', () => {
  const enemyRadiusByKind: Record<string, number> = {
    demodog: 16,
    demobat: 15,
    thrall: 16,
    mind_vine: 18,
    demogorgon: 22,
    alpha_demogorgon: 28,
    vecna: 30,
    mist_hound: 16,
    bunker_sentry: 16,
    spore_spider: 17,
    crimson_demogorgon: 26,
    henry_echo: 24,
  };

  for (const map of Object.values(GAME_MAPS)) {
    const ts = map.tileSize;
    const spawnTx = Math.floor(map.defaultSpawn.x / ts);
    const spawnTy = Math.floor(map.defaultSpawn.y / ts);
    const reachable = computeReachableTiles(map, spawnTx, spawnTy);

    // Player spawn and checkpoint must not collide with solid tiles at player radius (13px)
    const spawnMove = resolveCircleTileMovement(map, map.defaultSpawn.x, map.defaultSpawn.y, 0, 0, 13);
    assert.equal(spawnMove.collidedX, false, `${map.id} defaultSpawn overlaps solid tile`);
    assert.equal(spawnMove.collidedY, false, `${map.id} defaultSpawn overlaps solid tile`);

    const cpMove = resolveCircleTileMovement(map, map.checkpointPos.x, map.checkpointPos.y, 0, 0, 13);
    assert.equal(cpMove.collidedX, false, `${map.id} checkpointPos overlaps solid tile`);
    assert.equal(cpMove.collidedY, false, `${map.id} checkpointPos overlaps solid tile`);

    // Every enemy/boss spawn must clear solid tiles at its real collision radius
    for (const enemy of map.enemySpawns) {
      const r = enemyRadiusByKind[enemy.kind] ?? 16;
      const emv = resolveCircleTileMovement(map, enemy.x, enemy.y, 0, 0, r);
      assert.equal(emv.collidedX, false, `${map.id} enemy ${enemy.id} clips solid tile (r=${r})`);
      assert.equal(emv.collidedY, false, `${map.id} enemy ${enemy.id} clips solid tile (r=${r})`);
    }

    // Every incoming portal targeting this map must land inside the main BFS connected component
    for (const srcMap of Object.values(GAME_MAPS)) {
      for (const portal of srcMap.portals) {
        if (portal.targetMap !== map.id) continue;
        const ltx = Math.floor(portal.targetX / ts);
        const lty = Math.floor(portal.targetY / ts);
        assert.ok(
          reachable.has(`${ltx},${lty}`),
          `Portal ${portal.id} landing (${ltx},${lty}) in ${map.id} must connect to defaultSpawn`
        );
        const lmv = resolveCircleTileMovement(map, portal.targetX, portal.targetY, 0, 0, 13);
        assert.equal(lmv.collidedX, false, `Portal ${portal.id} landing clips solid tile`);
        assert.equal(lmv.collidedY, false, `Portal ${portal.id} landing clips solid tile`);
      }
    }
  }
});

test('every lore document, dialogue, catalog item, and both side quests are obtainable in the campaign', () => {
  const obtainableDocs = new Set<string>();
  const attachedDialogues = new Set<string>();
  const obtainableItems = new Set<string>(createInitialInventory().map((i) => i.id));
  // Puzzle & dynamic rift rewards granted in App.tsx / engine.ts
  obtainableItems.add('walkman_tape');
  obtainableItems.add('lab_keycard');
  obtainableItems.add('dimension_shard');

  // Etapa 2-5 acquisition channels: Workshop crafting recipes, side quests, hunting contracts, and enemy drops
  for (const recipe of CRAFTING_RECIPES) {
    obtainableItems.add(recipe.outputItemId);
  }
  for (const sq of SIDE_QUESTS) {
    for (const r of sq.reward.items) {
      obtainableItems.add(r.itemId);
    }
  }
  for (const ct of HUNTING_CONTRACTS) {
    for (const r of ct.reward.items) {
      obtainableItems.add(r.itemId);
    }
  }
  const allEnemyKinds: EnemyKind[] = [
    'demodog',
    'demobat',
    'thrall',
    'mind_vine',
    'demogorgon',
    'alpha_demogorgon',
    'vecna',
    'mist_hound',
    'bunker_sentry',
    'spore_spider',
    'crimson_demogorgon',
    'henry_echo',
  ];
  for (const kind of allEnemyKinds) {
    for (const roll of [0.1, 0.55, 0.9]) {
      for (const drop of computeEnemyMaterialDrop(
        kind,
        kind === 'alpha_demogorgon' ||
          kind === 'vecna' ||
          kind === 'crimson_demogorgon' ||
          kind === 'henry_echo',
        roll
      )) {
        obtainableItems.add(drop.itemId);
      }
    }
  }

  for (const map of Object.values(GAME_MAPS)) {
    for (const item of map.interactables) {
      if (item.documentId) obtainableDocs.add(item.documentId);
      if (item.dialogueId) {
        attachedDialogues.add(item.dialogueId);
        const dlg = DIALOGUES[item.dialogueId];
        if (dlg?.grantDocumentId) obtainableDocs.add(dlg.grantDocumentId);
        if (dlg?.grantItemId) obtainableItems.add(dlg.grantItemId);
      }
      if (item.itemId) obtainableItems.add(item.itemId);
    }
  }

  for (const docId of Object.keys(LORE_DOCUMENTS)) {
    assert.ok(obtainableDocs.has(docId), `Lore document "${docId}" is not obtainable on any map or dialogue`);
  }
  for (const dlgId of Object.keys(DIALOGUES)) {
    assert.ok(attachedDialogues.has(dlgId), `Dialogue "${dlgId}" is not attached to any map interactable`);
  }
  for (const itemId of Object.keys(ITEM_CATALOG)) {
    assert.ok(obtainableItems.has(itemId), `Catalog item "${itemId}" is never obtainable in campaign`);
  }

  // Verify both side quests complete cleanly
  const sideQuests = buildQuests(
    { met_eddie: true, met_joyce_cemetery: true },
    [],
    [],
    ['doc_eddie_note']
  ).filter((q) => q.type === 'side');
  assert.equal(sideQuests.length, 2);
  for (const sq of sideQuests) {
    assert.ok(sq.objectives.every((o) => o.completed), `Side quest ${sq.id} should be completable`);
  }
});

test('all 6 playable characters unlock all 3 skills and benefit from all 3 campaign equipment items', () => {
  let inv = createInitialInventory();
  inv = addItemToInventory(inv, 'spiked_bat_plus', 1);
  inv = addItemToInventory(inv, 'creel_compass', 1);
  inv = addItemToInventory(inv, 'eddie_pick', 1);

  for (const cid of CHARACTER_ORDER) {
    const save = createNewSaveData(cid);
    const baseStats = computeCharacterStats(cid, save.characterProgress[cid], inv);

    // Equip weapon + compass accessory
    const equippedProg = {
      ...save.characterProgress[cid],
      equippedWeapon: ITEM_CATALOG.spiked_bat_plus.name,
      equippedAccessory: ITEM_CATALOG.creel_compass.name,
    };
    const equippedStats = computeCharacterStats(cid, equippedProg, inv);
    assert.equal(equippedStats.attack, baseStats.attack + 8);
    assert.equal(equippedStats.defense, baseStats.defense + 5);
    assert.equal(equippedStats.speed, baseStats.speed + 14);

    // Swap accessory to Eddie's Pick
    const pickProg = {
      ...equippedProg,
      equippedAccessory: ITEM_CATALOG.eddie_pick.name,
    };
    const pickStats = computeCharacterStats(cid, pickProg, inv);
    assert.equal(pickStats.attack, baseStats.attack + 8 + 6);
    assert.equal(pickStats.speed, baseStats.speed + 10);

    // Unlock every Tier 1 skill to rank 2, then unlock every Tier 2 capstone skill
    let prog = applyXpGain(save.characterProgress[cid], 25000).next;
    assert.ok(prog.skillPoints >= 9, `${cid} should earn >= 9 skill points`);
    const tier1Skills = CHARACTERS[cid].skills.filter((s) => (s.tier || 1) === 1);
    const tier2Skills = CHARACTERS[cid].skills.filter((s) => s.tier === 2);
    for (const skill of tier1Skills) {
      for (let r = 0; r < 2; r++) {
        const res = unlockSkillNode(cid, prog, skill.id);
        assert.equal(res.success, true, `${cid} should unlock Tier 1 skill ${skill.id}`);
        prog = res.next;
      }
    }
    for (const skill of tier2Skills) {
      const res = unlockSkillNode(cid, prog, skill.id);
      assert.equal(res.success, true, `${cid} should unlock Tier 2 skill ${skill.id}`);
      prog = res.next;
    }
    const skilledStats = computeCharacterStats(cid, prog, inv);
    assert.ok(
      skilledStats.maxHp >= baseStats.maxHp &&
        skilledStats.attack >= baseStats.attack &&
        skilledStats.specialCooldown <= baseStats.specialCooldown
    );
  }
});

test('legacy save migration rehydrates stripped items, reconciles puzzle/boss flags, and avoids softlocks', () => {
  const nancySkill = CHARACTERS.nancy.skills[0];
  const legacyPayload = JSON.stringify({
    version: 0,
    activeCharacter: 'nancy',
    currentMap: 'lab',
    playerX: 15 * 48,
    playerY: 12 * 48,
    playerHp: 90,
    playerEnergy: 50,
    chapter: 2,
    flags: {
      met_robin: true,
      alpha_demogorgon_defeated: true,
    },
    solvedPuzzles: ['lab_terminal', 'lab_terminal', 'unknown_legacy_puzzle'],
    defeatedBosses: [],
    collectedDocuments: ['doc_nina_dossier', 'doc_nina_dossier'],
    characterProgress: {
      nancy: {
        level: 4,
        xp: 25,
        xpToNext: 180,
        skillPoints: 2,
        unlockedSkills: { [nancySkill.id]: 99, nonexistent_skill: 3 },
      },
    },
    inventory: [
      { id: 'eggo', name: 'Waffles Eggo', category: 'consumable', quantity: 2, description: '' },
      { id: 'eggo', name: 'Waffles Eggo', category: 'consumable', quantity: 1, description: '' },
      { id: 'spiked_bat_plus', name: 'Taco Reforçado de Eddie', category: 'equipment', quantity: 1, description: '' },
    ],
  });

  const migrated = parseSaveData(legacyPayload);
  assert.ok(migrated);
  // Bidirectional puzzle <-> flag sync prevents Lab elevator softlock
  assert.equal(migrated.flags.lab_terminal_solved, true);
  assert.deepEqual(migrated.solvedPuzzles, ['lab_terminal']);
  assert.ok(migrated.inventory.some((i) => i.id === 'lab_keycard'));

  // Bidirectional boss <-> flag sync prevents Cemetery rift or Alpha Demogorgon respawn desync
  assert.equal(migrated.flags.alpha_demogorgon_defeated, true);
  assert.ok(migrated.defeatedBosses.includes('alpha_demogorgon'));
  assert.equal(migrated.chapter, 6);

  // Stripped legacy inventory items rehydrated with catalog metadata & merged stacks
  const eggo = migrated.inventory.find((i) => i.id === 'eggo');
  assert.ok(eggo);
  assert.equal(eggo.quantity, 3);
  assert.equal(eggo.healHp, 45);
  assert.equal(eggo.healEnergy, 15);
  const bat = migrated.inventory.find((i) => i.id === 'spiked_bat_plus');
  assert.ok(bat);
  assert.equal(bat.slot, 'weapon');
  assert.equal(bat.attackBonus, 8);

  // Out-of-range skill rank clamped and invalid skill ID dropped
  assert.equal(migrated.characterProgress.nancy.unlockedSkills[nancySkill.id], nancySkill.maxRank);
  assert.equal(migrated.characterProgress.nancy.unlockedSkills.nonexistent_skill, undefined);
});

test('out-of-order objectives guide accurately and Vecna victory never regresses chapter or objective', () => {
  // Player skips Robin and School, solves Lab Terminal directly
  const outOfOrder = createNewSaveData('lucas');
  outOfOrder.currentMap = 'lab';
  outOfOrder.solvedPuzzles.push('lab_terminal');
  outOfOrder.flags.lab_terminal_solved = true;
  assert.equal(
    computeCampaignChapter(
      outOfOrder.flags,
      outOfOrder.solvedPuzzles,
      outOfOrder.defeatedBosses,
      outOfOrder.collectedDocuments,
      outOfOrder.chapter
    ),
    5
  );
  // Still guides back toward uncompleted Chapter 1 objective cleanly via unlocked portals
  const gBeforeWin = computeObjectiveGuidance(outOfOrder);
  assert.equal(gBeforeWin.targetMap, 'hawkins');
  assert.ok(gBeforeWin.routeHint);

  // If player goes straight ahead and defeats Vecna out of order, campaign recognizes victory
  outOfOrder.currentMap = 'upside_down';
  outOfOrder.defeatedBosses.push('alpha_demogorgon', 'vecna');
  outOfOrder.flags.alpha_demogorgon_defeated = true;
  outOfOrder.flags.vecna_defeated = true;
  const objAfterWin = getActiveObjectiveText(
    outOfOrder.flags,
    outOfOrder.solvedPuzzles,
    outOfOrder.defeatedBosses,
    outOfOrder.collectedDocuments
  );
  assert.equal(objAfterWin.chapter, 8);
  assert.match(objAfterWin.text, /Hospital/i);
  const gAfterWin = computeObjectiveGuidance(outOfOrder);
  assert.equal(gAfterWin.chapter, 8);
  assert.equal(gAfterWin.targetMap, 'hawkins_hospital');
});

test('canConsumeItemEffectively prevents wasting consumables at full HP and Energy', () => {
  const eggo = { ...ITEM_CATALOG.eggo, quantity: 2 };
  const medkit = { ...ITEM_CATALOG.medkit, quantity: 1 };
  const soda = { ...ITEM_CATALOG.new_coke, quantity: 1 };
  const tape = { ...ITEM_CATALOG.walkman_tape, quantity: 1 };

  assert.equal(canConsumeItemEffectively(eggo, 110, 110, 120, 120, false), false);
  assert.equal(canConsumeItemEffectively(medkit, 110, 110, 50, 120, false), false);
  assert.equal(canConsumeItemEffectively(soda, 50, 110, 120, 120, false), false);
  assert.equal(canConsumeItemEffectively(tape, 110, 110, 120, 120, false), false);

  assert.equal(canConsumeItemEffectively(eggo, 90, 110, 120, 120, false), true);
  assert.equal(canConsumeItemEffectively(medkit, 90, 110, 120, 120, false), true);
  assert.equal(canConsumeItemEffectively(soda, 110, 110, 80, 120, false), true);
  assert.equal(canConsumeItemEffectively(tape, 110, 110, 120, 120, true), true);
});


