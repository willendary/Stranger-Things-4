import { CHARACTERS } from './characters';
import { ITEM_CATALOG, LORE_DOCUMENTS } from './story';
import type {
  CharacterId,
  EnemyKind,
  InventoryItem,
  ItemRarity,
  MapId,
  SaveGameData,
} from './types';

/* -------------------------------------------------------------------------- */
/* 1. PROGRESSION CONSTANTS & RARITY METADATA                                 */
/* -------------------------------------------------------------------------- */
export const MAX_CHARACTER_LEVEL = 30;
export const MAX_GEAR_TIER = 4; // Displays as Nível I -> V

export const GEAR_TIER_ROMAN = ['I', 'II', 'III', 'IV', 'V'] as const;

export const ITEM_RARITY_META: Record<
  ItemRarity,
  { label: string; borderColor: string; textColor: string; badgeBg: string }
> = {
  common: {
    label: 'Comum',
    borderColor: '#3a3242',
    textColor: '#cfc4cf',
    badgeBg: '#1c1824',
  },
  rare: {
    label: 'Raro',
    borderColor: '#2563eb',
    textColor: '#93c5fd',
    badgeBg: '#101d36',
  },
  epic: {
    label: 'Épico',
    borderColor: '#9333ea',
    textColor: '#d8b4fe',
    badgeBg: '#211133',
  },
  legendary: {
    label: 'Lendário',
    borderColor: '#d97706',
    textColor: '#fde68a',
    badgeBg: '#2b1c0b',
  },
};

export function getItemRarity(item: Pick<InventoryItem, 'id' | 'rarity'>): ItemRarity {
  if (item.rarity) return item.rarity;
  const fromCatalog = ITEM_CATALOG[item.id]?.rarity;
  return fromCatalog ?? 'common';
}

/* -------------------------------------------------------------------------- */
/* 2. INVENTORY MATERIAL HELPERS                                              */
/* -------------------------------------------------------------------------- */
export interface MaterialIngredient {
  itemId: string;
  qty: number;
}

export function getInventoryItemQty(inventory: InventoryItem[], itemId: string): number {
  let total = 0;
  for (const item of inventory) {
    if (item.id === itemId && item.quantity > 0) {
      total += item.quantity;
    }
  }
  return total;
}

export function hasIngredients(
  inventory: InventoryItem[],
  ingredients: ReadonlyArray<MaterialIngredient>
): boolean {
  for (const req of ingredients) {
    if (getInventoryItemQty(inventory, req.itemId) < req.qty) {
      return false;
    }
  }
  return true;
}

export function consumeIngredients(
  inventory: InventoryItem[],
  ingredients: ReadonlyArray<MaterialIngredient>
): InventoryItem[] {
  const toDeduct = new Map<string, number>();
  for (const req of ingredients) {
    toDeduct.set(req.itemId, (toDeduct.get(req.itemId) || 0) + req.qty);
  }
  return inventory
    .map((item) => {
      const deduct = toDeduct.get(item.id) || 0;
      if (deduct <= 0) return item;
      const nextQty = item.quantity - deduct;
      toDeduct.set(item.id, Math.max(0, deduct - item.quantity));
      return { ...item, quantity: nextQty };
    })
    .filter((item) => item.quantity > 0);
}

export function addCatalogItem(
  inventory: InventoryItem[],
  itemId: string,
  qty = 1
): InventoryItem[] {
  const catalogEntry = ITEM_CATALOG[itemId];
  if (!catalogEntry || qty <= 0) return inventory;
  const existing = inventory.find((i) => i.id === itemId);
  if (existing) {
    return inventory.map((i) =>
      i.id === itemId ? { ...i, quantity: Math.min(999, i.quantity + qty) } : i
    );
  }
  return [...inventory, { ...catalogEntry, quantity: Math.min(999, qty) }];
}

