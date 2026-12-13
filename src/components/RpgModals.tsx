import React, { useEffect, useRef, useState } from 'react';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { GAME_MAPS, WORLD_MAP_NODES } from '../game/maps';
import { getPortraitDataUrl } from '../game/pixelArt';
import { computeCharacterStats } from '../game/rules';
import {
  canCraftRecipe,
  canUpgradeCharacterGear,
  CRAFTING_RECIPES,
  DIFFICULTY_META,
  evaluateHuntingContracts,
  evaluateInvestigations,
  evaluateSideQuests,
  GEAR_TIER_ROMAN,
  type GearSlot,
  getGearUpgradeCost,
  getInventoryItemQty,
  getItemRarity,
  ITEM_RARITY_META,
  MAX_GEAR_TIER,
} from '../game/rpgSystems';
import { buildQuests, ITEM_CATALOG, LORE_DOCUMENTS, TOTAL_CHAPTERS } from '../game/story';
import type {
  CharacterId,
  GameDifficulty,
  MapId,
  RunSummarySnapshot,
  SaveGameData,
} from '../game/types';
import {
  type DialogueSpeed,
  getDialogueSpeedLabel,
  type ReducedMotionMode,
  type UserPreferences,
} from '../game/preferences';
import { GRAPHICS_QUALITY_PRESETS, type GraphicsQuality } from '../game/visualBible';

