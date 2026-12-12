import React, { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/characters';
import type { HudSnapshot } from '../game/engine';
import { getPortraitDataUrl } from '../game/pixelArt';
import type { VisualSoundCue } from '../game/preferences';

function triggerHaptic(ms: number): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore platforms that disallow vibration
    }
  }
}

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  soundCue: VisualSoundCue | null;
  notice?: { text: string; tone: 'info' | 'warning' | 'success' } | null;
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
  onStopSurvival?: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  soundCue,
  notice,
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
  onStopSurvival,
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
  const [joyActive, setJoyActive] = useState(false);

  // Release virtual stick automatically if window blurs or tab hides
  useEffect(() => {
    const resetStick = () => {
      if (activePointerId.current !== null) {
        activePointerId.current = null;
        setJoyActive(false);
        setKnobOffset({ x: 0, y: 0 });
        onJoystickChange(0, 0);
      }
    };
    window.addEventListener('blur', resetStick);
    document.addEventListener('visibilitychange', resetStick);
    return () => {
      window.removeEventListener('blur', resetStick);
      document.removeEventListener('visibilitychange', resetStick);
    };
  }, [onJoystickChange]);

  const updateStick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxRadius = Math.max(28, rect.width * 0.34);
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
    const normX = dx / maxRadius;
    const normY = dy / maxRadius;
    if (Math.hypot(normX, normY) < 0.12) {
      onJoystickChange(0, 0);
    } else {
      onJoystickChange(normX, normY);
    }
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    setJoyActive(true);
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
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const blurAndCall = (fn: () => void, hapticMs = 0) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    if (hapticMs > 0) triggerHaptic(hapticMs);
    fn();
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between safe-pad-hud">
      {/* TOP BAR CLUSTERS */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        {/* TOP-LEFT: Character Vitality, Energy & Level Cluster */}
        <div
          className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 rounded-md border border-[#3a222b] px-1.5 py-1.5 sm:px-2.5 sm:py-2 shadow-lg shadow-black/70"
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

          <div className="w-[92px] sm:w-[164px]">
            <div className="flex items-baseline justify-between gap-1 text-xs leading-none mb-1.5">
              <span className="font-semibold text-[#f5efe8] truncate max-w-[60px] sm:max-w-[95px]">
                {charDef.name.split(' ')[0]}
              </span>
              <span className="font-mono-num text-[10px] sm:text-[11px] text-[#e8b4bc] shrink-0">
                Nv.{hud.level}
                {(hud.ngPlusCycle || 0) > 0
                  ? ` · NG+${hud.ngPlusCycle}`
                  : hud.difficulty === 'pesadelo'
                  ? ' · Pes.'
                  : hud.difficulty === 'historia'
                  ? ' · Hist.'
                  : ''}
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

            {/* Active Combat Buff / Curse Micro-tags */}
            {(hud.shieldActive || hud.speedBuffActive || hud.curseActive) && (
              <div className="mt-1 flex flex-wrap items-center gap-1" data-testid="hud-status-effects">
                {hud.shieldActive && (
                  <span className="rounded-sm border border-[#f59e0b]/80 bg-[#451a03]/90 px-1 py-[1px] font-mono-num text-[8px] font-bold tracking-wider text-[#fde68a]">
                    ESCUDO
                  </span>
                )}
                {hud.speedBuffActive && (
                  <span className="rounded-sm border border-[#fb7185]/80 bg-[#4c0519]/90 px-1 py-[1px] font-mono-num text-[8px] font-bold tracking-wider text-[#fecdd3]">
                    TURBO
                  </span>
                )}
                {hud.curseActive && (
                  <span className="rounded-sm border border-[#ef4444] bg-[#450a0a]/95 px-1 py-[1px] font-mono-num text-[8px] font-bold tracking-wider text-[#fecaca]">
                    TRANSE
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* TOP-CENTER: Survival Wave OR Active Boss Bar OR Current Map & Objective */}
        <div className="hidden md:flex flex-col items-center max-w-md px-3">
          {hud.survival?.active ? (
            <div
              data-testid="survival-hud"
              className="pointer-events-auto flex items-center gap-3 rounded-md border border-[#dc2626] px-3.5 py-2 shadow-lg shadow-black/80"
              style={{ backgroundColor: 'rgba(24, 7, 13, 0.92)' }}
            >
              <div>
                <div className="font-display text-xs font-bold text-[#ffe4e6] tracking-wide">
                  Ondas da Fenda · Onda {hud.survival.wave}
                </div>
                <div className="font-mono-num text-[11px] text-[#fde68a]">
                  Inimigos: {hud.survival.enemiesRemaining} · Pontos: {hud.survival.score}
                </div>
              </div>
              {onStopSurvival && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={blurAndCall(onStopSurvival)}
                  className="min-h-[34px] px-2.5 rounded border border-[#7f1d1d] bg-[#2a0c16] hover:bg-[#3f1221] text-[11px] font-semibold text-[#fecdd3]"
                >
                  Encerrar
                </button>
              )}
            </div>
          ) : hud.activeBoss ? (
            <div
              className={`w-[340px] rounded-md border px-3.5 py-2 shadow-lg shadow-black/80 ${
                hud.activeBoss.shielded ? 'border-[#a855f7]' : 'border-[#9f1239]'
              }`}
              style={{ backgroundColor: 'rgba(18, 7, 13, 0.92)' }}
            >
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-display font-bold text-[#ffe4e6] tracking-wide">
                  {hud.activeBoss.name}
                </span>
                <span
                  className={`font-mono-num text-[11px] ${
                    hud.activeBoss.shielded ? 'text-[#d8b4fe]' : 'text-[#fda4af]'
                  }`}
                >
                  Fase {hud.activeBoss.phase} {hud.activeBoss.shielded ? '· Escudo Ativo' : ''}
                </span>
              </div>
              <div className="h-3 w-full bg-[#240a14] border border-[#7f1d1d] overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.activeBoss.shielded ? 'bg-[#a855f7]' : 'bg-[#e11d48]'
                  }`}
                  style={{
                    width: `${Math.max(0, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              className="rounded-md border border-[#2c2536] px-3.5 py-1.5 [@media(max-height:440px)]:py-1 text-center shadow-md shadow-black/70"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.84)' }}
            >
              <div className="font-display text-xs [@media(max-height:440px)]:text-[11px] font-semibold text-[#f5efe8] tracking-wide">
                {hud.mapName}
              </div>
              <div className="text-[11px] [@media(max-height:440px)]:text-[10px] text-[#d5c7cc] truncate max-w-[340px] a11y-readable-sm">
                Cap. {hud.chapter} · {hud.objectiveText}
              </div>
              {hud.objectiveRouteHint && (
                <div className="text-[10px] font-medium text-[#fcd34d] truncate max-w-[340px] mt-0.5 [@media(max-height:440px)]:hidden a11y-readable-sm">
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
              aria-label="Inventário, Oficina e Mural de Pistas"
              title="Inventário e Oficina [I / K]"
              className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="7" width="16" height="13" rx="2" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                <path d="M9 13h6" />
              </svg>
              {(hud.rpgBadges?.readyInvestigations || 0) > 0 && (
                <span
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#fbbf24] ring-2 ring-[#0b0910]"
                  aria-hidden="true"
                />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onOpenWorldMap)}
              aria-label="Mapa de Hawkins e Missões"
              title="Mapa e Missões [Tab]"
              className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#3a222b] text-[#f2ece4] hover:border-[#ef4444] active:scale-95 transition-colors"
              style={{ backgroundColor: 'rgba(11, 9, 16, 0.88)' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
                <path d="M9 4v14M15 6v14" />
              </svg>
              {((hud.rpgBadges?.readySideQuests || 0) + (hud.rpgBadges?.readyContracts || 0)) > 0 && (
                <span
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#fbbf24] ring-2 ring-[#0b0910]"
                  aria-hidden="true"
                />
              )}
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

          {/* Live Compact Minimap (Desktop/Tablet, hidden on short phone landscape) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={blurAndCall(onOpenWorldMap)}
            aria-label="Abrir mapa completo"
            className="hidden sm:block [@media(max-height:440px)]:hidden rounded-md border border-[#3a222b] p-1 shadow-lg shadow-black/75 hover:border-[#ef4444]"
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

      {/* Mobile compact survival / objective / boss bar right under top row */}
      <div className="md:hidden mt-1 flex justify-center">
        {hud.survival?.active ? (
          <div
            className="pointer-events-auto flex items-center gap-2 rounded border border-[#dc2626] px-2.5 py-1 text-[11px] text-[#ffe4e6] max-w-[92vw]"
            style={{ backgroundColor: 'rgba(24, 7, 13, 0.92)' }}
          >
            <span className="font-mono-num font-bold">
              Onda {hud.survival.wave} · Inim: {hud.survival.enemiesRemaining} · {hud.survival.score}pts
            </span>
            {onStopSurvival && (
              <button
                type="button"
                tabIndex={-1}
                onClick={blurAndCall(onStopSurvival)}
                className="px-2 py-0.5 rounded bg-[#7f1d1d] text-[10px] font-semibold text-white"
              >
                Sair
              </button>
            )}
          </div>
        ) : hud.activeBoss ? (
          <div
            className={`w-full max-w-[300px] rounded border px-2.5 py-1 ${
              hud.activeBoss.shielded ? 'border-[#a855f7]' : 'border-[#9f1239]'
            }`}
            style={{ backgroundColor: 'rgba(18, 7, 13, 0.9)' }}
          >
            <div className="flex justify-between text-[10px] font-semibold text-[#ffe4e6] mb-0.5">
              <span className="truncate">{hud.activeBoss.name}</span>
              <span
                className={`font-mono-num shrink-0 ml-1 ${
                  hud.activeBoss.shielded ? 'text-[#d8b4fe]' : 'text-[#fda4af]'
                }`}
              >
                Fase {hud.activeBoss.phase}
                {hud.activeBoss.shielded ? ' · Escudo' : ''}
              </span>
            </div>
            <div className="h-2 w-full bg-[#240a14] overflow-hidden">
              <div
                className={`h-full ${hud.activeBoss.shielded ? 'bg-[#a855f7]' : 'bg-[#e11d48]'}`}
                style={{
                  width: `${Math.max(0, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div
            className="rounded border border-[#2c2536] px-2.5 py-1 text-[11px] text-[#e2d9d0] max-w-[92vw] text-center a11y-readable-sm"
            style={{ backgroundColor: 'rgba(11, 9, 16, 0.84)' }}
          >
            <div className="truncate">
              <span className="font-semibold">{hud.mapName}</span> · {hud.objectiveText}
            </div>
            {hud.objectiveRouteHint && (
              <div className="text-[10px] text-[#fcd34d] truncate [@media(max-height:440px)]:hidden">
                {hud.objectiveRouteHint}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accessible Visual Sound Cue (live caption for critical audio signals) */}
      {soundCue && (
        <div className="mt-1.5 flex justify-center" aria-live="polite" aria-atomic="true">
          <div
            role="status"
            data-testid="visual-sound-cue"
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-[11px] font-semibold shadow-md shadow-black/75 a11y-readable-sm ${
              soundCue.tone === 'danger'
                ? 'border-[#e11d48] text-[#ffe4e6]'
                : soundCue.tone === 'warning'
                ? 'border-[#f59e0b] text-[#fef3c7]'
                : soundCue.tone === 'success'
                ? 'border-[#10b981] text-[#d1fae5]'
                : 'border-[#38bdf8] text-[#e0f2fe]'
            }`}
            style={{ backgroundColor: 'rgba(11, 9, 16, 0.9)' }}
          >
            <span aria-hidden="true">♪</span>
            <span>{soundCue.label}</span>
          </div>
        </div>
      )}

      {/* Transient World Notification Toast (in flow so it never overlaps mobile boss bar or cues) */}
      {notice && (
        <div className="mt-1.5 flex justify-center px-2" aria-live="polite">
          <div
            data-testid="hud-toast"
            className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold shadow-lg shadow-black/80 text-center max-w-[92vw] sm:max-w-md a11y-readable-sm ${
              notice.tone === 'success'
                ? 'border-[#10b981] text-[#d1fae5]'
                : notice.tone === 'warning'
                ? 'border-[#f59e0b] text-[#fef3c7]'
                : 'border-[#7f1d1d] text-[#f5efe8]'
            }`}
            style={{ backgroundColor: 'rgba(13, 10, 18, 0.94)' }}
          >
            {notice.text}
          </div>
        </div>
      )}

      {/* Spacer keeping central playfield 100% open */}
      <div className="flex-1" />

      {/* BOTTOM CORNERS: Mobile Virtual Joystick (Left) + Action Buttons (Right) */}
      <div className="flex items-end justify-between gap-2 pb-0.5 sm:pb-1">
        {/* Virtual Analog Joystick */}
        <div
          ref={joyRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Joystick virtual de movimento"
          className={`pointer-events-auto relative flex h-[96px] w-[96px] sm:h-[112px] sm:w-[112px] [@media(max-height:440px)]:h-[90px] [@media(max-height:440px)]:w-[90px] shrink-0 items-center justify-center rounded-full border-2 touch-none transition-colors ${
            joyActive ? 'border-[#ef4444]' : 'border-[#47303c]'
          }`}
          style={{ backgroundColor: 'rgba(11, 9, 16, 0.64)' }}
        >
          <div className="absolute h-[68%] w-[68%] rounded-full border border-[#3a2531]/70 pointer-events-none" />
          {/* Subtle cardinal directional pips */}
          <span className="absolute top-1.5 h-1 w-1 rounded-full bg-[#7f5968] pointer-events-none" aria-hidden="true" />
          <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#7f5968] pointer-events-none" aria-hidden="true" />
          <span className="absolute left-1.5 h-1 w-1 rounded-full bg-[#7f5968] pointer-events-none" aria-hidden="true" />
          <span className="absolute right-1.5 h-1 w-1 rounded-full bg-[#7f5968] pointer-events-none" aria-hidden="true" />
          <div
            className="h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 border-[#ef4444] shadow-md shadow-black/80 pointer-events-none"
            style={{
              backgroundColor: 'rgba(185, 28, 28, 0.76)',
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>

        {/* Right Thumb Action Cluster (stacked cleanly for zero collision on 390px screens) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          {/* Secondary Row: Contextual Interact + Quick Heal */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            {hud.interactPrompt && (
              <button
                type="button"
                tabIndex={-1}
                onClick={blurAndCall(onInteract, 14)}
                className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 rounded-md border border-[#fbbf24] text-[#fef3c7] font-semibold text-[11px] sm:text-xs shadow-lg shadow-black/80 active:scale-95 transition-transform max-w-[180px] sm:max-w-[260px] truncate touch-manipulation"
                style={{ backgroundColor: 'rgba(32, 22, 10, 0.92)' }}
              >
                Interagir · {hud.interactPrompt}
              </button>
            )}

            {hud.quickHealItem && (
              <button
                type="button"
                tabIndex={-1}
                onClick={blurAndCall(onQuickHeal, 16)}
                aria-label={
                  hud.curseActive
                    ? `Curar maldição com ${hud.quickHealItem.name}`
                    : `Cura rápida: ${hud.quickHealItem.name} (x${hud.quickHealItem.quantity})`
                }
                title={`${hud.quickHealItem.name} (x${hud.quickHealItem.quantity}) [H]`}
                className={`relative flex h-[44px] w-[44px] sm:h-[48px] sm:w-[48px] flex-col items-center justify-center rounded-full border-2 shadow-lg shadow-black/80 active:scale-90 transition-transform touch-manipulation ${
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
                <span className="text-[9px] sm:text-[10px] font-bold leading-none">CURA</span>
                <span className="hidden sm:inline [@media(max-height:440px)]:hidden font-mono-num text-[8px] sm:text-[9px] text-[#6ee7b7] mt-0.5">
                  H
                </span>
                <span className="absolute -top-1 -right-1 rounded-full bg-[#10b981] px-1.5 py-0.5 font-mono-num text-[9px] font-bold leading-none text-[#04120e]">
                  {hud.quickHealItem.quantity}
                </span>
              </button>
            )}
          </div>

          {/* Primary Combat Row: Dodge, Special, Attack */}
          <div className="flex items-end gap-1.5 sm:gap-2">
            {/* Dodge Roll Button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onDodge, 12)}
              aria-label="Esquivar (18 de energia)"
              title="Esquivar · Custo: 18 EN [Shift]"
              className={`flex h-[46px] w-[46px] sm:h-[54px] sm:w-[54px] [@media(max-height:440px)]:h-[44px] [@media(max-height:440px)]:w-[44px] flex-col items-center justify-center rounded-full border-2 shadow-lg shadow-black/80 active:scale-90 transition-transform touch-manipulation ${
                hud.dodgeCooldown > 0 || hud.energy < 18
                  ? 'border-[#334155] text-[#94a3b8]'
                  : 'border-[#38bdf8] text-[#e0f2fe]'
              }`}
              style={{ backgroundColor: 'rgba(12, 24, 38, 0.86)' }}
            >
              <span className="text-[10px] sm:text-[11px] [@media(max-height:440px)]:text-[10px] font-bold leading-none">
                {hud.dodgeCooldown > 0 ? `${hud.dodgeCooldown.toFixed(1)}s` : 'ESQ'}
              </span>
              <span className="hidden sm:inline [@media(max-height:440px)]:hidden font-mono-num text-[9px] text-[#7dd3fc] mt-0.5">
                {hud.energy < 18 && hud.dodgeCooldown <= 0 ? '18EN' : 'Shift'}
              </span>
            </button>

            {/* Special Ability Button with live Cooldown & Energy Readiness */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onSpecial, 20)}
              aria-label={`Habilidade Especial: ${charDef.specialName} (${hud.specialEnergyCost} de energia)`}
              title={`${charDef.specialName} · Custo: ${hud.specialEnergyCost} EN [Q]`}
              className={`flex h-[52px] w-[52px] sm:h-[60px] sm:w-[60px] [@media(max-height:440px)]:h-[48px] [@media(max-height:440px)]:w-[48px] flex-col items-center justify-center rounded-full border-2 shadow-lg shadow-black/80 active:scale-90 transition-transform touch-manipulation ${
                hud.specialCooldown > 0 || hud.energy < hud.specialEnergyCost
                  ? 'border-[#523b45] text-[#a3949c]'
                  : 'border-[#f59e0b] text-[#fef3c7]'
              }`}
              style={{ backgroundColor: 'rgba(28, 16, 12, 0.88)' }}
            >
              <span className="text-[10px] sm:text-[11px] [@media(max-height:440px)]:text-[10px] font-bold leading-none">
                {hud.specialCooldown > 0
                  ? `${hud.specialCooldown.toFixed(1)}s`
                  : hud.energy < hud.specialEnergyCost
                  ? `${hud.specialEnergyCost}EN`
                  : 'ESP'}
              </span>
              <span className="hidden sm:inline [@media(max-height:440px)]:hidden font-mono-num text-[9px] text-[#fcd34d] mt-0.5">
                Q
              </span>
            </button>

            {/* Primary Attack Button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={blurAndCall(onAttack, 16)}
              aria-label={`Atacar com ${charDef.weaponName}`}
              className="flex h-[64px] w-[64px] sm:h-[72px] sm:w-[72px] [@media(max-height:440px)]:h-[58px] [@media(max-height:440px)]:w-[58px] flex-col items-center justify-center rounded-full border-2 border-[#ef4444] text-white shadow-xl shadow-black/85 active:scale-90 transition-transform touch-manipulation"
              style={{ backgroundColor: 'rgba(153, 27, 27, 0.88)' }}
            >
              <span className="text-[11px] sm:text-xs [@media(max-height:440px)]:text-[10px] font-bold leading-none">
                ATACAR
              </span>
              <span className="hidden sm:inline [@media(max-height:440px)]:hidden font-mono-num text-[9px] text-[#fecdd3] mt-1">
                Espaço
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