/* -------------------------------------------------------------------------- */
/* 3. CRAFTING BENCH (OFICINA DE HAWKINS)                                     */
/* -------------------------------------------------------------------------- */
export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  outputQty: number;
  category: 'consumable' | 'equipment';
  summary: string;
  ingredients: MaterialIngredient[];
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_medkit',
    outputItemId: 'medkit',
    outputQty: 1,
    category: 'consumable',
    summary: 'Kit médico reforçado para recuperar 85 de Vida no campo.',
    ingredients: [
      { itemId: 'scrap_metal', qty: 2 },
      { itemId: 'alkaline_battery', qty: 1 },
    ],
  },
  {
    id: 'craft_walkman_tape',
    outputItemId: 'walkman_tape',
    outputQty: 1,
    category: 'consumable',
    summary: 'Grava fita protetora que cura Vida/Energia e quebra o transe de Vecna.',
    ingredients: [
      { itemId: 'magnetic_tape', qty: 1 },
      { itemId: 'alkaline_battery', qty: 1 },
    ],
  },
  {
    id: 'craft_starcourt_ration',
    outputItemId: 'starcourt_ration',
    outputQty: 1,
    category: 'consumable',
    summary: 'Ração tática de alta densidade (+115 Vida, +35 Energia).',
    ingredients: [
      { itemId: 'scrap_metal', qty: 2 },
      { itemId: 'upside_spore', qty: 1 },
    ],
  },
  {
    id: 'craft_psychic_ampoule',
    outputItemId: 'psychic_ampoule',
    outputQty: 1,
    category: 'consumable',
    summary: 'Composto psíquico NINA (+75 Vida, +95 Energia).',
    ingredients: [
      { itemId: 'alkaline_battery', qty: 2 },
      { itemId: 'upside_spore', qty: 2 },
    ],
  },
  {
    id: 'craft_cerebro_amp',
    outputItemId: 'cerebro_amp',
    outputQty: 1,
    category: 'equipment',
    summary: 'Acessório Raro: +7 ATK, +22 Energia e +10 Velocidade.',
    ingredients: [
      { itemId: 'scrap_metal', qty: 3 },
      { itemId: 'alkaline_battery', qty: 2 },
      { itemId: 'magnetic_tape', qty: 1 },
    ],
  },
  {
    id: 'craft_nail_bat_mk2',
    outputItemId: 'nail_bat_mk2',
    outputQty: 1,
    category: 'equipment',
    summary: 'Arma Épica: +13 ATK e +5% Crítico.',
    ingredients: [
      { itemId: 'scrap_metal', qty: 4 },
      { itemId: 'alkaline_battery', qty: 3 },
      { itemId: 'upside_spore', qty: 2 },
    ],
  },
  {
    id: 'craft_hellfire_jacket',
    outputItemId: 'hellfire_jacket',
    outputQty: 1,
    category: 'equipment',
    summary: 'Acessório Épico: +10 DEF, +35 Vida e +6 ATK.',
    ingredients: [
      { itemId: 'scrap_metal', qty: 4 },
      { itemId: 'magnetic_tape', qty: 2 },
      { itemId: 'upside_spore', qty: 2 },
    ],
  },
  {
    id: 'craft_nina_visor',
    outputItemId: 'nina_visor',
    outputQty: 1,
    category: 'equipment',
    summary: 'Arma Épica: +15 ATK, +7% Crítico e +25 Energia.',
    ingredients: [
      { itemId: 'alkaline_battery', qty: 4 },
      { itemId: 'upside_spore', qty: 2 },
      { itemId: 'rift_crystal', qty: 1 },
    ],
  },
  {
    id: 'craft_vecna_ward_charm',
    outputItemId: 'vecna_ward_charm',
    outputQty: 1,
    category: 'equipment',
    summary: 'Acessório Lendário: +12 ATK, +10 DEF, +30 Vida e +16 Velocidade.',
    ingredients: [
      { itemId: 'magnetic_tape', qty: 2 },
      { itemId: 'upside_spore', qty: 3 },
      { itemId: 'rift_crystal', qty: 2 },
    ],
  },
];

export function canCraftRecipe(inventory: InventoryItem[], recipeId: string): boolean {
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!ITEM_CATALOG[recipe.outputItemId]) return false;
  return hasIngredients(inventory, recipe.ingredients);
}