/* -------------------------------------------------------------------------- */
/* 1. CHARACTERS & SKILL TREE MODAL                                           */
/* -------------------------------------------------------------------------- */
interface CharacterModalProps {
  save: SaveGameData;
  onSelectCharacter: (id: CharacterId) => void;
  onUnlockSkill: (charId: CharacterId, skillId: string) => void;
  onClose: () => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  save,
  onSelectCharacter,
  onUnlockSkill,
  onClose,
}) => {
  const [inspectId, setInspectId] = useState<CharacterId>(save.activeCharacter);
  const def = CHARACTERS[inspectId];
  const prog = save.characterProgress[inspectId];
  const stats = computeCharacterStats(inspectId, prog, save.inventory, save.solvedInvestigations);
  const isActive = save.activeCharacter === inspectId;
  const weaponTier = prog.weaponTier || 0;
  const armorTier = prog.armorTier || 0;

  const branches: Array<{ key: 'combate' | 'sobrevivencia' | 'especial'; label: string }> = [
    { key: 'combate', label: 'Combate' },
    { key: 'sobrevivencia', label: 'Sobrevivência' },
    { key: 'especial', label: 'Especial' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-pad-screen sm:p-6"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Personagens e Árvore de Evolução"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg border border-[#612333] shadow-2xl shadow-black overflow-hidden"
        style={{ backgroundColor: '#0e0b13' }}
      >
        <div className="flex items-center justify-between border-b border-[#2c1f2b] px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f7efe6]">
              Equipe de Hawkins · Árvore de Evolução
            </h2>
            <p className="text-xs text-[#b7a9b2]">
              Troque de personagem, desbloqueie habilidades Nível I &amp; II e acompanhe melhorias da Oficina.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-md bg-[#241b29] hover:bg-[#33263b] text-xs font-semibold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto game-scroll p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 6 Character Roster */}
          <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2">
            {CHARACTER_ORDER.map((id) => {
              const c = CHARACTERS[id];
              const p = save.characterProgress[id];
              const selected = inspectId === id;
              const playing = save.activeCharacter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInspectId(id)}
                  className={`flex items-center gap-3 rounded-md border p-2.5 text-left transition-colors min-h-[60px] ${
                    selected
                      ? 'border-[#ef4444] bg-[#251018]'
                      : 'border-[#292130] bg-[#14101c] hover:border-[#4f3444]'
                  }`}
                >
                  <img
                    src={getPortraitDataUrl(id)}
                    alt={c.name}
                    className="h-11 w-11 shrink-0 rounded-sm object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold text-[#f5efe8] truncate">{c.name}</span>
                      <span className="font-mono-num text-xs text-[#fca5a5]">Nv.{p.level}</span>
                    </div>
                    <div className="text-[11px] text-[#afa1aa] truncate">
                      {playing ? 'Em Campo' : c.weaponName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Stats + 2-Tier Skill Tree */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#29202e] pb-4">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <img
                  src={getPortraitDataUrl(inspectId)}
                  alt={def.name}
                  className="h-16 w-16 shrink-0 rounded-md border border-[#7f1d1d] object-cover"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold text-[#f7efe6] truncate">{def.name}</h3>
                  <div className="text-xs text-[#d6c2c8]">{def.role}</div>
                  <div className="text-xs text-[#9c8c96] mt-0.5 font-mono-num">
                    XP {prog.xp}/{prog.xpToNext} · Pontos: {prog.skillPoints} · Forja Arma{' '}
                    {GEAR_TIER_ROMAN[weaponTier]} / Armad. {GEAR_TIER_ROMAN[armorTier]}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isActive}
                onClick={() => onSelectCharacter(inspectId)}
                className={`min-h-[44px] px-4 py-2 shrink-0 rounded-md text-sm font-semibold whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1f2937] text-[#9ca3af] cursor-default'
                    : 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                }`}
              >
                {isActive ? 'Personagem Ativo' : `Controlar ${def.name.split(' ')[0]}`}
              </button>
            </div>

            {/* Attributes Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-center">
              {[
                { label: 'Vida', value: stats.maxHp },
                { label: 'Energia', value: stats.maxEnergy },
                { label: 'Ataque', value: stats.attack },
                { label: 'Defesa', value: stats.defense },
                { label: 'Veloc.', value: stats.speed },
                { label: 'Crítico', value: `${Math.round(stats.critChance * 100)}%` },
              ].map((s) => (
                <div key={s.label} className="rounded-md bg-[#16121f] border border-[#2b2233] py-2 px-1">
                  <div className="text-[11px] text-[#a698a3]">{s.label}</div>
                  <div className="font-mono-num text-base font-bold text-[#f5efe8]">{s.value}</div>
                </div>
              ))}
            </div>

            {/* Special Ability Summary */}
            <div className="rounded-md bg-[#1a1016] border border-[#4a1c28] p-3 text-xs">
              <div className="font-semibold text-[#fda4af] mb-1">
                Habilidade Especial: {def.specialName} (Recarga {stats.specialCooldown}s)
              </div>
              <p className="text-[#dfd2d7]">{def.specialDesc}</p>
            </div>

            {/* 3-Branch, 2-Tier Skill Tree */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <h4 className="text-sm font-semibold text-[#f5efe8]">
                  Árvore de Evolução ({prog.skillPoints} {prog.skillPoints === 1 ? 'ponto' : 'pontos'})
                </h4>
                <span className="text-[11px] text-[#9c8c96]">
                  Nível Máximo 30 · Maestria libera no Grau 2
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {branches.map((branch) => {
                  const branchSkills = def.skills
                    .filter((s) => s.branch === branch.key)
                    .sort((a, b) => (a.tier || 1) - (b.tier || 1));

                  return (
                    <div key={branch.key} className="flex flex-col gap-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#b5a7b0] px-0.5">
                        {branch.label}
                      </div>
                      {branchSkills.map((skill) => {
                        const rank = prog.unlockedSkills[skill.id] || 0;
                        const maxed = rank >= skill.maxRank;
                        const reqNode = skill.requiresSkillId
                          ? def.skills.find((s) => s.id === skill.requiresSkillId)
                          : undefined;
                        const reqRank = skill.requiresRank ?? 1;
                        const currentReqRank = skill.requiresSkillId
                          ? prog.unlockedSkills[skill.requiresSkillId] || 0
                          : reqRank;
                        const prereqMet = currentReqRank >= reqRank;
                        const canBuy = prereqMet && !maxed && prog.skillPoints >= skill.cost;
                        const isTier2 = (skill.tier || 1) === 2;

                        return (
                          <div
                            key={skill.id}
                            className={`flex flex-col justify-between rounded-md border p-3 ${
                              isTier2
                                ? prereqMet
                                  ? 'border-[#5a3b2a] bg-[#19121a]'
                                  : 'border-[#251e2c] bg-[#110e17] opacity-80'
                                : 'border-[#302438] bg-[#14101c]'
                            }`}
                          >
                            <div>
                              <div className="flex items-baseline justify-between gap-2 mb-1">
                                <span className="text-xs font-semibold text-[#f5efe8]">
                                  {isTier2 ? '★ ' : ''}
                                  {skill.name}
                                </span>
                                <span className="font-mono-num text-[11px] text-[#fbbf24] shrink-0">
                                  {rank}/{skill.maxRank}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#b5a7b0] leading-relaxed mb-2.5">
                                {skill.description}
                              </p>
                              {!prereqMet && reqNode && (
                                <div className="text-[10px] text-[#f59e0b] mb-2">
                                  Requer {reqNode.name} ({currentReqRank}/{reqRank})
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onUnlockSkill(inspectId, skill.id)}
                              className={`min-h-[38px] w-full rounded text-xs font-semibold transition-colors ${
                                maxed
                                  ? 'bg-[#172820] text-[#6ee7b7] cursor-default'
                                  : canBuy
                                  ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                                  : 'bg-[#1d1826] text-[#786b76] cursor-not-allowed'
                              }`}
                            >
                              {maxed
                                ? 'Nível Máximo'
                                : !prereqMet
                                ? 'Bloqueado'
                                : `Evoluir (${skill.cost} pt)`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. INVENTORY, WORKSHOP & CLUE BOARD MODAL                                  */
/* -------------------------------------------------------------------------- */
export type InventoryModalTab = 'items' | 'workshop' | 'clues';

interface InventoryModalProps {
  save: SaveGameData;
  initialTab?: InventoryModalTab;
  onUseItem: (itemId: string) => void;
  onEquipItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onUpgradeGear: (charId: CharacterId, slot: GearSlot) => void;
  onSolveInvestigation: (investigationId: string) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  save,
  initialTab = 'items',
  onUseItem,
  onEquipItem,
  onCraftRecipe,
  onUpgradeGear,
  onSolveInvestigation,
  onClose,
}) => {
  const [tab, setTab] = useState<InventoryModalTab>(initialTab);
  const activeCharId = save.activeCharacter;
  const activeProg = save.characterProgress[activeCharId];
  const weaponTier = activeProg.weaponTier || 0;
  const armorTier = activeProg.armorTier || 0;

  const nonMaterialItems = save.inventory.filter((i) => i.category !== 'material');
  const materialItems = save.inventory.filter((i) => i.category === 'material');
  const investigations = evaluateInvestigations(save);
  const readyInvestigationsCount = investigations.filter((i) => i.readyToSolve).length;
  const solvedInvestigationsCount = investigations.filter((i) => i.solved).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-pad-screen sm:p-6"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Inventário, Oficina e Mural de Pistas"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg border border-[#612333] shadow-2xl shadow-black overflow-hidden"
        style={{ backgroundColor: '#0e0b13' }}
      >
        <div className="flex items-start sm:items-center justify-between gap-2 border-b border-[#2c1f2b] px-4 sm:px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 flex-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'items'}
              onClick={() => setTab('items')}
              className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors ${
                tab === 'items' ? 'bg-[#dc2626] text-white' : 'bg-[#1a1422] text-[#c7b9c2] hover:bg-[#241c30]'
              }`}
            >
              Mochila ({save.inventory.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'workshop'}
              onClick={() => setTab('workshop')}
              className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors ${
                tab === 'workshop'
                  ? 'bg-[#dc2626] text-white'
                  : 'bg-[#1a1422] text-[#c7b9c2] hover:bg-[#241c30]'
              }`}
            >
              Oficina de Hawkins
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'clues'}
              onClick={() => setTab('clues')}
              className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                tab === 'clues' ? 'bg-[#dc2626] text-white' : 'bg-[#1a1422] text-[#c7b9c2] hover:bg-[#241c30]'
              }`}
            >
              <span>
                Mural &amp; Docs ({solvedInvestigationsCount}/{investigations.length})
              </span>
              {readyInvestigationsCount > 0 && (
                <span className="inline-block h-2 w-2 rounded-full bg-[#fbbf24]" aria-hidden="true" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 shrink-0 rounded-md bg-[#241b29] hover:bg-[#33263b] text-xs font-semibold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto game-scroll p-4 sm:p-5">
          {tab === 'items' && (
            <div className="space-y-4">
              <div className="rounded-md border border-[#2d2233] bg-[#14101b] px-3.5 py-2.5 text-xs text-[#b5a7b0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  Equipado em <span className="text-[#f5efe8] font-semibold">{CHARACTERS[activeCharId].name}</span>: Arma{' '}
                  <span className="text-[#fde68a] font-semibold">
                    {activeProg.equippedWeapon} ({GEAR_TIER_ROMAN[weaponTier]})
                  </span>{' '}
                  · Acessório{' '}
                  <span className="text-[#f5efe8] font-semibold">{activeProg.equippedAccessory}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('workshop')}
                  className="text-[11px] font-semibold text-[#fca5a5] hover:text-white underline underline-offset-2"
                >
                  Ir para Oficina →
                </button>
              </div>

              {nonMaterialItems.length === 0 ? (
                <p className="text-sm text-[#9c8c96] py-6 text-center">
                  Sem suprimentos ou equipamentos ainda. Explore baús ou crie itens na Oficina.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {nonMaterialItems.map((item) => {
                    const equipped =
                      item.name === activeProg.equippedWeapon ||
                      item.name === activeProg.equippedAccessory;
                    const rarity = ITEM_RARITY_META[getItemRarity(item)];
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-md border bg-[#15111d] p-3.5"
                        style={{ borderColor: rarity.borderColor }}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="text-sm font-semibold text-[#f5efe8]">{item.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="text-[10px] font-semibold uppercase tracking-wider"
                                style={{ color: rarity.textColor }}
                              >
                                {rarity.label}
                              </span>
                              <span className="font-mono-num text-xs text-[#fbbf24]">x{item.quantity}</span>
                            </div>
                          </div>
                          <p className="text-xs text-[#b3a5ae] leading-relaxed mb-3">
                            {item.description}
                          </p>
                        </div>
                        {item.category === 'consumable' && (
                          <button
                            type="button"
                            onClick={() => onUseItem(item.id)}
                            className="min-h-[40px] w-full rounded bg-[#dc2626] hover:bg-[#b91c1c] text-xs font-semibold text-white"
                          >
                            Usar Agora
                          </button>
                        )}
                        {item.category === 'equipment' && (
                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => onEquipItem(item.id)}
                            className={`min-h-[40px] w-full rounded text-xs font-semibold ${
                              equipped
                                ? 'bg-[#172820] text-[#6ee7b7]'
                                : 'bg-[#2a2038] hover:bg-[#3a2c4d] text-white'
                            }`}
                          >
                            {equipped ? 'Equipado' : 'Equipar'}
                          </button>
                        )}
                        {item.category === 'key' && (
                          <div className="text-[11px] text-[#93c5fd] font-medium">
                            Item-Chave da Campanha
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Workshop Materials Stock */}
              <div className="pt-2 border-t border-[#29202f]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b7a9b2] mb-2.5">
                  Materiais de Oficina ({materialItems.reduce((acc, m) => acc + m.quantity, 0)} unid.)
                </h3>
                {materialItems.length === 0 ? (
                  <p className="text-xs text-[#8f808a]">
                    Derrote criaturas e abra baús em Hawkins para coletar sucatas, pilhas, esporos e cristais.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {materialItems.map((mat) => {
                      const rarity = ITEM_RARITY_META[getItemRarity(mat)];
                      return (
                        <div
                          key={mat.id}
                          className="rounded-md border bg-[#120e19] p-3"
                          style={{ borderColor: rarity.borderColor }}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-[#f5efe8]">{mat.name}</span>
                            <span className="font-mono-num text-xs font-bold text-[#93c5fd]">
                              x{mat.quantity}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#a798a3] mt-1 leading-snug">
                            {mat.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'workshop' && (
            <div className="space-y-5">
              {/* Material Stock Summary Strip */}
              <div className="rounded-md border border-[#2d2233] bg-[#14101b] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#f5efe8]">
                  Bancada do Dustin · Estoque de Materiais
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] font-mono-num text-[#d7cad2]">
                  {(
                    [
                      'scrap_metal',
                      'alkaline_battery',
                      'magnetic_tape',
                      'upside_spore',
                      'rift_crystal',
                      'dimension_shard',
                    ] as const
                  ).map((matId) => {
                    const def = ITEM_CATALOG[matId];
                    const qty = getInventoryItemQty(save.inventory, matId);
                    return (
                      <span key={matId} className={qty > 0 ? 'text-[#f5efe8]' : 'text-[#6c606a]'}>
                        {def.name.split(' ')[0]}: <strong className="text-[#93c5fd]">{qty}</strong>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Equipment Forge (Weapon & Armor Tiers I -> V) */}
              <div>
                <h3 className="text-sm font-semibold text-[#f5efe8] mb-2">
                  Forja de Melhorias — {CHARACTERS[activeCharId].name}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        slot: 'weapon' as GearSlot,
                        title: `Arma: ${activeProg.equippedWeapon}`,
                        tier: weaponTier,
                        nextBonus: '+4 Ataque · +1,5% Crítico por nível',
                      },
                      {
                        slot: 'armor' as GearSlot,
                        title: 'Proteção de Campo',
                        tier: armorTier,
                        nextBonus: '+18 Vida Máxima · +2 Defesa por nível',
                      },
                    ] as const
                  ).map((gear) => {
                    const maxed = gear.tier >= MAX_GEAR_TIER;
                    const cost = getGearUpgradeCost(gear.tier);
                    const canUpgrade = canUpgradeCharacterGear(save, activeCharId, gear.slot);
                    return (
                      <div
                        key={gear.slot}
                        className="flex flex-col justify-between rounded-md border border-[#442d3e] bg-[#16111e] p-3.5"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-[#f7efe6]">{gear.title}</span>
                            <span className="font-mono-num text-xs font-bold text-[#fbbf24]">
                              Nível {GEAR_TIER_ROMAN[gear.tier]}
                              {!maxed ? ` → ${GEAR_TIER_ROMAN[gear.tier + 1]}` : ' (MÁX)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#b8abb4] mb-2.5">{gear.nextBonus}</p>
                          {!maxed && (
                            <div className="flex flex-wrap gap-2 mb-3 text-[11px] font-mono-num">
                              {cost.map((req) => {
                                const have = getInventoryItemQty(save.inventory, req.itemId);
                                const ok = have >= req.qty;
                                return (
                                  <span
                                    key={req.itemId}
                                    className={ok ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'}
                                  >
                                    {ITEM_CATALOG[req.itemId]?.name}: {have}/{req.qty}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeGear(activeCharId, gear.slot)}
                          className={`min-h-[40px] w-full rounded text-xs font-semibold transition-colors ${
                            maxed
                              ? 'bg-[#172820] text-[#6ee7b7] cursor-default'
                              : canUpgrade
                              ? 'bg-[#d97706] hover:bg-[#b45309] text-white'
                              : 'bg-[#1e1828] text-[#786b76] cursor-not-allowed'
                          }`}
                        >
                          {maxed
                            ? 'Melhoria Máxima Atingida'
                            : `Aprimorar ${gear.slot === 'weapon' ? 'Arma' : 'Proteção'} para Nível ${GEAR_TIER_ROMAN[gear.tier + 1]}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Crafting Recipes */}
              <div>
                <h3 className="text-sm font-semibold text-[#f5efe8] mb-2">
                  Receitas da Oficina ({CRAFTING_RECIPES.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CRAFTING_RECIPES.map((recipe) => {
                    const outDef = ITEM_CATALOG[recipe.outputItemId];
                    if (!outDef) return null;
                    const rarity = ITEM_RARITY_META[getItemRarity(outDef)];
                    const craftable = canCraftRecipe(save.inventory, recipe.id);
                    const ownedQty = getInventoryItemQty(save.inventory, recipe.outputItemId);
                    return (
                      <div
                        key={recipe.id}
                        className="flex flex-col justify-between rounded-md border bg-[#14101c] p-3.5"
                        style={{ borderColor: rarity.borderColor }}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-[#f7efe6]">{outDef.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="text-[10px] font-semibold uppercase tracking-wider"
                                style={{ color: rarity.textColor }}
                              >
                                {rarity.label}
                              </span>
                              {ownedQty > 0 && (
                                <span className="font-mono-num text-[11px] text-[#9ca3af]">
                                  (Possui {ownedQty})
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] text-[#b8abb4] leading-snug mb-2">
                            {recipe.summary}
                          </p>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3 text-[11px] font-mono-num">
                            {recipe.ingredients.map((req) => {
                              const have = getInventoryItemQty(save.inventory, req.itemId);
                              const ok = have >= req.qty;
                              return (
                                <span
                                  key={req.itemId}
                                  className={ok ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'}
                                >
                                  {ITEM_CATALOG[req.itemId]?.name}: {have}/{req.qty}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!craftable}
                          onClick={() => onCraftRecipe(recipe.id)}
                          className={`min-h-[40px] w-full rounded text-xs font-semibold transition-colors ${
                            craftable
                              ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                              : 'bg-[#1d1826] text-[#786b76] cursor-not-allowed'
                          }`}
                        >
                          {craftable ? `Criar ${outDef.name}` : 'Materiais Insuficientes'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'clues' && (
            <div className="space-y-5">
              {/* Investigation Clue Board */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                  <h3 className="text-sm font-semibold text-[#f5efe8]">
                    Mural de Investigação de Hawkins ({solvedInvestigationsCount}/{investigations.length})
                  </h3>
                  <span className="text-[11px] text-[#b7a9b2]">
                    Conecte documentos coletados para liberar bônus permanentes para toda a equipe.
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {investigations.map((inv) => (
                    <div
                      key={inv.definition.id}
                      className={`flex flex-col justify-between rounded-md border p-3.5 ${
                        inv.solved
                          ? 'border-[#1d4032] bg-[#0e1a16]'
                          : inv.readyToSolve
                          ? 'border-[#d97706] bg-[#1e150c]'
                          : 'border-[#332433] bg-[#15101b]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-[#f7efe6]">
                            {inv.definition.title}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                              inv.solved
                                ? 'text-[#6ee7b7]'
                                : inv.readyToSolve
                                ? 'text-[#fbbf24]'
                                : 'text-[#9c8c96]'
                            }`}
                          >
                            {inv.solved
                              ? 'Bônus Ativo'
                              : inv.readyToSolve
                              ? 'Pronto!'
                              : `${inv.foundDocIds.length}/${inv.definition.requiredDocIds.length} Pistas`}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b8abb4] mb-2">
                          {inv.solved ? inv.definition.deductionText : inv.definition.subtitle}
                        </p>
                        <ul className="space-y-1 mb-2.5">
                          {inv.definition.requiredDocIds.map((docId) => {
                            const hasDoc = inv.foundDocIds.includes(docId);
                            const docTitle = LORE_DOCUMENTS[docId]?.title || docId;
                            return (
                              <li
                                key={docId}
                                className={`text-[11px] ${
                                  hasDoc ? 'text-[#6ee7b7]' : 'text-[#8c7e88]'
                                }`}
                              >
                                {hasDoc ? '✓ ' : '○ '}
                                {docTitle}
                              </li>
                            );
                          })}
                        </ul>
                        <div className="text-[11px] font-semibold text-[#fde68a] mb-3">
                          Bônus: {inv.definition.bonusLabel}
                        </div>
                      </div>
                      {!inv.solved && (
                        <button
                          type="button"
                          disabled={!inv.readyToSolve}
                          onClick={() => onSolveInvestigation(inv.definition.id)}
                          className={`min-h-[40px] w-full rounded text-xs font-semibold transition-colors ${
                            inv.readyToSolve
                              ? 'bg-[#d97706] hover:bg-[#b45309] text-white'
                              : 'bg-[#1d1826] text-[#786b76] cursor-not-allowed'
                          }`}
                        >
                          {inv.readyToSolve
                            ? `Concluir Dedução (+${inv.definition.rewardXp} XP)`
                            : 'Colete as Pistas Necessárias'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Collected Lore Documents */}
              <div className="pt-3 border-t border-[#2c1f2b] space-y-3">
                <h3 className="text-sm font-semibold text-[#f5efe8]">
                  Arquivo de Documentos ({save.collectedDocuments.length}/
                  {Object.keys(LORE_DOCUMENTS).length})
                </h3>
                {save.collectedDocuments.length === 0 ? (
                  <p className="text-xs text-[#9c8c96] py-4 text-center">
                    Nenhum documento encontrado ainda. Fale com Robin em Hawkins ou explore a Escola e a Casa Creel.
                  </p>
                ) : (
                  save.collectedDocuments.map((docId) => {
                    const doc = LORE_DOCUMENTS[docId];
                    if (!doc) return null;
                    return (
                      <article
                        key={doc.id}
                        className="rounded-md border border-[#3a2a33] bg-[#151018] p-3.5"
                      >
                        <div className="text-[11px] text-[#d6b38c] mb-0.5">
                          {doc.location} · {doc.date}
                        </div>
                        <h4 className="font-display text-sm font-bold text-[#f7efe6] mb-1">
                          {doc.title}
                        </h4>
                        <p className="text-xs leading-relaxed text-[#d7cad0]">{doc.body}</p>
                        {doc.hint && (
                          <div className="mt-2 text-xs font-semibold text-[#fda4af]">
                            {doc.hint}
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. WORLD MAP & QUESTS MODAL                                                */
/* -------------------------------------------------------------------------- */
interface WorldMapModalProps {
  save: SaveGameData;
  objectiveTargetMap?: MapId;
  onFastTravel: (mapId: MapId) => void;
  onClaimSideQuest: (questId: string) => void;
  onClaimContract: (contractId: string) => void;
  onStartSurvival: () => void;
  onChangeDifficulty: (difficulty: GameDifficulty) => void;
  onStartNewGamePlus: () => void;
  onClose: () => void;
}

const UPSIDE_EDGE_MAPS = new Set<MapId>([
  'upside_down',
  'lovers_lake_rift',
  'upside_down_town',
  'dimension_x',
  'mind_lair',
]);

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  save,
  objectiveTargetMap,
  onFastTravel,
  onClaimSideQuest,
  onClaimContract,
  onStartSurvival,
  onChangeDifficulty,
  onStartNewGamePlus,
  onClose,
}) => {
  const [questTab, setQuestTab] = useState<'main' | 'side' | 'endgame'>('main');
  const [confirmingNgPlus, setConfirmingNgPlus] = useState(false);

  const quests = buildQuests(
    save.flags,
    save.solvedPuzzles,
    save.defeatedBosses,
    save.collectedDocuments
  ).filter((q) => q.type === 'main');
  const sideQuests = evaluateSideQuests(save);
  const readySideCount = sideQuests.filter((q) => q.readyToClaim).length;
  const contracts = evaluateHuntingContracts(save);
  const readyContractCount = contracts.filter((c) => c.readyToClaim).length;
  const currentDifficulty: GameDifficulty = save.difficulty || 'normal';
  const ngCycle = save.ngPlusCycle || 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-pad-screen sm:p-6"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Mapa de Hawkins, Missões e Endgame"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-lg border border-[#612333] shadow-2xl shadow-black overflow-hidden"
        style={{ backgroundColor: '#0e0b13' }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#2c1f2b] px-4 sm:px-5 py-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#f7efe6] truncate">
              Mapa de Hawkins ({save.discoveredMaps.length}/{WORLD_MAP_NODES.length}) &amp; Diário
            </h2>
            <p className="text-[11px] sm:text-xs text-[#b7a9b2]">
              Clique em qualquer região descoberta para viagem rápida. Fendas fechadas:{' '}
              <span className="font-mono-num text-[#fde68a]">{(save.clearedRifts || []).length}/5</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] sm:min-h-[44px] px-4 shrink-0 rounded-md bg-[#241b29] hover:bg-[#33263b] text-xs font-semibold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto game-scroll p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Interconnected 20-Map Graph (5 rows x 4 columns) */}
          <div className="lg:col-span-7 rounded-md border border-[#2d2336] bg-[#0a0912] p-2.5 sm:p-3">
            <div className="relative w-full h-[330px] sm:h-[395px]">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="w-full h-full block"
              >
                {/* Connection lines */}
                {WORLD_MAP_NODES.map((node) =>
                  node.connections.map((targetId) => {
                    const target = WORLD_MAP_NODES.find((n) => n.id === targetId);
                    if (!target || node.id > targetId) return null;
                    const isUpside =
                      UPSIDE_EDGE_MAPS.has(node.id) || UPSIDE_EDGE_MAPS.has(targetId);
                    return (
                      <line
                        key={`${node.id}-${targetId}`}
                        x1={node.xPct}
                        y1={node.yPct}
                        x2={target.xPct}
                        y2={target.yPct}
                        stroke={isUpside ? '#9f1239' : '#3b324a'}
                        strokeWidth="1.2"
                        vectorEffect="non-scaling-stroke"
                        strokeDasharray={isUpside ? '4,3' : undefined}
                      />
                    );
                  })
                )}
              </svg>

              {/* Interactive Map Node Buttons */}
              {WORLD_MAP_NODES.map((node) => {
                const mapDef = GAME_MAPS[node.id];
                const discovered = save.discoveredMaps.includes(node.id);
                const isHere = save.currentMap === node.id;
                const isObjective = objectiveTargetMap === node.id;
                const shortName = mapDef.name.split('—')[0].trim();
                const pinLabels: Record<MapId, string> = {
                  hawkins: 'Hawkins',
                  school: 'Escola',
                  forest: 'Mirkwood',
                  cemetery: 'Cemitério',
                  creel_house: 'Creel',
                  lab: 'Lab.',
                  underground: 'Túneis',
                  upside_down: 'Invertido',
                  arcade_interior: 'Arcade',
                  starcourt_mall: 'Starcourt',
                  police_station: 'Delegacia',
                  byers_house: 'Byers',
                  hawkins_library: 'Biblioteca',
                  mirkwood_depths: 'Pedreira',
                  russian_bunker: 'Bunker',
                  creel_attic: 'Sótão',
                  lovers_lake_rift: 'Watergate',
                  upside_down_town: 'Espelho',
                  dimension_x: 'Dim. X',
                  mind_lair: 'Santuário',
                  hawkins_hospital: 'Hospital',
                  wheeler_house: 'Wheeler',
                  sinclair_house: 'Sinclair',
                  harrington_house: 'Harrington',
                  trailer_park: 'Trailers',
                  quarry: 'Pedreira',
                  steelworks: 'Siderúrgica',
                  quarry_depths: 'Profundezas',
                  hawkins_dam: 'Represa',
                  water_tower: 'Torre',
                  upside_down_school: 'Escola Inv.',
                  upside_down_lab: 'Lab Inv.',
                  abyss_gate: 'Abismo',
                  heart_of_hive: 'Coração',
                };
                const visibleLabel = discovered || isObjective ? pinLabels[node.id] : '???';
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={!discovered || isHere}
                    onClick={() => onFastTravel(node.id)}
                    title={discovered || isObjective ? shortName : 'Região ainda não descoberta'}
                    aria-label={
                      isHere
                        ? `${shortName} (Posição atual${isObjective ? ', Objetivo ativo' : ''})`
                        : isObjective
                        ? `${shortName} (Destino do objetivo atual${discovered ? ', clique para viagem rápida' : ', explore a pé para desbloquear'})`
                        : discovered
                        ? `Viagem rápida para ${shortName}`
                        : 'Região ainda não descoberta'
                    }
                    style={{
                      left: `${node.xPct}%`,
                      top: `${node.yPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-[9px] sm:text-[10px] font-semibold border whitespace-nowrap transition-transform ${
                      isHere
                        ? isObjective
                          ? 'bg-[#dc2626] border-[#fbbf24] text-white z-10'
                          : 'bg-[#dc2626] border-[#fecdd3] text-white z-10'
                        : isObjective
                        ? discovered
                          ? 'bg-[#2a1d0c] border-[#fbbf24] text-[#fef3c7] hover:bg-[#3c2a12] z-10'
                          : 'bg-[#21170b] border-[#f59e0b] text-[#fde68a] cursor-not-allowed z-10'
                        : discovered
                        ? 'bg-[#1a1524] border-[#614a6e] text-[#f2ece4] hover:border-[#ef4444]'
                        : 'bg-[#100e17] border-[#251f2e] text-[#6b6070] cursor-not-allowed'
                    }`}
                  >
                    {isObjective && (
                      <span className="inline-block mr-0.5 text-[#fbbf24]" aria-hidden="true">
                        ★
                      </span>
                    )}
                    {visibleLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quests & Endgame Panel */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-1.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={questTab === 'main'}
                onClick={() => setQuestTab('main')}
                className={`min-h-[38px] rounded px-1.5 text-[11px] font-semibold transition-colors ${
                  questTab === 'main'
                    ? 'bg-[#dc2626] text-white'
                    : 'bg-[#181221] text-[#c7b9c2] hover:bg-[#221a2e]'
                }`}
              >
                Campanha ({quests.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={questTab === 'side'}
                onClick={() => setQuestTab('side')}
                className={`min-h-[38px] rounded px-1.5 text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 ${
                  questTab === 'side'
                    ? 'bg-[#dc2626] text-white'
                    : 'bg-[#181221] text-[#c7b9c2] hover:bg-[#221a2e]'
                }`}
              >
                <span>Extras ({sideQuests.length})</span>
                {readySideCount > 0 && (
                  <span className="inline-block h-2 w-2 rounded-full bg-[#fbbf24]" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={questTab === 'endgame'}
                onClick={() => setQuestTab('endgame')}
                className={`min-h-[38px] rounded px-1.5 text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 ${
                  questTab === 'endgame'
                    ? 'bg-[#dc2626] text-white'
                    : 'bg-[#181221] text-[#c7b9c2] hover:bg-[#221a2e]'
                }`}
              >
                <span>Caça &amp; Arena</span>
                {readyContractCount > 0 && (
                  <span className="inline-block h-2 w-2 rounded-full bg-[#fbbf24]" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="space-y-2.5 max-h-[365px] overflow-y-auto game-scroll pr-1">
              {questTab === 'main' &&
                quests.map((q) => {
                  const done = q.objectives.every((o) => o.completed);
                  return (
                    <div
                      key={q.id}
                      className={`rounded-md border p-3 ${
                        done
                          ? 'border-[#1d4032] bg-[#0e1a16]'
                          : 'border-[#332433] bg-[#15101b]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-[#f7efe6]">{q.title}</span>
                        <span className="text-[11px] text-[#a798a3] shrink-0">
                          {done ? 'Concluída' : 'Principal'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#b8abb4] mb-2">{q.summary}</p>
                      <ul className="space-y-1">
                        {q.objectives.map((o) => (
                          <li
                            key={o.id}
                            className={`text-[11px] ${
                              o.completed ? 'text-[#6ee7b7] line-through' : 'text-[#fde68a]'
                            }`}
                          >
                            {o.completed ? '✓ ' : '• '}
                            {o.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}

              {questTab === 'side' &&
                sideQuests.map((sq) => {
                  const pct = Math.min(100, Math.round((sq.current / Math.max(1, sq.target)) * 100));
                  return (
                    <div
                      key={sq.definition.id}
                      className={`rounded-md border p-3 ${
                        sq.claimed
                          ? 'border-[#1d4032] bg-[#0e1a16]'
                          : sq.readyToClaim
                          ? 'border-[#d97706] bg-[#1e150c]'
                          : 'border-[#332433] bg-[#15101b]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-0.5">
                        <span className="text-xs font-bold text-[#f7efe6]">
                          {sq.definition.title}
                        </span>
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                            sq.claimed
                              ? 'text-[#6ee7b7]'
                              : sq.readyToClaim
                              ? 'text-[#fbbf24]'
                              : 'text-[#a798a3]'
                          }`}
                        >
                          {sq.claimed
                            ? 'Resgatada'
                            : sq.readyToClaim
                            ? 'Pronta!'
                            : sq.definition.regionLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#b8abb4] mb-2">{sq.definition.summary}</p>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-[#d6cad2]">{sq.stepLabel}</span>
                        <span className="font-mono-num text-[#fde68a]">
                          {sq.current}/{sq.target}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded bg-[#231b2c] overflow-hidden mb-2">
                        <div
                          className={`h-full ${
                            sq.completed ? 'bg-[#10b981]' : 'bg-[#e11d48]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-[#93c5fd] mb-2">
                        Recompensa: +{sq.definition.reward.xp} XP ·{' '}
                        {sq.definition.reward.items
                          .map((r) => `${ITEM_CATALOG[r.itemId]?.name || r.itemId} x${r.qty}`)
                          .join(', ')}
                      </div>
                      {sq.readyToClaim && (
                        <button
                          type="button"
                          onClick={() => onClaimSideQuest(sq.definition.id)}
                          className="min-h-[38px] w-full rounded bg-[#d97706] hover:bg-[#b45309] text-xs font-semibold text-white"
                        >
                          Resgatar Recompensa
                        </button>
                      )}
                    </div>
                  );
                })}

              {questTab === 'endgame' && (
                <div className="space-y-3">
                  {/* Survival Arena: Ondas da Fenda */}
                  <div className="rounded-md border border-[#7f1d1d] bg-[#1b0c14] p-3">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#ffe4e6]">
                        Arena Dimensão X — Ondas da Fenda
                      </span>
                      <span className="font-mono-num text-[10px] text-[#fde68a]">
                        Recorde: Onda {save.survivalBestWave || 0}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#d5c3ca] mb-2.5 leading-snug">
                      Enfrente hordas crescentes na Dimensão X para acumular XP, Fragmentos Dimensionais e bater seu recorde ({save.survivalBestScore || 0} pts).
                    </p>
                    <button
                      type="button"
                      onClick={onStartSurvival}
                      className="min-h-[40px] w-full rounded bg-[#dc2626] hover:bg-[#b91c1c] text-xs font-semibold text-white"
                    >
                      Iniciar Ondas da Fenda
                    </button>
                  </div>

                  {/* Difficulty & New Game+ Controls */}
                  <div className="rounded-md border border-[#3a2842] bg-[#14101d] p-3 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#f7efe6]">Dificuldade da Campanha</span>
                      {ngCycle > 0 && (
                        <span className="font-mono-num text-[10px] font-bold text-[#fbbf24]">
                          NG+{ngCycle} Ativo
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['historia', 'normal', 'pesadelo'] as GameDifficulty[]).map((diff) => {
                        const active = currentDifficulty === diff;
                        return (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => onChangeDifficulty(diff)}
                            className={`min-h-[36px] rounded border text-[11px] font-semibold transition-colors ${
                              active
                                ? 'border-[#ef4444] bg-[#2c0d16] text-white'
                                : 'border-[#2f2538] bg-[#191423] text-[#c7b9c2] hover:border-[#5c3d52]'
                            }`}
                          >
                            {DIFFICULTY_META[diff].label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-[#b4a6b0] leading-snug">
                      {DIFFICULTY_META[currentDifficulty].subtitle}
                    </p>

                    <div className="pt-2 border-t border-[#292033]">
                      {confirmingNgPlus ? (
                        <div className="space-y-2">
                          <p className="text-[11px] text-[#fde68a] leading-snug">
                            Iniciar NG+{ngCycle + 1} (Pesadelo)? Mantém níveis, habilidades, forjas e relíquias; reinicia capítulos, chefes e fendas com +35% desafio e +50% XP.
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmingNgPlus(false)}
                              className="min-h-[36px] rounded border border-[#3a2c40] bg-[#181322] text-[11px] font-semibold text-[#e5dce2]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmingNgPlus(false);
                                onStartNewGamePlus();
                              }}
                              className="min-h-[36px] rounded bg-[#d97706] hover:bg-[#b45309] text-[11px] font-semibold text-white"
                            >
                              Confirmar NG+{ngCycle + 1}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingNgPlus(true)}
                          className="min-h-[38px] w-full rounded border border-[#92400e] bg-[#24160a] hover:bg-[#36210e] text-xs font-semibold text-[#fde68a]"
                        >
                          Iniciar Nova Campanha+ (NG+{ngCycle + 1} Pesadelo)
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Hunting Contracts (8) */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#f5efe8]">
                      Contratos de Caça ({contracts.filter((c) => c.claimed).length}/{contracts.length})
                    </div>
                    {contracts.map((ct) => {
                      const pct = Math.min(100, Math.round((ct.current / Math.max(1, ct.target)) * 100));
                      return (
                        <div
                          key={ct.definition.id}
                          className={`rounded-md border p-3 ${
                            ct.claimed
                              ? 'border-[#1d4032] bg-[#0e1a16]'
                              : ct.readyToClaim
                              ? 'border-[#d97706] bg-[#1e150c]'
                              : 'border-[#332433] bg-[#15101b]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2 mb-0.5">
                            <span className="text-xs font-bold text-[#f7efe6]">
                              {ct.definition.title}
                            </span>
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                                ct.claimed
                                  ? 'text-[#6ee7b7]'
                                  : ct.readyToClaim
                                  ? 'text-[#fbbf24]'
                                  : 'text-[#a798a3]'
                              }`}
                            >
                              {ct.claimed ? 'Pago' : ct.readyToClaim ? 'Pronto!' : ct.definition.regionHint}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#b8abb4] mb-1.5">
                            Alvo: {ct.definition.targetLabel} ({ct.definition.regionHint})
                          </p>
                          <div className="flex items-center justify-between text-[11px] mb-1 font-mono-num">
                            <span className="text-[#d6cad2]">Alvos abatidos</span>
                            <span className="text-[#fde68a]">
                              {ct.current}/{ct.target}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded bg-[#231b2c] overflow-hidden mb-2">
                            <div
                              className={`h-full ${ct.completed ? 'bg-[#10b981]' : 'bg-[#e11d48]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-[#93c5fd] mb-2">
                            Recompensa: +{ct.definition.reward.xp} XP ·{' '}
                            {ct.definition.reward.items
                              .map((r) => `${ITEM_CATALOG[r.itemId]?.name || r.itemId} x${r.qty}`)
                              .join(', ')}
                          </div>
                          {ct.readyToClaim && (
                            <button
                              type="button"
                              onClick={() => onClaimContract(ct.definition.id)}
                              className="min-h-[38px] w-full rounded bg-[#d97706] hover:bg-[#b45309] text-xs font-semibold text-white"
                            >
                              Resgatar Contrato
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. PAUSE, VICTORY & GAME OVER MODALS                                       */
/* -------------------------------------------------------------------------- */
interface PauseModalProps {
  save: SaveGameData;
  appVersion: string;
  playerName?: string | null;
  playerRank?: number | null;
  graphicsQuality: GraphicsQuality;
  preferences: UserPreferences;
  effectiveReducedMotion: boolean;
  checkingUpdate: boolean;
  updateFeedback: string | null;
  hasAvailableUpdate: boolean;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToggleGraphicsQuality: () => void;
  onChangeDifficulty?: (difficulty: GameDifficulty) => void;
  onCheckUpdates: () => void;
  onOpenRanking?: () => void;
  onOpenCredits: () => void;
  onOpenPrivacy: () => void;
  onResume: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

const REDUCED_MOTION_CYCLE: ReducedMotionMode[] = ['system', 'on', 'off'];
const DIALOGUE_SPEED_CYCLE: DialogueSpeed[] = ['normal', 'fast', 'instant'];

function getReducedMotionLabel(mode: ReducedMotionMode, effective: boolean): string {
  if (mode === 'on') return 'Ativo';
  if (mode === 'off') return 'Desligado';
  return effective ? 'Sistema (Ativo)' : 'Sistema';
}

interface AudioAccessibilitySectionProps {
  idPrefix: string;
  graphicsQuality: GraphicsQuality;
  preferences: UserPreferences;
  effectiveReducedMotion: boolean;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToggleGraphicsQuality: () => void;
}

const AudioAccessibilitySection: React.FC<AudioAccessibilitySectionProps> = ({
  idPrefix,
  graphicsQuality,
  preferences,
  effectiveReducedMotion,
  onUpdatePreferences,
  onToggleGraphicsQuality,
}) => {
  const qualityPreset = GRAPHICS_QUALITY_PRESETS[graphicsQuality];
  const musicPct = Math.round(preferences.musicVolume * 100);
  const sfxPct = Math.round(preferences.sfxVolume * 100);

  const cycleReducedMotion = () => {
    const idx = REDUCED_MOTION_CYCLE.indexOf(preferences.reducedMotion);
    const next = REDUCED_MOTION_CYCLE[(idx + 1) % REDUCED_MOTION_CYCLE.length];
    onUpdatePreferences({ reducedMotion: next });
  };

  const cycleDialogueSpeed = () => {
    const idx = DIALOGUE_SPEED_CYCLE.indexOf(preferences.dialogueSpeed);
    const next = DIALOGUE_SPEED_CYCLE[(idx + 1) % DIALOGUE_SPEED_CYCLE.length];
    onUpdatePreferences({ dialogueSpeed: next });
  };

  return (
    <div className="space-y-2.5">
      <section
        aria-label="Áudio e Acessibilidade"
        className="rounded-md border border-[#3a2c40] bg-[#15101d] p-3.5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#f5efe8] tracking-wide">
            Áudio & Acessibilidade
          </h3>
          <button
            type="button"
            aria-pressed={preferences.muted}
            onClick={() => onUpdatePreferences({ muted: !preferences.muted })}
            className={`min-h-[34px] px-2.5 rounded border text-[11px] font-semibold transition-colors ${
              preferences.muted
                ? 'border-[#e11d48] bg-[#2a0c16] text-[#fda4af]'
                : 'border-[#3a2c40] bg-[#1d1728] text-[#e5dce2] hover:border-[#6e404e]'
            }`}
          >
            {preferences.muted ? 'Silenciado' : 'Som Ativo'}
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between text-[11px] text-[#cfc2cb]">
              <label htmlFor={`${idPrefix}-music-vol`}>Volume da Música</label>
              <span className="font-mono-num text-[#f5efe8]">{musicPct}%</span>
            </div>
            <input
              id={`${idPrefix}-music-vol`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={musicPct}
              disabled={preferences.muted}
              onChange={(e) =>
                onUpdatePreferences({ musicVolume: Number(e.target.value) / 100 })
              }
              className="game-slider disabled:opacity-45"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] text-[#cfc2cb]">
              <label htmlFor={`${idPrefix}-sfx-vol`}>Volume dos Efeitos</label>
              <span className="font-mono-num text-[#f5efe8]">{sfxPct}%</span>
            </div>
            <input
              id={`${idPrefix}-sfx-vol`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={sfxPct}
              disabled={preferences.muted}
              onChange={(e) =>
                onUpdatePreferences({ sfxVolume: Number(e.target.value) / 100 })
              }
              className="game-slider disabled:opacity-45"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={effectiveReducedMotion}
            onClick={cycleReducedMotion}
            className={`min-h-[44px] rounded border px-2.5 py-1.5 text-left transition-colors ${
              effectiveReducedMotion
                ? 'border-[#38bdf8] bg-[#102130] text-[#e0f2fe]'
                : 'border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c]'
            }`}
          >
            <div className="text-[10px] text-[#a798a3] leading-tight">Movimento Reduzido</div>
            <div className="text-[11px] font-semibold leading-tight mt-0.5">
              {getReducedMotionLabel(preferences.reducedMotion, effectiveReducedMotion)}
            </div>
          </button>

          <button
            type="button"
            aria-pressed={preferences.visualCues}
            onClick={() => onUpdatePreferences({ visualCues: !preferences.visualCues })}
            className={`min-h-[44px] rounded border px-2.5 py-1.5 text-left transition-colors ${
              preferences.visualCues
                ? 'border-[#10b981] bg-[#0e221c] text-[#d1fae5]'
                : 'border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c]'
            }`}
          >
            <div className="text-[10px] text-[#a798a3] leading-tight">Sinais Visuais</div>
            <div className="text-[11px] font-semibold leading-tight mt-0.5">
              {preferences.visualCues ? 'Ativos' : 'Desligados'}
            </div>
          </button>

          <button
            type="button"
            aria-pressed={preferences.largeText}
            onClick={() => onUpdatePreferences({ largeText: !preferences.largeText })}
            className={`min-h-[44px] rounded border px-2.5 py-1.5 text-left transition-colors ${
              preferences.largeText
                ? 'border-[#f59e0b] bg-[#24190c] text-[#fef3c7]'
                : 'border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c]'
            }`}
          >
            <div className="text-[10px] text-[#a798a3] leading-tight">Tamanho do Texto</div>
            <div className="text-[11px] font-semibold leading-tight mt-0.5">
              {preferences.largeText ? 'Maior' : 'Padrão'}
            </div>
          </button>

          <button
            type="button"
            aria-pressed={preferences.reduceFlashing}
            onClick={() => onUpdatePreferences({ reduceFlashing: !preferences.reduceFlashing })}
            className={`min-h-[44px] rounded border px-2.5 py-1.5 text-left transition-colors ${
              preferences.reduceFlashing
                ? 'border-[#e11d48] bg-[#2a0c16] text-[#ffe4e6]'
                : 'border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c]'
            }`}
          >
            <div className="text-[10px] text-[#a798a3] leading-tight">Reduzir Flashes</div>
            <div className="text-[11px] font-semibold leading-tight mt-0.5">
              {preferences.reduceFlashing ? 'Ativo' : 'Desligado'}
            </div>
          </button>

          <button
            type="button"
            onClick={cycleDialogueSpeed}
            aria-label={`Velocidade do diálogo: ${getDialogueSpeedLabel(preferences.dialogueSpeed)}`}
            className="min-h-[44px] rounded border border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c] px-2.5 py-1.5 text-left transition-colors"
          >
            <div className="text-[10px] text-[#a798a3] leading-tight">Diálogo</div>
            <div className="text-[11px] font-semibold leading-tight mt-0.5 text-[#f5efe8]">
              {getDialogueSpeedLabel(preferences.dialogueSpeed)}
            </div>
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={onToggleGraphicsQuality}
        aria-label={`Alternar qualidade gráfica (atual: ${qualityPreset.label})`}
        className="min-h-[46px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] px-3.5 py-2 text-left transition-colors"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#f2ece4]">
          <span>Qualidade Gráfica</span>
          <span
            className={`font-mono-num text-[11px] ${
              graphicsQuality === 'high' ? 'text-[#93c5fd]' : 'text-[#6ee7b7]'
            }`}
          >
            {qualityPreset.label}
          </span>
        </div>
        <div className="text-[10px] text-[#a99ba6] mt-0.5 leading-snug a11y-readable-sm">
          {qualityPreset.description}
        </div>
      </button>
    </div>
  );
};

interface OptionsModalProps {
  appVersion: string;
  graphicsQuality: GraphicsQuality;
  preferences: UserPreferences;
  effectiveReducedMotion: boolean;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToggleGraphicsQuality: () => void;
  onClose: () => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  appVersion,
  graphicsQuality,
  preferences,
  effectiveReducedMotion,
  onUpdatePreferences,
  onToggleGraphicsQuality,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Opções de Áudio, Visual e Acessibilidade"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2 className="font-display text-xl font-bold text-[#f7efe6]">Opções</h2>
          <span className="font-mono-num text-xs text-[#b8abb4]">v{appVersion}</span>
        </div>
        <p className="text-xs text-[#cfc2cb] mb-4 leading-relaxed a11y-readable-sm">
          Suas preferências de som, legenda visual, velocidade de diálogo e qualidade gráfica são salvas automaticamente neste dispositivo.
        </p>

        <AudioAccessibilitySection
          idPrefix="title-pref"
          graphicsQuality={graphicsQuality}
          preferences={preferences}
          effectiveReducedMotion={effectiveReducedMotion}
          onUpdatePreferences={onUpdatePreferences}
          onToggleGraphicsQuality={onToggleGraphicsQuality}
        />

        <div className="mt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Concluir Opções
          </button>
        </div>
      </div>
    </div>
  );
};

interface CreditsModalProps {
  appVersion: string;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ appVersion, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Créditos e Informações da Versão"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2 className="font-display text-xl font-bold text-[#f7efe6]">Créditos</h2>
          <span className="font-mono-num text-xs text-[#fca5a5]">v{appVersion}</span>
        </div>

        <div className="space-y-3 text-xs text-[#d6cad2] leading-relaxed a11y-readable-sm">
          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Arte & Direção Visual</div>
            <p>
              Pixel art procedural 16-bit (grade de 48×48 px, escala inteira e paletas por bioma) renderizada em Canvas 2D sob a Bíblia Visual do projeto.
            </p>
          </div>

          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Trilha & Efeitos Sonoros</div>
            <p>
              Sintetizador procedural em tempo real via Web Audio API com progressões originais inspiradas no synthwave dos anos 80, sem amostras ou melodias protegidas.
            </p>
          </div>

          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Tecnologia & Tipografia</div>
            <p>
              React, TypeScript, Vite, Tailwind CSS e Capacitor. Fontes: Cinzel, Plus Jakarta Sans e JetBrains Mono (SIL Open Font License).
            </p>
          </div>

          <div className="rounded-md border border-[#5c1c2a] bg-[#210d14] p-3 text-[#fecdd3]">
            <div className="font-semibold text-[#fda4af] mb-0.5">Aviso de Projeto Não Oficial</div>
            <p>
              Protótipo educacional/homenagem independente, sem fins comerciais e sem afiliação à Netflix ou aos criadores oficiais.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <a
            href={`${import.meta.env.BASE_URL}sobre.html`}
            className="min-h-[44px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4] flex items-center justify-center no-underline"
          >
            Página Pública, Screenshots &amp; Suporte
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Fechar Créditos
          </button>
        </div>
      </div>
    </div>
  );
};

interface PrivacyModalProps {
  appVersion: string;
  hasSavedGame: boolean;
  onEraseLocalData: () => void;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({
  appVersion,
  hasSavedGame,
  onEraseLocalData,
  onClose,
}) => {
  const [confirmingErase, setConfirmingErase] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (confirmingErase) {
          setConfirmingErase(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmingErase, onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Privacidade, Segurança e Dados Locais"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2 className="font-display text-xl font-bold text-[#f7efe6]">Privacidade & Dados</h2>
          <span className="font-mono-num text-xs text-[#fca5a5]">v{appVersion}</span>
        </div>

        <div className="space-y-3 text-xs text-[#d6cad2] leading-relaxed a11y-readable-sm">
          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Armazenamento 100% Local</div>
            <p>
              Seu progresso de campanha, backup automático e preferências de áudio, acessibilidade e gráficos ficam salvos apenas neste dispositivo (localStorage). Não há contas, anúncios, cookies próprios ou telemetria.
            </p>
          </div>

          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Conexões Externas Auditadas</div>
            <p>
              O jogo consulta apenas Google Fonts para tipografia e, nos APKs compilados via GitHub Actions, a API pública do GitHub Releases (HTTPS) para verificar novas versões — sem enviar saves ou dados pessoais.
            </p>
          </div>

          <div className="rounded-md border border-[#2f2438] bg-[#16111e] p-3">
            <div className="font-semibold text-[#f5efe8] mb-1">Faixa Indicativa & Contato</div>
            <p>
              Suspense sobrenatural e combate estilizado em pixel art (recomendação informativa 12+). Política completa em <span className="font-mono-num text-[#f5efe8]">PRIVACY.md</span>; dúvidas ou solicitações via Issues do repositório no GitHub.
            </p>
          </div>

          <div className="rounded-md border border-[#5c1c2a] bg-[#210d14] p-3 space-y-2.5">
            <div>
              <div className="font-semibold text-[#fda4af] mb-0.5">Seus Dados neste Dispositivo</div>
              <p className="text-[#fecdd3]">
                {hasSavedGame
                  ? 'Existe uma campanha salva localmente. Você pode apagar todo o progresso, backups e preferências agora.'
                  : 'Você pode limpar imediatamente todas as preferências e chaves locais gravadas por este jogo.'}
              </p>
            </div>

            {confirmingErase ? (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold text-[#fde68a]">
                  Confirmar exclusão definitiva de todo o save local e preferências?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingErase(false)}
                    className="min-h-[42px] rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    data-testid="confirm-erase-local-data"
                    onClick={() => {
                      setConfirmingErase(false);
                      onEraseLocalData();
                    }}
                    className="min-h-[42px] rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-xs font-semibold text-white"
                  >
                    Apagar Tudo
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                data-testid="erase-local-data-btn"
                onClick={() => setConfirmingErase(true)}
                className="min-h-[42px] w-full rounded-md border border-[#9f1239] bg-[#31101b] hover:bg-[#471626] text-xs font-semibold text-[#fecdd3]"
              >
                Apagar Todos os Dados Locais
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Fechar Privacidade
          </button>
        </div>
      </div>
    </div>
  );
};

export const PauseModal: React.FC<PauseModalProps> = ({
  save,
  appVersion,
  playerName,
  playerRank,
  graphicsQuality,
  preferences,
  effectiveReducedMotion,
  checkingUpdate,
  updateFeedback,
  hasAvailableUpdate,
  onUpdatePreferences,
  onToggleGraphicsQuality,
  onChangeDifficulty,
  onCheckUpdates,
  onOpenRanking,
  onOpenCredits,
  onOpenPrivacy,
  onResume,
  onExportJson,
  onImportJson,
  onRestart,
  onReturnTitle,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const restartConfirmRef = useRef<HTMLDivElement | null>(null);
  const [confirmingRestart, setConfirmingRestart] = useState(false);

  useEffect(() => {
    if (confirmingRestart) {
      restartConfirmRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [confirmingRestart]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset value immediately so the same file can be re-selected if needed
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      onImportJson('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      } else {
        onImportJson('');
      }
    };
    reader.onerror = () => {
      onImportJson('');
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Jogo Pausado"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <h2 className="font-display text-2xl font-bold text-[#f7efe6] text-center mb-1">
          Pausado
        </h2>
        <p className="text-xs text-[#b8abb4] text-center mb-1 a11y-readable-sm">
          {GAME_MAPS[save.currentMap].name} · Capítulo {save.chapter} ·{' '}
          <span className="font-mono-num text-[#d8cbd3]">v{appVersion}</span>
        </p>
        {playerName && (
          <p className="text-[11px] text-[#fde68a] text-center mb-4 font-semibold">
            Jogador: {playerName}
            {playerRank != null ? ` · #${playerRank} no Ranking` : ''}
          </p>
        )}
        {!playerName && <div className="mb-3" />}

        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="rounded bg-[#171220] border border-[#2c2234] py-2">
            <div className="text-[10px] text-[#a698a3]">Inimigos</div>
            <div className="font-mono-num text-base font-bold text-white">
              {save.stats.enemiesDefeated}
            </div>
          </div>
          <div className="rounded bg-[#171220] border border-[#2c2234] py-2">
            <div className="text-[10px] text-[#a698a3]">Mapas</div>
            <div className="font-mono-num text-base font-bold text-white">
              {save.discoveredMaps.length}/{WORLD_MAP_NODES.length}
            </div>
          </div>
          <div className="rounded bg-[#171220] border border-[#2c2234] py-2">
            <div className="text-[10px] text-[#a698a3]">Pontos</div>
            <div className="font-mono-num text-base font-bold text-[#fde68a]">
              {save.stats.score}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Retomar Jogo
          </button>

          {onChangeDifficulty && (
            <div className="rounded-md border border-[#3a2c40] bg-[#15101d] p-3">
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#f5efe8]">
                  Dificuldade {save.ngPlusCycle ? `· NG+${save.ngPlusCycle}` : ''}
                </span>
                <span className="text-[10px] text-[#b8abb4]">
                  {DIFFICULTY_META[save.difficulty || 'normal'].label}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['historia', 'normal', 'pesadelo'] as GameDifficulty[]).map((diff) => {
                  const active = (save.difficulty || 'normal') === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onChangeDifficulty(diff)}
                      className={`min-h-[36px] rounded border text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#ef4444] bg-[#2a0c16] text-white'
                          : 'border-[#2f2538] bg-[#191423] text-[#d5c8d1] hover:border-[#553e5c]'
                      }`}
                    >
                      {DIFFICULTY_META[diff].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <AudioAccessibilitySection
            idPrefix="pref"
            graphicsQuality={graphicsQuality}
            preferences={preferences}
            effectiveReducedMotion={effectiveReducedMotion}
            onUpdatePreferences={onUpdatePreferences}
            onToggleGraphicsQuality={onToggleGraphicsQuality}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportJson}
              className="min-h-[44px] rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4]"
            >
              Exportar Save JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[44px] rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4]"
            >
              Importar Save JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={onCheckUpdates}
            className={`min-h-[44px] w-full rounded-md border text-xs font-semibold transition-colors ${
              hasAvailableUpdate
                ? 'border-[#f59e0b] bg-[#2a1a0c] hover:bg-[#3a2410] text-[#fde68a]'
                : 'border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-[#f2ece4]'
            }`}
          >
            {checkingUpdate
              ? 'Verificando Atualizações...'
              : hasAvailableUpdate
              ? 'Instalar Atualização Disponível'
              : 'Verificar Atualizações'}
          </button>
          {updateFeedback && (
            <p className="text-[11px] text-center text-[#d6c9d2] leading-snug px-1">
              {updateFeedback}
            </p>
          )}
          {confirmingRestart ? (
            <div
              ref={restartConfirmRef}
              className="rounded-md border border-[#9f1239] bg-[#210c14] p-3 space-y-2"
            >
              <p className="text-xs text-[#fecdd3] text-center leading-snug">
                Reiniciar do Capítulo 1? O progresso salvo atual será substituído.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingRestart(false)}
                  className="min-h-[42px] rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingRestart(false);
                    onRestart();
                  }}
                  className="min-h-[42px] rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-xs font-semibold text-white"
                >
                  Confirmar Reinício
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingRestart(true)}
              className="min-h-[44px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-sm font-semibold text-[#f2ece4]"
            >
              Reiniciar Campanha
            </button>
          )}
          <div className="grid grid-cols-4 gap-1">
            {onOpenRanking && (
              <button
                type="button"
                onClick={onOpenRanking}
                className="min-h-[44px] w-full rounded-md text-xs font-semibold text-[#fde68a] hover:text-white"
              >
                Ranking
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCredits}
              className="min-h-[44px] w-full rounded-md text-xs font-medium text-[#b8abb4] hover:text-white"
            >
              Créditos
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="min-h-[44px] w-full rounded-md text-xs font-medium text-[#b8abb4] hover:text-white"
            >
              Privacidade
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="min-h-[44px] w-full rounded-md text-xs font-medium text-[#b8abb4] hover:text-white"
            >
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  summary: RunSummarySnapshot;
  playerName?: string | null;
  playerRank?: number | null;
  onOpenRanking?: () => void;
  onRetry: () => void;
  onStartNewGamePlus?: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  playerName,
  playerRank,
  onOpenRanking,
  onRetry,
  onStartNewGamePlus,
  onReturnTitle,
}) => {
  const isVictory = summary.outcome === 'victory';
  const mins = Math.floor(summary.elapsedSeconds / 60);
  const secs = summary.elapsedSeconds % 60;
  const timeFmt = `${mins}m ${String(secs).padStart(2, '0')}s`;
  const resolvedPlayer = playerName || summary.playerName;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Vitória — Fenda Selada' : 'Fim de Jogo'}
    >
      <div
        className={`w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border p-6 shadow-2xl shadow-black ${
          isVictory ? 'border-[#f59e0b]' : 'border-[#9f1239]'
        }`}
        style={{ backgroundColor: '#100b13' }}
      >
        <h2
          className={`font-display text-2xl font-bold text-center mb-1 ${
            isVictory ? 'text-[#fde68a]' : 'text-[#fca5a5]'
          }`}
        >
          {isVictory ? 'Hawkins Foi Salva!' : 'Consumido Pelo Mundo Invertido'}
        </h2>
        <p className="text-xs text-[#c7b9c2] text-center mb-2">
          {isVictory
            ? 'Vecna caiu e a grande fenda sob a Casa Creel foi selada.'
            : `${summary.characterName} (Nv.${summary.characterLevel}) tombou no Capítulo ${summary.chapterReached}.`}
        </p>
        {resolvedPlayer && (
          <p className="text-xs font-semibold text-[#fde68a] text-center mb-4">
            Jogador: {resolvedPlayer}
            {playerRank != null ? ` · Posição #${playerRank} no Ranking` : ''}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5 mb-5 text-center">
          <div className="rounded bg-[#181220] border border-[#2d2236] py-2.5 px-1">
            <div className="text-[10px] text-[#a698a3]">
              {isVictory ? 'Tempo' : 'Capítulo'}
            </div>
            <div className="font-mono-num text-base font-bold text-white">
              {isVictory ? timeFmt : `${summary.chapterReached}/${TOTAL_CHAPTERS}`}
            </div>
          </div>
          <div className="rounded bg-[#181220] border border-[#2d2236] py-2.5 px-1">
            <div className="text-[10px] text-[#a698a3]">Criaturas</div>
            <div className="font-mono-num text-base font-bold text-white">
              {summary.enemiesDefeated}
            </div>
          </div>
          <div className="rounded bg-[#181220] border border-[#2d2236] py-2.5 px-1">
            <div className="text-[10px] text-[#a698a3]">Pontuação</div>
            <div className="font-mono-num text-base font-bold text-[#fde68a]">
              {summary.score}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isVictory && onStartNewGamePlus && (
            <button
              type="button"
              onClick={onStartNewGamePlus}
              className="min-h-[48px] w-full rounded-md bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold"
            >
              Nova Campanha+ (NG+ Pesadelo)
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="min-h-[48px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            {isVictory ? 'Jogar Novamente' : 'Tentar Novamente no Checkpoint'}
          </button>
          {onOpenRanking && (
            <button
              type="button"
              onClick={onOpenRanking}
              className="min-h-[44px] w-full rounded-md border border-[#b45309] bg-[#22150a] hover:bg-[#311e0d] text-xs font-semibold text-[#fde68a]"
            >
              Ver Ranking de Hawkins
            </button>
          )}
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[44px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#e6dce3]"
          >
            Voltar ao Menu Principal
          </button>
        </div>
      </div>
    </div>
  );
};
