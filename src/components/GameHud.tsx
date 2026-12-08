import React, { useRef, useState } from 'react';
import { CHARACTERS } from '../game/characters';
import type { HudSnapshot } from '../game/engine';
import { getPortraitDataUrl } from '../game/pixelArt';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenInventory: () => void;
  onOpenCharacters: () => void;
  onOpenWorldMap: () => void;
  onPause: () => void;
  onJoystickChange: (nx: number, ny: number) => void;
  onAttack: () => void;
  onDodge: () => void;
  onSpecial: () => void;
  onInteract: () => void;
  onQuickHeal: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onOpenInventory,
  onOpenCharacters,
  onOpenWorldMap,
  onPause,
  onJoystickChange,
  onAttack,
  onDodge,
  onSpecial,
  onInteract,
  onQuickHeal,
}) => {
  const charDef = CHARACTERS[hud.characterId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(0, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  // Virtual Analog Joystick state
  const joyRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickChange(dx / maxRadius, dy / maxRadius);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const blurAndCall = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    fn();
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR CLUSTERS */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        {/* TOP-LEFT: Character Vitality, Energy & Level Cluster */}
        <div
          className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 rounded-md border border-[#3a222b] px-2 py-1.5 sm:px-2.5 sm:py-2 shadow-lg shadow-black/70"
          style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={blurAndCall(onOpenCharacters)}
            aria-label={`Trocar personagem ou evoluir ${charDef.name}`}
            className="relative h-9 w-9 sm:h-11 sm:w-11 shrink-0 rounded-sm border border-[#7f1d1d] overflow-hidden focus-visible:outline-2 focus-visible:outline-[#ef4444]"
          >
            <img
              src={getPortraitDataUrl(hud.characterId)}
              alt={charDef.name}
              className="h-full w-full pixel-canvas object-cover"
            />
            {hud.skillPoints > 0 && (
              <span className="absolute -bottom-0.5 -right-0.5 bg-[#f59e0b] text-[#090910] font-mono-num text-[9px] font-bold px-1 leading-tight">
                +{hud.skillPoints}
              </span>
            )}
          </button>

          <div className="w-[106px] sm:w-[164px]">
            <div className="flex items-baseline justify-between gap-1 text-xs leading-none mb-1.5">
              <span className="font-semibold text-[#f5efe8] truncate max-w-[74px] sm:max-w-[105px]">
                {charDef.name.split(' ')[0]}
              </span>
              <span className="font-mono-num text-[10px] sm:text-[11px] text-[#e8b4bc]">
                Nv.{hud.level}
              </span>
            </div>

            {/* HP Bar with delayed trailing ghost bar */}
            <div className="relative h-3 w-full bg-[#1f1319] border border-[#3f1d27] overflow-hidden mb-1">
              <div
                className="absolute inset-y-0 left-0 bg-[#fbbf24]"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-[#dc2626]"
                style={{ width: `${hpPct}%` }}
              />
              <span className="relative z-10 flex h-full items-center justify-between px-1.5 font-mono-num text-[9px] font-bold text-white hud-text-stroke">
                <span>HP</span>
                <span>
                  {hud.hp}/{hud.maxHp}
                </span>
              </span>
            </div>

            {/* Energy Bar */}
            <div className="relative h-2.5 w-full bg-[#101926] border border-[#1e344d] overflow-hidden mb-1">
              <div
                className="absolute inset-y-0 left-0 bg-[#38bdf8]"
                style={{ width: `${enPct}%` }}
              />
              <span className="relative z-10 flex h-full items-center justify-between px-1.5 font-mono-num text-[8px] font-bold text-white hud-text-stroke">
                <span>EN</span>
                <span>
                  {hud.energy}/{hud.maxEnergy}
                </span>
              </span>
            </div>

            {/* Thin XP bar */}
            <div className="h-1 w-full bg-[#1c1a26] overflow-hidden">
              <div className="h-full bg-[#fbbf24]" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        {/* TOP-CENTER: Active Boss Bar OR Current Map & Campaign Objective */}
        <div className="hidden md:flex flex-col items-center max-w-md px-3">
          {hud.activeBoss ? (
            <div
              className="w-[340px] rounded-md border border-[#9f1239] px-3.5 py-2 shadow-lg shadow-black/80"
              style={{ backgroundColor: 'rgba(18, 7, 13, 0.92)' }}
            >
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-display font-bold text-[#ffe4e6] tracking-wide">
                  {hud.activeBoss.name}
                </span>
                <span className="font-mono-num text-[11px] text-[#fda4af]">
                  Fase {hud.activeBoss.phase} {hud.activeBoss.shielded ? '· Escudo Ativo' : ''}
                </span>
              </div>
              <div className="h-3 w-full bg-[#240a14] border border-[#7f1d1d] overflow-hidden">
                <div
                  className="h-full bg-[#e11d48] transition-all duration-100"
                  style={{
                    width: `${Math.max(0, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              className="rounded-md border border-[#2c2536] px-3.5 py-1.5 text-center shadow-md shadow-black/70"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.84)' }}
            >
              <div className="font-display text-xs font-semibold text-[#f5efe8] tracking-wide">
                {hud.mapName}
              </div>
              <div className="text-[11px] text-[#d5c7cc] truncate max-w-[340px]">
                Cap. {hud.chapter} · {hud.objectiveText}
              </div>
              {hud.objectiveRouteHint && (
                <div className="text-[10px] font-medium text-[#fcd34d] truncate max-w-[340px] mt-0.5">
                  {hud.objectiveRouteHint}
                </div>
              )}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Utility Square Buttons + Compact Live Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onOpenCharacters)}
              aria-label="Personagens e Árvore de Evolução"
              title="Personagens [C]"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onOpenInventory)}
              aria-label="Inventário e Documentos"
              title="Inventário [I]"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="7" width="16" height="13" rx="2" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                <path d="M9 13h6" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onOpenWorldMap)}
              aria-label="Mapa de Hawkins e Missões"
              title="Mapa e Missões [Tab]"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
                <path d="M9 4v14M15 6v14" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onToggleMute)}
              aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              title="Áudio [M]"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#f87171]" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M22 9l-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M18.5 5.5a9 9 0 0 1 0 13" />
                </svg>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onPause)}
              aria-label="Pausar jogo"
              title="Pausa [P]"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>
          </div>

          {/* Live Compact Minimap (Desktop/Tablet) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={blurAndCall(onOpenWorldMap)}
            aria-label="Abrir mapa completo"
            className="hidden sm:block rounded-md border border-[#3a222b] p-1 shadow-lg shadow-black/75 hover:border-[#ef4444]"
            style={{ backgroundColor: 'rgba(9, 8, 14, 0.88)' }}
          >
            <svg
              viewBox={`0 0 ${hud.minimap.width} ${hud.minimap.height}`}
              className="w-[116px] h-[82px] block"
            >
              <rect width={hud.minimap.width} height={hud.minimap.height} fill="#12111d" />
              {hud.minimap.terrainUrl && (
                <image
                  href={hud.minimap.terrainUrl}
                  x="0"
                  y="0"
                  width={hud.minimap.width}
                  height={hud.minimap.height}
                  preserveAspectRatio="none"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
              {hud.minimap.portals.map((p, idx) => (
                <circle key={`pt-${idx}`} cx={p.tx} cy={p.ty} r="1.2" fill="#38bdf8" />
              ))}
              {hud.minimap.interactables.map((it, idx) => (
                <rect
                  key={`it-${idx}`}
                  x={it.tx - 0.7}
                  y={it.ty - 0.7}
                  width="1.4"
                  height="1.4"
                  fill={it.kind === 'checkpoint' ? '#34d399' : '#fbbf24'}
                />
              ))}
              {hud.minimap.enemies.map((e, idx) => (
                <circle
                  key={`en-${idx}`}
                  cx={e.tx}
                  cy={e.ty}
                  r={e.isBoss ? '1.6' : '0.9'}
                  fill="#f43f5e"
                />
              ))}
              {hud.minimap.objectiveTarget && (
                <g>
                  <circle
                    cx={hud.minimap.objectiveTarget.tx}
                    cy={hud.minimap.objectiveTarget.ty}
                    r="2.3"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="0.55"
                    opacity="0.88"
                  />
                  <circle
                    cx={hud.minimap.objectiveTarget.tx}
                    cy={hud.minimap.objectiveTarget.ty}
                    r="1.05"
                    fill="#fbbf24"
                  />
                </g>
              )}
              <circle
                cx={hud.minimap.playerTx}
                cy={hud.minimap.playerTy}
                r="1.3"
                fill="#ffffff"
                stroke="#ef4444"
                strokeWidth="0.45"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile compact objective/boss bar right under top row */}
      <div className="md:hidden mt-1.5 flex justify-center">
        {hud.activeBoss ? (
          <div
            className="w-full max-w-[300px] rounded border border-[#9f1239] px-2.5 py-1"
            style={{ backgroundColor: 'rgba(18, 7, 13, 0.9)' }}
          >
            <div className="flex justify-between text-[10px] font-semibold text-[#ffe4e6] mb-0.5">
              <span>{hud.activeBoss.name}</span>
              <span className="font-mono-num">Fase {hud.activeBoss.phase}</span>
            </div>
            <div className="h-2 w-full bg-[#240a14] overflow-hidden">
              <div
                className="h-full bg-[#e11d48]"
                style={{
                  width: `${Math.max(0, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div
            className="rounded border border-[#2c2536] px-2.5 py-1 text-[11px] text-[#e2d9d0] max-w-[92vw] text-center"
            style={{ backgroundColor: 'rgba(11, 9, 16, 0.84)' }}
          >
            <div className="truncate">
              <span className="font-semibold">{hud.mapName}</span> · {hud.objectiveText}
            </div>
            {hud.objectiveRouteHint && (
              <div className="text-[10px] text-[#fcd34d] truncate">{hud.objectiveRouteHint}</div>
            )}
          </div>
        )}
      </div>

      {/* Spacer keeping central playfield 100% open */}
      <div className="flex-1" />

      {/* BOTTOM CORNERS: Mobile Virtual Joystick (Left) + Action Buttons (Right) */}
      <div className="flex items-end justify-between pb-1 sm:pb-2">
        {/* Virtual Analog Joystick */}
        <div
          ref={joyRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Joystick virtual de movimento"
          className="pointer-events-auto relative flex h-[112px] w-[112px] items-center justify-center rounded-full border-2 border-[#47303c] touch-none"
          style={{ backgroundColor: 'rgba(11, 9, 16, 0.62)' }}
        >
          <div className="absolute h-20 w-20 rounded-full border border-[#3a2531]/70 pointer-events-none" />
          <div
            className="h-12 w-12 rounded-full border-2 border-[#ef4444] shadow-md shadow-black/80 pointer-events-none"
            style={{
              backgroundColor: 'rgba(185, 28, 28, 0.72)',
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>

        {/* Right Thumb Action Cluster */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Contextual Interact Button */}
          {hud.interactPrompt && (
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onInteract)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#fbbf24] text-[#fef3c7] font-semibold text-xs shadow-lg shadow-black/80 active:scale-95 transition-transform"
              style={{ backgroundColor: 'rgba(32, 22, 10, 0.92)' }}
            >
              Interagir · {hud.interactPrompt}
            </button>
          )}

          <div className="flex items-end gap-2">
            {/* Quick-Heal Button */}
            {hud.quickHealItem && (
              <button
                type="button"
                tabIndex={-1}
                onClick={blurAndCall(onQuickHeal)}
                aria-label={
                  hud.curseActive
                    ? `Curar maldição com ${hud.quickHealItem.name}`
                    : `Cura rápida: ${hud.quickHealItem.name} (x${hud.quickHealItem.quantity})`
                }
                title={`${hud.quickHealItem.name} (x${hud.quickHealItem.quantity}) [H]`}
                className={`relative flex h-[48px] w-[48px] flex-col items-center justify-center rounded-full border-2 shadow-lg shadow-black/80 active:scale-90 transition-transform ${
                  hud.curseActive || hpPct < 45
                    ? 'border-[#fbbf24] text-[#fef3c7]'
                    : 'border-[#10b981] text-[#d1fae5]'
                }`}
                style={{
                  backgroundColor:
                    hud.curseActive || hpPct < 45
                      ? 'rgba(54, 24, 10, 0.9)'
                      : 'rgba(8, 30, 24, 0.88)',
                }}
              >
                <span className="text-[10px] font-bold leading-none">CURA</span>
                <span className="font-mono-num text-[9px] text-[#6ee7b7] mt-0.5">H</span>
                <span className="absolute -top-1 -right-1 rounded-full bg-[#10b981] px-1.5 py-0.5 font-mono-num text-[9px] font-bold leading-none text-[#04120e]">
                  {hud.quickHealItem.quantity}
                </span>
              </button>
            )}

            {/* Dodge Roll Button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onDodge)}
              aria-label="Esquivar"
              className="flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border-2 border-[#38bdf8] text-[#e0f2fe] shadow-lg shadow-black/80 active:scale-90 transition-transform"
              style={{ backgroundColor: 'rgba(12, 24, 38, 0.86)' }}
            >
              <span className="text-[11px] font-bold leading-none">ESQ</span>
              <span className="font-mono-num text-[9px] text-[#7dd3fc] mt-0.5">Shift</span>
            </button>

            {/* Special Ability Button with live Cooldown */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onSpecial)}
              aria-label={`Habilidade Especial: ${charDef.specialName}`}
              className={`flex h-[60px] w-[60px] flex-col items-center justify-center rounded-full border-2 shadow-lg shadow-black/80 active:scale-90 transition-transform ${
                hud.specialCooldown > 0
                  ? 'border-[#523b45] text-[#a3949c]'
                  : 'border-[#f59e0b] text-[#fef3c7]'
              }`}
              style={{ backgroundColor: 'rgba(28, 16, 12, 0.88)' }}
            >
              <span className="text-[11px] font-bold leading-none">
                {hud.specialCooldown > 0 ? `${hud.specialCooldown.toFixed(1)}s` : 'ESP'}
              </span>
              <span className="font-mono-num text-[9px] text-[#fcd34d] mt-0.5">Q</span>
            </button>

            {/* Primary Attack Button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onAttack)}
              aria-label={`Atacar com ${charDef.weaponName}`}
              className="flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-2 border-[#ef4444] text-white shadow-xl shadow-black/85 active:scale-90 transition-transform"
              style={{ backgroundColor: 'rgba(153, 27, 27, 0.88)' }}
            >
              <span className="text-xs font-bold leading-none">ATACAR</span>
              <span className="font-mono-num text-[9px] text-[#fecdd3] mt-1">Espaço</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