export function craftRecipe(
  inventory: InventoryItem[],
  recipeId: string
): { success: boolean; inventory: InventoryItem[]; craftedItemName?: string } {
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !hasIngredients(inventory, recipe.ingredients)) {
    return { success: false, inventory };
  }
  const outputDef = ITEM_CATALOG[recipe.outputItemId];
  if (!outputDef) return { success: false, inventory };

  const afterConsume = consumeIngredients(inventory, recipe.ingredients);
  const nextInventory = addCatalogItem(afterConsume, recipe.outputItemId, recipe.outputQty);
  return {
    success: true,
    inventory: nextInventory,
    craftedItemName: outputDef.name,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. EQUIPMENT UPGRADE FORGE (NÍVEL I -> V)                                  */
/* -------------------------------------------------------------------------- */
export type GearSlot = 'weapon' | 'armor';

export function getGearUpgradeCost(currentTier: number): MaterialIngredient[] {
  const clamped = Math.max(0, Math.min(MAX_GEAR_TIER, Math.floor(currentTier)));
  if (clamped === 0) {
    return [
      { itemId: 'scrap_metal', qty: 2 },
      { itemId: 'alkaline_battery', qty: 1 },
    ];
  }
  if (clamped === 1) {
    return [
      { itemId: 'scrap_metal', qty: 3 },
      { itemId: 'alkaline_battery', qty: 2 },
    ];
  }
  if (clamped === 2) {
    return [
      { itemId: 'scrap_metal', qty: 4 },
      { itemId: 'upside_spore', qty: 2 },
    ];
  }
  return [
    { itemId: 'upside_spore', qty: 3 },
    { itemId: 'rift_crystal', qty: 1 },
  ];
}

export function getGearUpgradeBonuses(
  weaponTier = 0,
  armorTier = 0
): { attackBonus: number; critBonus: number; maxHpBonus: number; defenseBonus: number } {
  const w = Math.max(0, Math.min(MAX_GEAR_TIER, Math.floor(weaponTier || 0)));
  const a = Math.max(0, Math.min(MAX_GEAR_TIER, Math.floor(armorTier || 0)));
  return {
    attackBonus: w * 4,
    critBonus: Number((w * 0.015).toFixed(4)),
    maxHpBonus: a * 18,
    defenseBonus: a * 2,
  };
}

export function canUpgradeCharacterGear(
  save: SaveGameData,
  charId: CharacterId,
  slot: GearSlot
): boolean {
  const prog = save.characterProgress[charId];
  if (!prog) return false;
  const currentTier = slot === 'weapon' ? prog.weaponTier || 0 : prog.armorTier || 0;
  if (currentTier >= MAX_GEAR_TIER) return false;
  return hasIngredients(save.inventory, getGearUpgradeCost(currentTier));
}

export function upgradeCharacterGear(
  save: SaveGameData,
  charId: CharacterId,
  slot: GearSlot
): { success: boolean; nextSave: SaveGameData; newTier: number } {
  const prog = save.characterProgress[charId];
  if (!prog) return { success: false, nextSave: save, newTier: 0 };
  const currentTier = Math.max(
    0,
    Math.min(MAX_GEAR_TIER, Math.floor((slot === 'weapon' ? prog.weaponTier : prog.armorTier) || 0))
  );
  if (currentTier >= MAX_GEAR_TIER) {
    return { success: false, nextSave: save, newTier: currentTier };
  }
  const cost = getGearUpgradeCost(currentTier);
  if (!hasIngredients(save.inventory, cost)) {
    return { success: false, nextSave: save, newTier: currentTier };
  }

  const nextTier = currentTier + 1;
  const nextInventory = consumeIngredients(save.inventory, cost);
  const nextProg = {
    ...prog,
    weaponTier: slot === 'weapon' ? nextTier : prog.weaponTier || 0,
    armorTier: slot === 'armor' ? nextTier : prog.armorTier || 0,
  };

  return {
    success: true,
    newTier: nextTier,
    nextSave: {
      ...save,
      inventory: nextInventory,
      craftedCount: (save.craftedCount || 0) + 1,
      characterProgress: {
        ...save.characterProgress,
        [charId]: nextProg,
      },
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 5. ENEMY & CHEST MATERIAL DROPS                                            */
/* -------------------------------------------------------------------------- */
export interface MaterialDrop {
  itemId: string;
  qty: number;
}

export function computeEnemyMaterialDrop(
  enemyKind: EnemyKind,
  isBoss = false,
  roll = Math.random()
): MaterialDrop[] {
  const r = Math.max(0, Math.min(0.9999, roll));

  if (isBoss || enemyKind === 'alpha_demogorgon' || enemyKind === 'vecna') {
    return [
      { itemId: 'rift_crystal', qty: enemyKind === 'vecna' ? 2 : 1 },
      { itemId: 'upside_spore', qty: 2 },
    ];
  }

  if (enemyKind === 'demogorgon') {
    return r < 0.55
      ? [
          { itemId: 'rift_crystal', qty: 1 },
          { itemId: 'upside_spore', qty: 1 },
        ]
      : [{ itemId: 'upside_spore', qty: 2 }];
  }

  if (enemyKind === 'thrall') {
    if (r < 0.45) return [{ itemId: 'magnetic_tape', qty: 1 }];
    if (r < 0.8) return [{ itemId: 'alkaline_battery', qty: 1 }];
    return [{ itemId: 'scrap_metal', qty: 1 }];
  }

  if (enemyKind === 'mind_vine') {
    return r < 0.65 ? [{ itemId: 'upside_spore', qty: 1 }] : [{ itemId: 'scrap_metal', qty: 1 }];
  }

  if (enemyKind === 'demobat') {
    if (r < 0.45) return [{ itemId: 'upside_spore', qty: 1 }];
    if (r < 0.8) return [{ itemId: 'alkaline_battery', qty: 1 }];
    return [];
  }

  // demodog
  if (r < 0.5) return [{ itemId: 'scrap_metal', qty: 1 }];
  if (r < 0.82) return [{ itemId: 'alkaline_battery', qty: 1 }];
  return [{ itemId: 'upside_spore', qty: 1 }];
}

/* -------------------------------------------------------------------------- */
/* 6. INVESTIGATION CLUE BOARD (MURAL DE PISTAS)                              */
/* -------------------------------------------------------------------------- */
export interface InvestigationBonus {
  xpMultiplierBonus?: number; // e.g. 0.10 -> +10% XP
  maxEnergyBonus?: number;
  attackBonus?: number;
  critBonus?: number;
  maxHpBonus?: number;
}

export interface InvestigationDefinition {
  id: string;
  title: string;
  subtitle: string;
  requiredDocIds: string[];
  deductionText: string;
  bonusLabel: string;
  rewardXp: number;
  rewardScore: number;
  bonus: InvestigationBonus;
}

export const INVESTIGATIONS: InvestigationDefinition[] = [
  {
    id: 'inv_four_chimes',
    title: 'O Padrão das Quatro Badaladas',
    subtitle: 'Conexão entre o Hawkins Post e as fichas escolares',
    requiredDocIds: ['doc_hawkins_post', 'doc_counselor_notes'],
    deductionText:
      'Os apagões na Rua Principal coincidem exatamente com os surtos psíquicos registrados pela conselheira Kelley: quatro badaladas marcam a abertura de cada fenda.',
    bonusLabel: '+12% de XP em todas as batalhas',
    rewardXp: 140,
    rewardScore: 450,
    bonus: { xpMultiplierBonus: 0.12 },
  },
  {
    id: 'inv_sonic_bridge',
    title: 'A Ponte Sonora Anti-Transe',
    subtitle: 'Cruzamento da carta de Max com a partitura do Hellfire',
    requiredDocIds: ['doc_cemetery_letter', 'doc_eddie_note'],
    deductionText:
      'A melodia favorita cria uma âncora cognitiva contra o transe mental, enquanto amplificadores distorcidos desestabilizam enxames inteiros da colmeia.',
    bonusLabel: '+18 Energia Máxima para toda a equipe',
    rewardXp: 180,
    rewardScore: 600,
    bonus: { maxEnergyBonus: 18 },
  },
  {
    id: 'inv_subject_001',
    title: 'Origem do Sujeito 001',
    subtitle: 'Ligando o diário de 1959 ao dossiê do Projeto NINA',
    requiredDocIds: ['doc_creel_diary', 'doc_nina_dossier'],
    deductionText:
      'Henry Creel não foi vítima da casa em 1959 — ele é o Sujeito 001 do Laboratório de Hawkins, banido por Eleven para o abismo onde moldou Vecna.',
    bonusLabel: '+6 de Ataque permanente para toda a equipe',
    rewardXp: 220,
    rewardScore: 750,
    bonus: { attackBonus: 6 },
  },
  {
    id: 'inv_hivemind_weakness',
    title: 'Fraqueza da Mente Coletiva',
    subtitle: 'Correlação entre os túneis orgânicos e o eco de Vecna',
    requiredDocIds: ['doc_tunnel_log', 'doc_vecna_echo'],
    deductionText:
      'Cada âncora psíquica destruída causa choque simultâneo na rede neural da colmeia, expondo o núcleo de Vecna a golpes críticos concentrados.',
    bonusLabel: '+10% de Crítico e +22 Vida Máxima para toda a equipe',
    rewardXp: 280,
    rewardScore: 1000,
    bonus: { critBonus: 0.1, maxHpBonus: 22 },
  },
];

export interface AggregatedInvestigationBonuses {
  xpMultiplierBonus: number;
  maxEnergyBonus: number;
  attackBonus: number;
  critBonus: number;
  maxHpBonus: number;
}

export function computeInvestigationBonuses(
  solvedInvestigations?: ReadonlyArray<string>
): AggregatedInvestigationBonuses {
  const totals: AggregatedInvestigationBonuses = {
    xpMultiplierBonus: 0,
    maxEnergyBonus: 0,
    attackBonus: 0,
    critBonus: 0,
    maxHpBonus: 0,
  };
  if (!solvedInvestigations || solvedInvestigations.length === 0) return totals;

  const solvedSet = new Set(solvedInvestigations);
  for (const inv of INVESTIGATIONS) {
    if (!solvedSet.has(inv.id)) continue;
    totals.xpMultiplierBonus += inv.bonus.xpMultiplierBonus || 0;
    totals.maxEnergyBonus += inv.bonus.maxEnergyBonus || 0;
    totals.attackBonus += inv.bonus.attackBonus || 0;
    totals.critBonus += inv.bonus.critBonus || 0;
    totals.maxHpBonus += inv.bonus.maxHpBonus || 0;
  }
  return totals;
}

export interface InvestigationStatus {
  definition: InvestigationDefinition;
  foundDocIds: string[];
  missingDocTitles: string[];
  readyToSolve: boolean;
  solved: boolean;
}

export function evaluateInvestigations(save: SaveGameData): InvestigationStatus[] {
  const collected = new Set(save.collectedDocuments);
  const solved = new Set(save.solvedInvestigations || []);

  return INVESTIGATIONS.map((definition) => {
    const foundDocIds = definition.requiredDocIds.filter((id) => collected.has(id));
    const missingDocTitles = definition.requiredDocIds
      .filter((id) => !collected.has(id))
      .map((id) => LORE_DOCUMENTS[id]?.title || id);
    const isSolved = solved.has(definition.id);
    const readyToSolve = !isSolved && foundDocIds.length === definition.requiredDocIds.length;
    return {
      definition,
      foundDocIds,
      missingDocTitles,
      readyToSolve,
      solved: isSolved,
    };
  });
}

export function solveInvestigation(
  save: SaveGameData,
  investigationId: string
): {
  success: boolean;
  nextSave: SaveGameData;
  rewardXp: number;
  definition?: InvestigationDefinition;
} {
  const statuses = evaluateInvestigations(save);
  const target = statuses.find((s) => s.definition.id === investigationId);
  if (!target || !target.readyToSolve) {
    return { success: false, nextSave: save, rewardXp: 0 };
  }

  const prevSolved = save.solvedInvestigations || [];
  const nextScore = save.stats.score + target.definition.rewardScore;

  return {
    success: true,
    rewardXp: target.definition.rewardXp,
    definition: target.definition,
    nextSave: {
      ...save,
      solvedInvestigations: [...prevSolved, investigationId],
      stats: {
        ...save.stats,
        score: nextScore,
        bestScore: Math.max(save.stats.bestScore, nextScore),
      },
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 7. SIDE QUESTS SYSTEM (MISSÕES SECUNDÁRIAS RECOMPENSÁVEIS)                 */
/* -------------------------------------------------------------------------- */
export interface SideQuestReward {
  xp: number;
  score: number;
  items: MaterialIngredient[];
}

export interface SideQuestDefinition {
  id: string;
  title: string;
  regionLabel: string;
  targetMap: MapId;
  summary: string;
  reward: SideQuestReward;
  getProgress: (save: SaveGameData) => { current: number; target: number; stepLabel: string };
}

function getMaxCharacterLevel(save: SaveGameData): number {
  let maxLv = 1;
  for (const cid of Object.keys(CHARACTERS) as CharacterId[]) {
    const lv = save.characterProgress[cid]?.level || 1;
    if (lv > maxLv) maxLv = lv;
  }
  return maxLv;
}

function getHighestGearTier(save: SaveGameData): number {
  let maxTier = 0;
  for (const cid of Object.keys(CHARACTERS) as CharacterId[]) {
    const p = save.characterProgress[cid];
    if (!p) continue;
    maxTier = Math.max(maxTier, p.weaponTier || 0, p.armorTier || 0);
  }
  return maxTier;
}

export const SIDE_QUESTS: SideQuestDefinition[] = [
  {
    id: 'sq_workshop_intro',
    title: 'Bancada do Dustin',
    regionLabel: 'Oficina de Hawkins',
    targetMap: 'hawkins',
    summary: 'Crie um item ou aprimore uma arma/armadura na Oficina de Hawkins.',
    reward: {
      xp: 90,
      score: 300,
      items: [
        { itemId: 'scrap_metal', qty: 2 },
        { itemId: 'magnetic_tape', qty: 1 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(1, save.craftedCount || 0),
      target: 1,
      stepLabel: 'Criar ou forjar 1 equipamento/item na Oficina',
    }),
  },
  {
    id: 'sq_hawkins_patrol',
    title: 'Patrulha Noturna de Hawkins',
    regionLabel: 'Centro de Hawkins',
    targetMap: 'hawkins',
    summary: 'Elimine 4 criaturas hostis rondando os arredores de Hawkins.',
    reward: {
      xp: 120,
      score: 400,
      items: [
        { itemId: 'alkaline_battery', qty: 2 },
        { itemId: 'medkit', qty: 1 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(4, save.stats.enemiesDefeated),
      target: 4,
      stepLabel: 'Derrotar criaturas hostis',
    }),
  },
  {
    id: 'sq_eddie_hellfire',
    title: 'Refúgio do Clube Hellfire',
    regionLabel: 'Floresta Mirkwood',
    targetMap: 'forest',
    summary: 'Encontre Eddie Munson em Mirkwood e recupere a Partitura do Hellfire.',
    reward: {
      xp: 140,
      score: 450,
      items: [
        { itemId: 'magnetic_tape', qty: 2 },
        { itemId: 'upside_spore', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_eddie ? 1 : 0) +
        (save.collectedDocuments.includes('doc_eddie_note') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Eddie e coletar a Partitura',
      };
    },
  },
  {
    id: 'sq_roane_melody',
    title: 'Melodia em Roane Hill',
    regionLabel: 'Cemitério de Roane Hill',
    targetMap: 'cemetery',
    summary: 'Visite o Cemitério, fale com Joyce e recupere a Carta de Max.',
    reward: {
      xp: 150,
      score: 500,
      items: [
        { itemId: 'walkman_tape', qty: 1 },
        { itemId: 'magnetic_tape', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_joyce_cemetery ? 1 : 0) +
        (save.collectedDocuments.includes('doc_cemetery_letter') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Joyce e ler a Carta de Max',
      };
    },
  },
  {
    id: 'sq_hawkins_archivist',
    title: 'Arquivista do Hawkins Post',
    regionLabel: 'Várias Regiões',
    targetMap: 'school',
    summary: 'Colete 4 Documentos de Investigação espalhados pela cidade.',
    reward: {
      xp: 180,
      score: 600,
      items: [
        { itemId: 'upside_spore', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 1 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(4, save.collectedDocuments.length),
      target: 4,
      stepLabel: 'Documentos de investigação coletados',
    }),
  },
  {
    id: 'sq_forge_master',
    title: 'Arsenal Nível III',
    regionLabel: 'Oficina de Hawkins',
    targetMap: 'hawkins',
    summary: 'Aprimore a arma ou armadura de qualquer herói até o Nível III (Forja +2).',
    reward: {
      xp: 200,
      score: 650,
      items: [
        { itemId: 'scrap_metal', qty: 3 },
        { itemId: 'rift_crystal', qty: 1 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(2, getHighestGearTier(save)),
      target: 2,
      stepLabel: 'Níveis de melhoria forjados em um herói',
    }),
  },
  {
    id: 'sq_hive_exterminator',
    title: 'Extermínio da Colmeia',
    regionLabel: 'Túneis Subterrâneos',
    targetMap: 'underground',
    summary: 'Derrote 15 criaturas no total para enfraquecer o avanço da colmeia.',
    reward: {
      xp: 260,
      score: 850,
      items: [
        { itemId: 'rift_crystal', qty: 1 },
        { itemId: 'starcourt_ration', qty: 2 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(15, save.stats.enemiesDefeated),
      target: 15,
      stepLabel: 'Criaturas derrotadas na campanha',
    }),
  },
  {
    id: 'sq_detective_master',
    title: 'Mestre Detetive de Hawkins',
    regionLabel: 'Mural de Pistas',
    targetMap: 'creel_house',
    summary: 'Conclua 2 deduções no Mural de Pistas e alcance Nível 4 com algum herói.',
    reward: {
      xp: 320,
      score: 1200,
      items: [
        { itemId: 'rift_crystal', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const invs = Math.min(2, (save.solvedInvestigations || []).length);
      const lvDone = getMaxCharacterLevel(save) >= 4 ? 1 : 0;
      return {
        current: invs + lvDone,
        target: 3,
        stepLabel: '2 Investigações concluídas + Herói Nível 4',
      };
    },
  },
];

export interface SideQuestStatus {
  definition: SideQuestDefinition;
  current: number;
  target: number;
  stepLabel: string;
  completed: boolean;
  claimed: boolean;
  readyToClaim: boolean;
}

export function evaluateSideQuests(save: SaveGameData): SideQuestStatus[] {
  const claimedSet = new Set(save.claimedSideQuests || []);
  return SIDE_QUESTS.map((definition) => {
    const progress = definition.getProgress(save);
    const completed = progress.current >= progress.target;
    const claimed = claimedSet.has(definition.id);
    return {
      definition,
      current: progress.current,
      target: progress.target,
      stepLabel: progress.stepLabel,
      completed,
      claimed,
      readyToClaim: completed && !claimed,
    };
  });
}

export function claimSideQuestReward(
  save: SaveGameData,
  questId: string
): {
  success: boolean;
  nextSave: SaveGameData;
  rewardXp: number;
  definition?: SideQuestDefinition;
} {
  const statuses = evaluateSideQuests(save);
  const target = statuses.find((s) => s.definition.id === questId);
  if (!target || !target.readyToClaim) {
    return { success: false, nextSave: save, rewardXp: 0 };
  }

  let nextInventory = save.inventory;
  for (const rewardItem of target.definition.reward.items) {
    nextInventory = addCatalogItem(nextInventory, rewardItem.itemId, rewardItem.qty);
  }
  const prevClaimed = save.claimedSideQuests || [];
  const nextScore = save.stats.score + target.definition.reward.score;

  return {
    success: true,
    rewardXp: target.definition.reward.xp,
    definition: target.definition,
    nextSave: {
      ...save,
      inventory: nextInventory,
      claimedSideQuests: [...prevClaimed, questId],
      stats: {
        ...save.stats,
        score: nextScore,
        bestScore: Math.max(save.stats.bestScore, nextScore),
      },
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 8. HUD NOTIFICATION COUNTERS                                               */
/* -------------------------------------------------------------------------- */
export function countReadyRpgNotifications(save: SaveGameData): {
  readySideQuests: number;
  readyInvestigations: number;
  total: number;
} {
  const readySideQuests = evaluateSideQuests(save).filter((q) => q.readyToClaim).length;
  const readyInvestigations = evaluateInvestigations(save).filter((i) => i.readyToSolve).length;
  return {
    readySideQuests,
    readyInvestigations,
    total: readySideQuests + readyInvestigations,
  };
}
