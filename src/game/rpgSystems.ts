import { CHARACTERS } from './characters';
import { ITEM_CATALOG, LORE_DOCUMENTS } from './story';
import type {
  CharacterId,
  EnemyKind,
  GameDifficulty,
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
  {
    id: 'craft_dimension_x_blade',
    outputItemId: 'dimension_x_blade',
    outputQty: 1,
    category: 'equipment',
    summary: 'Arma Lendária: +22 ATK, +10% Crítico e +14 Velocidade.',
    ingredients: [
      { itemId: 'scrap_metal', qty: 4 },
      { itemId: 'rift_crystal', qty: 2 },
      { itemId: 'dimension_shard', qty: 2 },
    ],
  },
  {
    id: 'craft_vecna_bane_focus',
    outputItemId: 'vecna_bane_focus',
    outputQty: 1,
    category: 'equipment',
    summary: 'Arma Lendária: +24 ATK, +12% Crítico e +40 Energia Máxima.',
    ingredients: [
      { itemId: 'alkaline_battery', qty: 4 },
      { itemId: 'rift_crystal', qty: 2 },
      { itemId: 'dimension_shard', qty: 2 },
    ],
  },
  {
    id: 'craft_hellfire_aegis',
    outputItemId: 'hellfire_aegis',
    outputQty: 1,
    category: 'equipment',
    summary: 'Acessório Lendário: +15 DEF, +60 Vida Máxima e +10 ATK.',
    ingredients: [
      { itemId: 'upside_spore', qty: 3 },
      { itemId: 'rift_crystal', qty: 2 },
      { itemId: 'dimension_shard', qty: 2 },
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

  if (
    isBoss ||
    enemyKind === 'alpha_demogorgon' ||
    enemyKind === 'vecna' ||
    enemyKind === 'crimson_demogorgon' ||
    enemyKind === 'henry_echo'
  ) {
    return [
      { itemId: 'rift_crystal', qty: enemyKind === 'vecna' ? 2 : 1 },
      { itemId: 'dimension_shard', qty: enemyKind === 'vecna' ? 2 : 1 },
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

  if (enemyKind === 'spore_spider') {
    return r < 0.55
      ? [
          { itemId: 'upside_spore', qty: 2 },
          { itemId: 'dimension_shard', qty: 1 },
        ]
      : [{ itemId: 'upside_spore', qty: 2 }];
  }

  if (enemyKind === 'mist_hound') {
    if (r < 0.45) return [{ itemId: 'upside_spore', qty: 1 }];
    if (r < 0.78) return [{ itemId: 'rift_crystal', qty: 1 }];
    return [{ itemId: 'scrap_metal', qty: 2 }];
  }

  if (enemyKind === 'bunker_sentry') {
    if (r < 0.5) return [{ itemId: 'alkaline_battery', qty: 2 }];
    if (r < 0.85) return [{ itemId: 'scrap_metal', qty: 2 }];
    return [{ itemId: 'magnetic_tape', qty: 1 }];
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
  defenseBonus?: number;
  speedBonus?: number;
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
    id: 'inv_byers_signal',
    title: 'Frequência das Luzes & Arcade',
    subtitle: 'Cruzamento do Caderno de Will com o Placar de MADMAX',
    requiredDocIds: ['doc_will_sketchbook', 'doc_arcade_scores'],
    deductionText:
      'Os picos eletromagnéticos nos gabinetes do Palace Arcade seguem o mesmo ritmo da parede de luzes dos Byers — antecipando investidas das criaturas em segundos.',
    bonusLabel: '+12 Velocidade permanente para toda a equipe',
    rewardXp: 165,
    rewardScore: 550,
    bonus: { speedBonus: 12 },
  },
  {
    id: 'inv_hawkins_underground',
    title: 'Rede Secreta Sob Hawkins',
    subtitle: 'Ligando Starcourt, Delegacia de Hopper e Biblioteca',
    requiredDocIds: ['doc_starcourt_manifest', 'doc_hopper_casefile', 'doc_library_blueprint'],
    deductionText:
      'A doca clandestina do Starcourt e os dutos históricos sob a Biblioteca alimentam diretamente o antigo Laboratório, formando uma fortaleza subterrânea.',
    bonusLabel: '+6 Defesa e +20 Vida Máxima para toda a equipe',
    rewardXp: 240,
    rewardScore: 850,
    bonus: { defenseBonus: 6, maxHpBonus: 20 },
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
  {
    id: 'inv_bunker_protocol',
    title: 'Protocolo da Chave de Starcourt',
    subtitle: 'Ligando o Manifesto da Doca ao Manual do Reator',
    requiredDocIds: ['doc_starcourt_manifest', 'doc_bunker_codes'],
    deductionText:
      'A energia desviada do Shopping alimentava o feixe de plasma do Bunker Subterrâneo — dominar a sequência de válvulas estabiliza o fluxo energético dos heróis.',
    bonusLabel: '+8 Ataque e +20 Energia Máxima para toda a equipe',
    rewardXp: 290,
    rewardScore: 1050,
    bonus: { attackBonus: 8, maxEnergyBonus: 20 },
  },
  {
    id: 'inv_henry_attic',
    title: 'O Relógio Invertido de 1959',
    subtitle: 'Cruzamento do Microfilme de 1959 com o Caderno de Henry',
    requiredDocIds: ['doc_creel_archive', 'doc_henry_journal'],
    deductionText:
      'Henry treinou seus poderes no sótão invertendo o compasso do pêndulo — prever suas ondas psíquicas eleva a defesa e os reflexos do grupo.',
    bonusLabel: '+8 Defesa e +14 Velocidade para toda a equipe',
    rewardXp: 310,
    rewardScore: 1150,
    bonus: { defenseBonus: 8, speedBonus: 14 },
  },
  {
    id: 'inv_submerged_rift',
    title: 'Corredor Watergate — Pedreira ao Espelho',
    subtitle: 'Ligando o Laudo da Pedreira, o Sonar do Lago e a Cidade Espelho',
    requiredDocIds: ['doc_quarry_survey', 'doc_lake_sonar', 'doc_mirror_hawkins'],
    deductionText:
      'As fissuras térmicas de Mirkwood convergem no Lago dos Namorados, formando uma ponte submersa até a Hawkins congelada em 1983.',
    bonusLabel: '+15% de XP e +30 Vida Máxima para toda a equipe',
    rewardXp: 360,
    rewardScore: 1350,
    bonus: { xpMultiplierBonus: 0.15, maxHpBonus: 30 },
  },
  {
    id: 'inv_dimension_x_truth',
    title: 'A Verdade da Dimensão X',
    subtitle: 'Unindo o Abismo Primordial, o Núcleo 001 e o Dossiê Final',
    requiredDocIds: ['doc_dimension_x_log', 'doc_mind_lair_core', 'doc_endgame_dossier'],
    deductionText:
      'A Dimensão X existia muito antes de Vecna moldá-la. Dominar esse conhecimento concede maestria máxima contra qualquer ameaça dimensional.',
    bonusLabel: '+12 Ataque, +8% Crítico e +40 Vida Máxima',
    rewardXp: 480,
    rewardScore: 1800,
    bonus: { attackBonus: 12, critBonus: 0.08, maxHpBonus: 40 },
  },
  {
    id: 'inv_act2_01',
    title: 'Quarentena de Hawkins',
    subtitle: 'Hospital e registros militares',
    requiredDocIds: ['doc_act2_01', 'doc_act2_02'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+8% XP para toda a equipe',
    rewardXp: 420,
    rewardScore: 1400,
    bonus: { xpMultiplierBonus: 0.08 },
  },
  {
    id: 'inv_act2_02',
    title: 'Casas que Escutam',
    subtitle: 'Sinais nas casas das famílias',
    requiredDocIds: ['doc_act2_03', 'doc_act2_04'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+25 Vida para toda a equipe',
    rewardXp: 465,
    rewardScore: 1550,
    bonus: { maxHpBonus: 25 },
  },
  {
    id: 'inv_act2_03',
    title: 'Pedreira Profunda',
    subtitle: 'Fissuras sob a pedreira',
    requiredDocIds: ['doc_act2_05', 'doc_act2_06'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+5 Ataque para toda a equipe',
    rewardXp: 510,
    rewardScore: 1700,
    bonus: { attackBonus: 5 },
  },
  {
    id: 'inv_act2_04',
    title: 'Forja da Colmeia',
    subtitle: 'Metal contaminado da siderúrgica',
    requiredDocIds: ['doc_act2_07', 'doc_act2_08'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+5 Defesa para toda a equipe',
    rewardXp: 555,
    rewardScore: 1850,
    bonus: { defenseBonus: 5 },
  },
  {
    id: 'inv_act2_05',
    title: 'Águas da Represa',
    subtitle: 'Correntes da barragem',
    requiredDocIds: ['doc_act2_09', 'doc_act2_10'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+10 Velocidade para toda a equipe',
    rewardXp: 600,
    rewardScore: 2000,
    bonus: { speedBonus: 10 },
  },
  {
    id: 'inv_act2_06',
    title: 'Torre de Vigia',
    subtitle: 'Transmissões da torre de água',
    requiredDocIds: ['doc_act2_11', 'doc_act2_12'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+5% Crítico para toda a equipe',
    rewardXp: 645,
    rewardScore: 2150,
    bonus: { critBonus: 0.05 },
  },
  {
    id: 'inv_act2_07',
    title: 'Escola Espelhada',
    subtitle: 'A escola do outro lado',
    requiredDocIds: ['doc_act2_13', 'doc_act2_14'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+20 Energia para toda a equipe',
    rewardXp: 690,
    rewardScore: 2300,
    bonus: { maxEnergyBonus: 20 },
  },
  {
    id: 'inv_act2_08',
    title: 'Laboratório Invertido',
    subtitle: 'Protocolos do laboratório espelho',
    requiredDocIds: ['doc_act2_15', 'doc_act2_16'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+7 Ataque para toda a equipe',
    rewardXp: 735,
    rewardScore: 2450,
    bonus: { attackBonus: 7 },
  },
  {
    id: 'inv_act2_09',
    title: 'Portão do Abismo',
    subtitle: 'Geometria do portão',
    requiredDocIds: ['doc_act2_17', 'doc_act2_18'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+7 Defesa para toda a equipe',
    rewardXp: 780,
    rewardScore: 2600,
    bonus: { defenseBonus: 7 },
  },
  {
    id: 'inv_act2_10',
    title: 'Coração da Colmeia',
    subtitle: 'O núcleo que pulsa',
    requiredDocIds: ['doc_act2_01', 'doc_act2_02'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+40 Vida para toda a equipe',
    rewardXp: 825,
    rewardScore: 2750,
    bonus: { maxHpBonus: 40 },
  },
  {
    id: 'inv_act2_11',
    title: 'Escolha Final',
    subtitle: 'Selar, sacrificar ou guardar',
    requiredDocIds: ['doc_act2_03', 'doc_act2_04'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+8% Crítico para toda a equipe',
    rewardXp: 870,
    rewardScore: 2900,
    bonus: { critBonus: 0.08 },
  },
  {
    id: 'inv_act2_12',
    title: 'Hawkins Depois',
    subtitle: 'O que resta da cidade',
    requiredDocIds: ['doc_act2_05', 'doc_act2_06'],
    deductionText: 'Ao cruzar os dois registros do Ato II, o grupo percebe o padrão: cada local de Hawkins guarda uma parte do mapa do Abismo, e nenhuma pista isolada conta a história inteira. A dedução aponta o próximo ponto fraco da colmeia.',
    bonusLabel: '+12% XP para toda a equipe',
    rewardXp: 915,
    rewardScore: 3050,
    bonus: { xpMultiplierBonus: 0.12 },
  },
];

export interface AggregatedInvestigationBonuses {
  xpMultiplierBonus: number;
  maxEnergyBonus: number;
  attackBonus: number;
  defenseBonus: number;
  speedBonus: number;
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
    defenseBonus: 0,
    speedBonus: 0,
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
    totals.defenseBonus += inv.bonus.defenseBonus || 0;
    totals.speedBonus += inv.bonus.speedBonus || 0;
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
  // --- ETAPA 3: +12 MISSÕES SECUNDÁRIAS NARRATIVAS (HAWKINS VIVO) ---
  {
    id: 'sq_arcade_highscore',
    title: 'Interferência no Palace Arcade',
    regionLabel: 'Palace Arcade',
    targetMap: 'arcade_interior',
    summary: 'Encontre Murray no Palace Arcade e ative o modo secreto do fliperama Dig Dug.',
    reward: {
      xp: 160,
      score: 520,
      items: [
        { itemId: 'alkaline_battery', qty: 2 },
        { itemId: 'magnetic_tape', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_murray_arcade ? 1 : 0) +
        (save.solvedPuzzles.includes('arcade_cipher') || save.flags.arcade_cipher_solved ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Murray e decifrar o Fliperama Dig Dug',
      };
    },
  },
  {
    id: 'sq_arcade_madmax',
    title: 'O Recorde de MADMAX',
    regionLabel: 'Palace Arcade',
    targetMap: 'arcade_interior',
    summary: 'Leia o Placar de MADMAX e abra o Balcão de Prêmios no interior do Palace Arcade.',
    reward: {
      xp: 145,
      score: 480,
      items: [
        { itemId: 'scrap_metal', qty: 3 },
        { itemId: 'new_coke', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.collectedDocuments.includes('doc_arcade_scores') ? 1 : 0) +
        (save.openedChests.includes('chest_arcade_1') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Ler o Placar MADMAX e abrir o Balcão de Prêmios',
      };
    },
  },
  {
    id: 'sq_starcourt_scoops',
    title: 'Operação Scoops Ahoy',
    regionLabel: 'Shopping Starcourt',
    targetMap: 'starcourt_mall',
    summary: 'Converse com Robin no Starcourt Mall e recupere o Manifesto de Carga na doca norte.',
    reward: {
      xp: 185,
      score: 600,
      items: [
        { itemId: 'starcourt_ration', qty: 1 },
        { itemId: 'upside_spore', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_robin_starcourt ? 1 : 0) +
        (save.collectedDocuments.includes('doc_starcourt_manifest') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Robin no Starcourt e coletar o Manifesto',
      };
    },
  },
  {
    id: 'sq_starcourt_erica',
    title: 'Dutos de Ventilação da Erica',
    regionLabel: 'Shopping Starcourt',
    targetMap: 'starcourt_mall',
    summary: 'Encontre Erica Sinclair na praça de alimentação e saqueie o Armário da Scoops Ahoy.',
    reward: {
      xp: 165,
      score: 540,
      items: [
        { itemId: 'alkaline_battery', qty: 3 },
        { itemId: 'eggo', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_erica_starcourt ? 1 : 0) +
        (save.openedChests.includes('chest_starcourt_1') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Erica e abrir o Armário da Scoops Ahoy',
      };
    },
  },
  {
    id: 'sq_starcourt_dock',
    title: 'Limpeza na Doca de Starcourt',
    regionLabel: 'Shopping Starcourt',
    targetMap: 'starcourt_mall',
    summary: 'Descubra o Shopping Starcourt e derrote 8 criaturas hostis na região de Hawkins.',
    reward: {
      xp: 210,
      score: 700,
      items: [
        { itemId: 'upside_spore', qty: 2 },
        { itemId: 'rift_crystal', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const visited = save.discoveredMaps.includes('starcourt_mall') ? 1 : 0;
      const kills = Math.min(8, save.stats.enemiesDefeated);
      return {
        current: visited + kills,
        target: 9,
        stepLabel: 'Entrar no Starcourt + derrotar 8 criaturas',
      };
    },
  },
  {
    id: 'sq_police_evidence',
    title: 'Arquivos do Chefe Hopper',
    regionLabel: 'Delegacia de Hawkins',
    targetMap: 'police_station',
    summary: 'Visite o escritório de Hopper na Delegacia e recupere a Pasta Confidencial de 1959.',
    reward: {
      xp: 175,
      score: 580,
      items: [
        { itemId: 'scrap_metal', qty: 3 },
        { itemId: 'medkit', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_hopper_station ? 1 : 0) +
        (save.collectedDocuments.includes('doc_hopper_casefile') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Hopper na Delegacia e ler a Pasta 1959',
      };
    },
  },
  {
    id: 'sq_police_vault',
    title: 'Sala de Evidências de Hawkins',
    regionLabel: 'Delegacia de Hawkins',
    targetMap: 'police_station',
    summary: 'Abra o Cofre de Evidências na Delegacia e reúna 6 documentos no Diário.',
    reward: {
      xp: 215,
      score: 720,
      items: [
        { itemId: 'magnetic_tape', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const vault = save.openedChests.includes('chest_police_1') ? 1 : 0;
      const docs = Math.min(6, save.collectedDocuments.length);
      return {
        current: vault + docs,
        target: 7,
        stepLabel: 'Abrir o Cofre da Delegacia + coletar 6 documentos',
      };
    },
  },
  {
    id: 'sq_byers_lights',
    title: 'Luzes na Parede dos Byers',
    regionLabel: 'Casa dos Byers',
    targetMap: 'byers_house',
    summary: 'Converse com Joyce na Casa dos Byers e resolva o enigma da Parede de Luzes de Natal.',
    reward: {
      xp: 195,
      score: 640,
      items: [
        { itemId: 'walkman_tape', qty: 1 },
        { itemId: 'upside_spore', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_joyce_byers ? 1 : 0) +
        (save.solvedPuzzles.includes('byers_lights') || save.flags.byers_lights_solved ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Joyce em casa e decifrar as Luzes de Natal',
      };
    },
  },
  {
    id: 'sq_byers_sketchbook',
    title: 'Visões de Will Byers',
    regionLabel: 'Casa dos Byers',
    targetMap: 'byers_house',
    summary: 'Recupere o Caderno de Desenhos de Will e abra a Caixa de Ferramentas no Galpão.',
    reward: {
      xp: 170,
      score: 560,
      items: [
        { itemId: 'scrap_metal', qty: 3 },
        { itemId: 'alkaline_battery', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.collectedDocuments.includes('doc_will_sketchbook') ? 1 : 0) +
        (save.openedChests.includes('chest_byers_1') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Ler o Caderno de Will e explorar o Galpão dos Byers',
      };
    },
  },
  {
    id: 'sq_library_owens',
    title: 'Microfilmes de 1959',
    regionLabel: 'Biblioteca Pública',
    targetMap: 'hawkins_library',
    summary: 'Encontre o Dr. Sam Owens na Biblioteca Pública e leia o Microfilme do Hawkins Herald.',
    reward: {
      xp: 185,
      score: 620,
      items: [
        { itemId: 'magnetic_tape', qty: 2 },
        { itemId: 'starcourt_ration', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_owens_library ? 1 : 0) +
        (save.collectedDocuments.includes('doc_creel_archive') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Dr. Owens e coletar o Microfilme 1959',
      };
    },
  },
  {
    id: 'sq_library_tunnels',
    title: 'Cartografia Subterrânea',
    regionLabel: 'Biblioteca Pública',
    targetMap: 'hawkins_library',
    summary: 'Recupere a Planta Subterrânea na Biblioteca e abra o Arquivo Trancado.',
    reward: {
      xp: 225,
      score: 760,
      items: [
        { itemId: 'rift_crystal', qty: 1 },
        { itemId: 'upside_spore', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.collectedDocuments.includes('doc_library_blueprint') ? 1 : 0) +
        (save.openedChests.includes('chest_library_1') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Coletar a Planta Subterrânea e abrir o Arquivo Trancado',
      };
    },
  },
  {
    id: 'sq_hawkins_explorer',
    title: 'Hawkins Vivo — Rota Completa',
    regionLabel: 'Toda Hawkins',
    targetMap: 'hawkins',
    summary: 'Descubra os 5 novos interiores de Hawkins: Arcade, Starcourt, Delegacia, Casa dos Byers e Biblioteca.',
    reward: {
      xp: 340,
      score: 1250,
      items: [
        { itemId: 'rift_crystal', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const targets: MapId[] = [
        'arcade_interior',
        'starcourt_mall',
        'police_station',
        'byers_house',
        'hawkins_library',
      ];
      const found = targets.filter((id) => save.discoveredMaps.includes(id)).length;
      return {
        current: found,
        target: 5,
        stepLabel: 'Novas regiões de Hawkins descobertas',
      };
    },
  },
  // --- ETAPAS 4 & 5: +10 MISSÕES SECUNDÁRIAS DOS ATOS III, IV, V & DIMENSÃO X ---
  {
    id: 'sq_mirkwood_depths',
    title: 'Expedição na Pedreira Nebulosa',
    regionLabel: 'Profundezas de Mirkwood',
    targetMap: 'mirkwood_depths',
    summary: 'Explore as Profundezas de Mirkwood, leia o Laudo Geológico e abra a Caixa de Exploração.',
    reward: {
      xp: 260,
      score: 880,
      items: [
        { itemId: 'dimension_shard', qty: 1 },
        { itemId: 'starcourt_ration', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.collectedDocuments.includes('doc_quarry_survey') ? 1 : 0) +
        (save.openedChests.includes('chest_depths_1') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Ler o Laudo da Pedreira e abrir a Caixa de Exploração',
      };
    },
  },
  {
    id: 'sq_bunker_reactor',
    title: 'Sabotagem no Reator de Starcourt',
    regionLabel: 'Bunker de Starcourt',
    targetMap: 'russian_bunker',
    summary: 'Encontre Murray no Bunker Subterrâneo e desligue o Painel de Resfriamento do Reator.',
    reward: {
      xp: 310,
      score: 1050,
      items: [
        { itemId: 'rift_crystal', qty: 1 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_murray_bunker ? 1 : 0) +
        (save.solvedPuzzles.includes('bunker_reactor') || save.flags.bunker_reactor_solved ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Murray e resolver o Painel do Reator',
      };
    },
  },
  {
    id: 'sq_crimson_demogorgon',
    title: 'A Fera do Setor B',
    regionLabel: 'Bunker de Starcourt',
    targetMap: 'russian_bunker',
    summary: 'Derrote o sub-chefe Demogorgon Carmesim nas profundezas do Bunker de Starcourt.',
    reward: {
      xp: 380,
      score: 1400,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'rift_crystal', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        save.defeatedBosses.includes('crimson_demogorgon') ||
        !!save.flags.crimson_demogorgon_defeated ||
        (save.enemyKillsByKind?.crimson_demogorgon || 0) >= 1
          ? 1
          : 0;
      return {
        current: done,
        target: 1,
        stepLabel: 'Derrotar o Demogorgon Carmesim no Bunker',
      };
    },
  },
  {
    id: 'sq_creel_attic',
    title: 'Segredos do Sótão Creel',
    regionLabel: 'Sótão da Casa Creel',
    targetMap: 'creel_attic',
    summary: 'Leia o Caderno Sombrio de Henry Creel e solucione o Carrilhão Invertido do Sótão.',
    reward: {
      xp: 330,
      score: 1120,
      items: [
        { itemId: 'walkman_tape', qty: 2 },
        { itemId: 'dimension_shard', qty: 1 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.collectedDocuments.includes('doc_henry_journal') ? 1 : 0) +
        (save.solvedPuzzles.includes('creel_attic_chimes') || save.flags.creel_attic_chimes_solved ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Ler o Caderno de Henry e resolver o Carrilhão Invertido',
      };
    },
  },
  {
    id: 'sq_henry_echo',
    title: 'Quebrando o Eco de 001',
    regionLabel: 'Sótão da Casa Creel',
    targetMap: 'creel_attic',
    summary: 'Derrote o sub-chefe Eco de Henry no Sótão da Casa Creel.',
    reward: {
      xp: 410,
      score: 1500,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        save.defeatedBosses.includes('henry_echo') ||
        !!save.flags.henry_echo_defeated ||
        (save.enemyKillsByKind?.henry_echo || 0) >= 1
          ? 1
          : 0;
      return {
        current: done,
        target: 1,
        stepLabel: 'Derrotar o Eco de Henry (001)',
      };
    },
  },
  {
    id: 'sq_lovers_lake',
    title: 'Mistério de Watergate',
    regionLabel: 'Lago dos Namorados',
    targetMap: 'lovers_lake_rift',
    summary: 'Fale com Robin na margem do Lago dos Namorados e recupere a Leitura de Sonar.',
    reward: {
      xp: 290,
      score: 960,
      items: [
        { itemId: 'rift_crystal', qty: 1 },
        { itemId: 'starcourt_ration', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_robin_lake ? 1 : 0) +
        (save.collectedDocuments.includes('doc_lake_sonar') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com Robin e ler o Sonar de Watergate',
      };
    },
  },
  {
    id: 'sq_dynamic_rifts',
    title: 'Selador de Fendas Dinâmicas',
    regionLabel: 'Várias Regiões',
    targetMap: 'lovers_lake_rift',
    summary: 'Purifique e sele 3 Fendas Dinâmicas instáveis espalhadas entre Mirkwood e o Abismo.',
    reward: {
      xp: 440,
      score: 1650,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'rift_crystal', qty: 2 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(3, (save.clearedRifts || []).length),
      target: 3,
      stepLabel: 'Fendas dinâmicas purificadas',
    }),
  },
  {
    id: 'sq_upside_down_town',
    title: 'Ecos da Hawkins Invertida',
    regionLabel: 'Hawkins Invertida',
    targetMap: 'upside_down_town',
    summary: 'Encontre o Eco do Dr. Owens em Hawkins Invertida e recupere a Crônica da Cidade Espelho.',
    reward: {
      xp: 390,
      score: 1450,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const done =
        (save.flags.met_owens_mirror ? 1 : 0) +
        (save.collectedDocuments.includes('doc_mirror_hawkins') ? 1 : 0);
      return {
        current: done,
        target: 2,
        stepLabel: 'Falar com o Eco de Owens e ler a Crônica Espelho',
      };
    },
  },
  {
    id: 'sq_dimension_x',
    title: 'Cartógrafo da Dimensão X',
    regionLabel: 'Dimensão X & Santuário',
    targetMap: 'dimension_x',
    summary: 'Descubra todas as 3 zonas finais do Endgame: Hawkins Invertida, Dimensão X e Santuário da Mente.',
    reward: {
      xp: 520,
      score: 2100,
      items: [
        { itemId: 'dimension_shard', qty: 3 },
        { itemId: 'rift_crystal', qty: 2 },
      ],
    },
    getProgress: (save) => {
      const targets: MapId[] = ['upside_down_town', 'dimension_x', 'mind_lair'];
      const found = targets.filter((id) => save.discoveredMaps.includes(id)).length;
      return {
        current: found,
        target: 3,
        stepLabel: 'Zonas do Endgame dimensional descobertas',
      };
    },
  },
  {
    id: 'sq_survival_veteran',
    title: 'Sobrevivente das Ondas da Fenda',
    regionLabel: 'Arena — Dimensão X',
    targetMap: 'dimension_x',
    summary: 'Conclua pelo menos 3 ondas no Modo Sobrevivência (Ondas da Fenda).',
    reward: {
      xp: 580,
      score: 2500,
      items: [
        { itemId: 'dimension_shard', qty: 3 },
        { itemId: 'psychic_ampoule', qty: 3 },
      ],
    },
    getProgress: (save) => ({
      current: Math.min(3, save.survivalBestWave || 0),
      target: 3,
      stepLabel: 'Melhor marca no Modo Sobrevivência (Ondas)',
    }),
  },
  {
    id: 'sq_act2_hospital',
    title: 'Turno da Madrugada',
    regionLabel: 'Hospital de Hawkins',
    targetMap: 'hawkins_hospital',
    summary: 'Complete a cena narrativa em Hospital de Hawkins e enfrente as consequências da escolha do grupo.',
    reward: { xp: 650, score: 1300, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_hospital_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Hospital de Hawkins' }),
  },
  {
    id: 'sq_act2_families',
    title: 'Jantar Interrompido',
    regionLabel: 'Casas das Famílias',
    targetMap: 'wheeler_house',
    summary: 'Complete a cena narrativa em Casas das Famílias e enfrente as consequências da escolha do grupo.',
    reward: { xp: 700, score: 1400, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_families_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Casas das Famílias' }),
  },
  {
    id: 'sq_act2_quarry',
    title: 'Ecos da Pedreira',
    regionLabel: 'Pedreira',
    targetMap: 'quarry',
    summary: 'Complete a cena narrativa em Pedreira e enfrente as consequências da escolha do grupo.',
    reward: { xp: 750, score: 1500, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_quarry_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Pedreira' }),
  },
  {
    id: 'sq_act2_steel',
    title: 'Turno da Forja',
    regionLabel: 'Siderúrgica',
    targetMap: 'steelworks',
    summary: 'Complete a cena narrativa em Siderúrgica e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_steelworks_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Siderúrgica' }),
  },
  {
    id: 'sq_act2_dam',
    title: 'Comportas',
    regionLabel: 'Represa de Hawkins',
    targetMap: 'hawkins_dam',
    summary: 'Complete a cena narrativa em Represa de Hawkins e enfrente as consequências da escolha do grupo.',
    reward: { xp: 850, score: 1700, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_dam_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Represa de Hawkins' }),
  },
  {
    id: 'sq_act2_mirror',
    title: 'Aula Invertida',
    regionLabel: 'Escola Invertida',
    targetMap: 'upside_down_school',
    summary: 'Complete a cena narrativa em Escola Invertida e enfrente as consequências da escolha do grupo.',
    reward: { xp: 900, score: 1800, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_mirror_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Escola Invertida' }),
  },
  {
    id: 'sq_act2_abyss',
    title: 'Diante do Portão',
    regionLabel: 'Portão do Abismo',
    targetMap: 'abyss_gate',
    summary: 'Complete a cena narrativa em Portão do Abismo e enfrente as consequências da escolha do grupo.',
    reward: { xp: 950, score: 1900, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.act2_abyss_seen ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Portão do Abismo' }),
  },
  {
    id: 'sq_arc_eleven',
    title: 'O Nome Dela',
    regionLabel: 'Laboratório Invertido',
    targetMap: 'upside_down_lab',
    summary: 'Complete a cena narrativa em Laboratório Invertido e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_eleven_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Laboratório Invertido' }),
  },
  {
    id: 'sq_arc_steve',
    title: 'Babá de Hawkins',
    regionLabel: 'Casa Harrington',
    targetMap: 'harrington_house',
    summary: 'Complete a cena narrativa em Casa Harrington e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_steve_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Casa Harrington' }),
  },
  {
    id: 'sq_arc_max',
    title: 'Fita Nova',
    regionLabel: 'Parque de Trailers',
    targetMap: 'trailer_park',
    summary: 'Complete a cena narrativa em Parque de Trailers e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_max_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Parque de Trailers' }),
  },
  {
    id: 'sq_arc_dustin',
    title: 'Sinal do Cérebro',
    regionLabel: 'Torre de Água',
    targetMap: 'water_tower',
    summary: 'Complete a cena narrativa em Torre de Água e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_dustin_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Torre de Água' }),
  },
  {
    id: 'sq_arc_lucas',
    title: 'Capitão de Hawkins',
    regionLabel: 'Casa Sinclair',
    targetMap: 'sinclair_house',
    summary: 'Complete a cena narrativa em Casa Sinclair e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_lucas_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Casa Sinclair' }),
  },
  {
    id: 'sq_arc_nancy',
    title: 'A Manchete',
    regionLabel: 'Casa Wheeler',
    targetMap: 'wheeler_house',
    summary: 'Complete a cena narrativa em Casa Wheeler e enfrente as consequências da escolha do grupo.',
    reward: { xp: 800, score: 1600, items: [{ itemId: 'medkit', qty: 1 }, { itemId: 'dimension_shard', qty: 1 }] },
    getProgress: (save) => ({ current: save.flags.arc_nancy_done ? 1 : 0, target: 1, stepLabel: 'Concluir a cena em Casa Wheeler' }),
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
/* 8. HUNTING CONTRACTS (CONTRATOS DE CAÇA — ENDGAME)                         */
/* -------------------------------------------------------------------------- */
export interface HuntingContractDefinition {
  id: string;
  title: string;
  targetKind: EnemyKind;
  targetLabel: string;
  targetCount: number;
  regionHint: string;
  targetMap: MapId;
  reward: SideQuestReward;
}

export const HUNTING_CONTRACTS: HuntingContractDefinition[] = [
  {
    id: 'hc_mist_hounds',
    title: 'Caçada na Névoa',
    targetKind: 'mist_hound',
    targetLabel: 'Cães da Névoa',
    targetCount: 4,
    regionHint: 'Profundezas de Mirkwood / Lago',
    targetMap: 'mirkwood_depths',
    reward: {
      xp: 240,
      score: 850,
      items: [
        { itemId: 'rift_crystal', qty: 1 },
        { itemId: 'starcourt_ration', qty: 2 },
      ],
    },
  },
  {
    id: 'hc_bunker_sentries',
    title: 'Desarme do Setor B',
    targetKind: 'bunker_sentry',
    targetLabel: 'Sentinelas do Bunker',
    targetCount: 4,
    regionHint: 'Bunker Subterrâneo de Starcourt',
    targetMap: 'russian_bunker',
    reward: {
      xp: 260,
      score: 900,
      items: [
        { itemId: 'alkaline_battery', qty: 4 },
        { itemId: 'scrap_metal', qty: 4 },
      ],
    },
  },
  {
    id: 'hc_spore_spiders',
    title: 'Aracnofobia na Colmeia',
    targetKind: 'spore_spider',
    targetLabel: 'Aranhas de Esporos',
    targetCount: 5,
    regionHint: 'Sótão Creel / Dimensão X',
    targetMap: 'creel_attic',
    reward: {
      xp: 310,
      score: 1100,
      items: [
        { itemId: 'upside_spore', qty: 3 },
        { itemId: 'dimension_shard', qty: 1 },
      ],
    },
  },
  {
    id: 'hc_demogorgons',
    title: 'Predadores da Fenda',
    targetKind: 'demogorgon',
    targetLabel: 'Demogorgons',
    targetCount: 4,
    regionHint: 'Starcourt / Lago / Hawkins Invertida',
    targetMap: 'lovers_lake_rift',
    reward: {
      xp: 340,
      score: 1250,
      items: [
        { itemId: 'rift_crystal', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 1 },
      ],
    },
  },
  {
    id: 'hc_alpha_hunt',
    title: 'Recompensa: O Alfa Subterrâneo',
    targetKind: 'alpha_demogorgon',
    targetLabel: 'Demogorgon Alfa',
    targetCount: 1,
    regionHint: 'Túneis Subterrâneos',
    targetMap: 'underground',
    reward: {
      xp: 380,
      score: 1450,
      items: [
        { itemId: 'rift_crystal', qty: 2 },
        { itemId: 'dimension_shard', qty: 1 },
      ],
    },
  },
  {
    id: 'hc_crimson_demogorgon',
    title: 'Recompensa: Demogorgon Carmesim',
    targetKind: 'crimson_demogorgon',
    targetLabel: 'Demogorgon Carmesim',
    targetCount: 1,
    regionHint: 'Bunker de Starcourt / Dimensão X',
    targetMap: 'russian_bunker',
    reward: {
      xp: 450,
      score: 1750,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'psychic_ampoule', qty: 2 },
      ],
    },
  },
  {
    id: 'hc_henry_echo',
    title: 'Recompensa: Eco de Henry (001)',
    targetKind: 'henry_echo',
    targetLabel: 'Eco de Henry',
    targetCount: 1,
    regionHint: 'Sótão Creel / Santuário da Mente',
    targetMap: 'creel_attic',
    reward: {
      xp: 490,
      score: 1950,
      items: [
        { itemId: 'dimension_shard', qty: 2 },
        { itemId: 'walkman_tape', qty: 2 },
      ],
    },
  },
  {
    id: 'hc_vecna_slayer',
    title: 'Contrato Supremo: Queda de Vecna',
    targetKind: 'vecna',
    targetLabel: 'Vecna (001)',
    targetCount: 1,
    regionHint: 'O Mundo Invertido',
    targetMap: 'upside_down',
    reward: {
      xp: 700,
      score: 3000,
      items: [
        { itemId: 'hawkins_chronometer', qty: 1 },
        { itemId: 'dimension_shard', qty: 3 },
      ],
    },
  },
];

export interface HuntingContractStatus {
  definition: HuntingContractDefinition;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  readyToClaim: boolean;
}

export function evaluateHuntingContracts(save: SaveGameData): HuntingContractStatus[] {
  const claimedSet = new Set(save.huntingContractsClaimed || []);
  return HUNTING_CONTRACTS.map((definition) => {
    const killsFromMap = save.enemyKillsByKind?.[definition.targetKind] || 0;
    const bossFallback =
      (definition.targetKind === 'alpha_demogorgon' &&
        save.defeatedBosses.includes('alpha_demogorgon')) ||
      (definition.targetKind === 'crimson_demogorgon' &&
        save.defeatedBosses.includes('crimson_demogorgon')) ||
      (definition.targetKind === 'henry_echo' && save.defeatedBosses.includes('henry_echo')) ||
      (definition.targetKind === 'vecna' && save.defeatedBosses.includes('vecna'))
        ? 1
        : 0;
    const current = Math.min(definition.targetCount, Math.max(killsFromMap, bossFallback));
    const completed = current >= definition.targetCount;
    const claimed = claimedSet.has(definition.id);
    return {
      definition,
      current,
      target: definition.targetCount,
      completed,
      claimed,
      readyToClaim: completed && !claimed,
    };
  });
}

export function claimHuntingContract(
  save: SaveGameData,
  contractId: string
): {
  success: boolean;
  nextSave: SaveGameData;
  rewardXp: number;
  definition?: HuntingContractDefinition;
} {
  const statuses = evaluateHuntingContracts(save);
  const target = statuses.find((c) => c.definition.id === contractId);
  if (!target || !target.readyToClaim) {
    return { success: false, nextSave: save, rewardXp: 0 };
  }

  let nextInventory = save.inventory;
  for (const rewardItem of target.definition.reward.items) {
    nextInventory = addCatalogItem(nextInventory, rewardItem.itemId, rewardItem.qty);
  }
  const prevClaimed = save.huntingContractsClaimed || [];
  const nextScore = save.stats.score + target.definition.reward.score;

  return {
    success: true,
    rewardXp: target.definition.reward.xp,
    definition: target.definition,
    nextSave: {
      ...save,
      inventory: nextInventory,
      huntingContractsClaimed: [...prevClaimed, contractId],
      stats: {
        ...save.stats,
        score: nextScore,
        bestScore: Math.max(save.stats.bestScore, nextScore),
      },
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 9. DIFFICULTY PRESETS & NEW GAME+ (NG+ PESADELO)                           */
/* -------------------------------------------------------------------------- */
export const DIFFICULTY_META: Record<
  GameDifficulty,
  {
    label: string;
    subtitle: string;
    enemyHpMult: number;
    enemyDamageMult: number;
    xpMult: number;
    scoreMult: number;
  }
> = {
  historia: {
    label: 'História',
    subtitle: 'Foco em narrativa e exploração (-25% HP/dano inimigo)',
    enemyHpMult: 0.75,
    enemyDamageMult: 0.72,
    xpMult: 1.0,
    scoreMult: 0.85,
  },
  normal: {
    label: 'Normal',
    subtitle: 'Equilíbrio oficial de campanha 20h em Hawkins',
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    xpMult: 1.0,
    scoreMult: 1.0,
  },
  pesadelo: {
    label: 'Pesadelo',
    subtitle: 'Desafio extremo do Mundo Invertido (+45% HP/dano, +35% XP)',
    enemyHpMult: 1.45,
    enemyDamageMult: 1.4,
    xpMult: 1.35,
    scoreMult: 1.5,
  },
};

export function getDifficultyMultipliers(
  difficulty: GameDifficulty = 'normal',
  ngPlusCycle = 0
): {
  enemyHpMult: number;
  enemyDamageMult: number;
  xpMult: number;
  scoreMult: number;
} {
  const base = DIFFICULTY_META[difficulty] ?? DIFFICULTY_META.normal;
  const cycle = Math.max(0, Math.min(10, Math.floor(ngPlusCycle || 0)));
  const ngHpBoost = 1 + cycle * 0.35;
  const ngDmgBoost = 1 + cycle * 0.25;
  const ngXpBoost = 1 + cycle * 0.25;
  const ngScoreBoost = 1 + cycle * 0.35;
  return {
    enemyHpMult: Number((base.enemyHpMult * ngHpBoost).toFixed(3)),
    enemyDamageMult: Number((base.enemyDamageMult * ngDmgBoost).toFixed(3)),
    xpMult: Number((base.xpMult * ngXpBoost).toFixed(3)),
    scoreMult: Number((base.scoreMult * ngScoreBoost).toFixed(3)),
  };
}

/**
 * Starts a New Game+ (NG+ Pesadelo) cycle preserving hero levels, skills, gear tiers,
 * relics, crafting inventory, investigations, and survival records while resetting world
 * chapters, puzzles, chests, bosses, and dynamic rifts for a fresh escalated replay.
 */
export function createNewGamePlusSave(save: SaveGameData): SaveGameData {
  const nextCycle = Math.min(10, (save.ngPlusCycle || 0) + 1);
  // Keep all equipment, consumables, and materials; remove key items like lab_keycard
  const preservedInventory = save.inventory.filter((item) => item.category !== 'key');

  return {
    ...save,
    savedAt: new Date().toISOString(),
    currentMap: 'hawkins',
    playerX: 17 * 48,
    playerY: 13.5 * 48,
    chapter: 1,
    difficulty: 'pesadelo',
    ngPlusCycle: nextCycle,
    flags: {},
    discoveredMaps: ['hawkins'],
    openedChests: [],
    solvedPuzzles: [],
    defeatedBosses: [],
    clearedRifts: [],
    huntingContractsClaimed: [],
    inventory: preservedInventory,
    stats: {
      ...save.stats,
      score: save.stats.score,
      bestScore: Math.max(save.stats.bestScore, save.stats.score),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 10. HUD NOTIFICATION COUNTERS                                              */
/* -------------------------------------------------------------------------- */
export function countReadyRpgNotifications(save: SaveGameData): {
  readySideQuests: number;
  readyInvestigations: number;
  readyContracts: number;
  total: number;
} {
  const readySideQuests = evaluateSideQuests(save).filter((q) => q.readyToClaim).length;
  const readyInvestigations = evaluateInvestigations(save).filter((i) => i.readyToSolve).length;
  const readyContracts = evaluateHuntingContracts(save).filter((c) => c.readyToClaim).length;
  return {
    readySideQuests,
    readyInvestigations,
    readyContracts,
    total: readySideQuests + readyInvestigations + readyContracts,
  };
}
