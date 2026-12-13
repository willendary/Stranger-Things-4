import React, { useEffect, useState } from 'react';
import { synthAudio } from '../game/audio';
import { CHARACTER_ORDER, CHARACTERS } from '../game/characters';
import { getPortraitDataUrl } from '../game/pixelArt';
import type { CharacterId } from '../game/types';

interface TitleScreenProps {
  selectedChar: CharacterId;
  onSelectChar: (id: CharacterId) => void;
  hasSavedGame: boolean;
  appVersion: string;
  playerName?: string | null;
  playerRank?: number | null;
  modalOpen?: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenPlayerProfile: () => void;
  onOpenRanking: () => void;
  onOpenOptions: () => void;
  onOpenCredits: () => void;
  onOpenPrivacy: () => void;
}

const TITLE_BG_SRC = `${import.meta.env.BASE_URL}src/assets/images/title_bg_1796693474878.jpg`;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedChar,
  onSelectChar,
  hasSavedGame,
  appVersion,
  playerName,
  playerRank,
  modalOpen = false,
  onStartNew,
  onContinue,
  onOpenPlayerProfile,
  onOpenRanking,
  onOpenOptions,
  onOpenCredits,
  onOpenPrivacy,
}) => {
  const [confirmingNewGame, setConfirmingNewGame] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      if (confirmingNewGame) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setConfirmingNewGame(false);
        }
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (hasSavedGame) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmingNewGame, modalOpen, hasSavedGame, onContinue, onStartNew]);

  const activeDef = CHARACTERS[selectedChar];

  return (
    <main className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto overflow-x-hidden game-scroll bg-[#06060b] safe-pad-screen">
      {/* Generated HD Pixel Art Key Art Backdrop */}
      <img
        src={TITLE_BG_SRC}
        alt="Casa Creel em Hawkins sob uma tempestade rubra do Mundo Invertido"
        referrerPolicy="no-referrer"
        className="fixed inset-0 h-full w-full object-cover object-right md:object-center opacity-95 pointer-events-none select-none"
      />

      {/* Measured contrast scrim strictly preserving right-side Creel House focal art */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,6,11,0.92) 0%, rgba(6,6,11,0.78) 48%, rgba(6,6,11,0.28) 76%, rgba(6,6,11,0.42) 100%)',
        }}
      />
      <div
        className="fixed inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(6,6,11,0) 0%, rgba(6,6,11,0.88) 100%)',
        }}
      />

      {/* Left-third negative-space anchor: Title Emblem + Character Picker + Primary Actions */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-3 py-4 sm:px-10 sm:py-6 lg:px-16 max-w-xl [@media(max-height:460px)]:py-1.5">
        {/* Bespoke Inline SVG Stranger Things-Inspired 1986 Title Lockup */}
        <div className="mb-4 sm:mb-6 [@media(max-height:460px)]:mb-2">
          <svg
            viewBox="0 0 540 132"
            className="w-full max-w-[330px] sm:max-w-[440px] [@media(max-height:460px)]:max-w-[270px] h-auto overflow-visible"
            role="img"
            aria-label="Stranger Things — The Upside Down"
          >
            <defs>
              <filter id="stCrimsonGlow" x="-15%" y="-25%" width="130%" height="150%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {/* Top crimson signature rule */}
            <rect x="4" y="6" width="532" height="3.5" fill="#dc2626" filter="url(#stCrimsonGlow)" />
            {/* STRANGER */}
            <text
              x="270"
              y="58"
              textAnchor="middle"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="700"
              fontSize="52"
              letterSpacing="5"
              fill="#0b0609"
              stroke="#ef4444"
              strokeWidth="2.4"
              paintOrder="stroke fill"
              filter="url(#stCrimsonGlow)"
            >
              STRANGER
            </text>
            {/* Flanking bars + THINGS */}
            <rect x="4" y="76" width="96" height="3" fill="#dc2626" filter="url(#stCrimsonGlow)" />
            <text
              x="270"
              y="102"
              textAnchor="middle"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="700"
              fontSize="44"
              letterSpacing="7"
              fill="#0b0609"
              stroke="#ef4444"
              strokeWidth="2.2"
              paintOrder="stroke fill"
              filter="url(#stCrimsonGlow)"
            >
              THINGS
            </text>
            <rect x="440" y="76" width="96" height="3" fill="#dc2626" filter="url(#stCrimsonGlow)" />
            {/* Subtitle */}
            <text
              x="270"
              y="126"
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="13.5"
              letterSpacing="5.5"
              fill="#e2d9d0"
            >
              THE UPSIDE DOWN · HAWKINS 1986
            </text>
          </svg>
        </div>

        {/* Active Player Identity Strip */}
        <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2 rounded-md border border-[#3d2638] bg-[#120d1a]/88 px-3 py-2 text-xs">
          <div className="min-w-0 flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#b8abb4] shrink-0">
              Jogador
            </span>
            <span
              data-testid="title-player-name"
              className="font-semibold text-[#f7efe6] truncate"
            >
              {playerName || 'Sem identificação'}
            </span>
            {playerRank != null && (
              <span
                data-testid="title-player-rank"
                className="font-mono-num text-[11px] font-bold text-[#fde68a] shrink-0"
              >
                #{playerRank}
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="title-switch-player-btn"
            onClick={() => {
              synthAudio.unlock();
              synthAudio.playSfx('menu_select');
              onOpenPlayerProfile();
            }}
            className="min-h-[32px] px-2.5 rounded border border-[#4f344d] bg-[#1b1426] hover:border-[#ef4444] hover:text-white text-[11px] font-semibold text-[#e6dce3] shrink-0 transition-colors"
          >
            {playerName ? 'Trocar' : 'Identificar'}
          </button>
        </div>

        {/* Character Selector Strip */}
        <div className="mb-4 sm:mb-6 [@media(max-height:460px)]:mb-2.5">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs text-[#c7bdb4] a11y-readable-sm">
            <span className="font-semibold text-[#f5efe8]">{activeDef.name}</span>
            <span className="truncate">{activeDef.role}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
            {CHARACTER_ORDER.map((id) => {
              const char = CHARACTERS[id];
              const active = selectedChar === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    synthAudio.unlock();
                    synthAudio.playSfx('menu_select');
                    onSelectChar(id);
                  }}
                  aria-label={`Selecionar ${char.name}`}
                  aria-pressed={active}
                  className={`group relative flex flex-col items-center p-1.5 min-h-[52px] sm:min-h-[56px] [@media(max-height:460px)]:min-h-[46px] rounded-md border transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#ef4444] ${
                    active
                      ? 'border-[#ef4444] bg-[#2a0c14]/90'
                      : 'border-[#302836] bg-[#100e17]/85 hover:border-[#6e404e]'
                  }`}
                >
                  <img
                    src={getPortraitDataUrl(id)}
                    alt={char.name}
                    className="h-8 w-8 sm:h-9 sm:w-9 [@media(max-height:460px)]:h-7 [@media(max-height:460px)]:w-7 rounded-sm pixel-canvas object-cover"
                  />
                  <span className="mt-1 text-[10px] font-medium text-[#e8dfd7] truncate max-w-full">
                    {char.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-[#c7bcc2] leading-relaxed a11y-readable-sm [@media(max-height:460px)]:line-clamp-1">
            Especial: <span className="text-[#f3d4d8] font-medium">{activeDef.specialName}</span> — {activeDef.specialDesc}
          </p>
        </div>

        {/* Primary Menu Actions (<= 2 actions) */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {hasSavedGame ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="min-h-[46px] sm:min-h-[48px] px-6 sm:px-7 py-2.5 sm:py-3 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-sm tracking-wide shadow-lg shadow-black/50 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
              >
                Continuar Campanha
              </button>
              <button
                type="button"
                onClick={() => {
                  synthAudio.unlock();
                  synthAudio.playSfx('menu_select');
                  setConfirmingNewGame(true);
                }}
                className="min-h-[46px] sm:min-h-[48px] px-5 sm:px-6 py-2.5 sm:py-3 rounded-md bg-[#16131f] hover:bg-[#221c2f] border border-[#473545] text-[#f2ece4] font-semibold text-sm tracking-wide transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#ef4444]"
              >
                Novo Jogo
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartNew}
              className="min-h-[46px] sm:min-h-[48px] px-7 sm:px-8 py-2.5 sm:py-3 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-sm tracking-wide shadow-lg shadow-black/50 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              Iniciar Campanha
            </button>
          )}
        </div>
        {/* Secondary Utility Row: Ranking, Options, Credits, Privacy & Version */}
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2 text-xs text-[#cfc2cb]">
          <button
            type="button"
            data-testid="title-ranking-btn"
            onClick={() => {
              synthAudio.unlock();
              synthAudio.playSfx('menu_select');
              onOpenRanking();
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#b45309] bg-[#22150a]/90 hover:border-[#f59e0b] hover:text-white text-[#fde68a] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#fbbf24]"
          >
            Ranking
          </button>
          <button
            type="button"
            onClick={() => {
              synthAudio.unlock();
              synthAudio.playSfx('menu_select');
              onOpenOptions();
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#3a2c40] bg-[#120e1a]/85 hover:border-[#6e404e] hover:text-white font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#ef4444]"
          >
            Opções
          </button>
          <button
            type="button"
            onClick={() => {
              synthAudio.unlock();
              synthAudio.playSfx('menu_select');
              onOpenCredits();
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#3a2c40] bg-[#120e1a]/85 hover:border-[#6e404e] hover:text-white font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#ef4444]"
          >
            Créditos
          </button>
          <button
            type="button"
            onClick={() => {
              synthAudio.unlock();
              synthAudio.playSfx('menu_select');
              onOpenPrivacy();
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#3a2c40] bg-[#120e1a]/85 hover:border-[#6e404e] hover:text-white font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#ef4444]"
          >
            Privacidade
          </button>
          <span
            data-testid="title-version"
            className="ml-1 font-mono-num text-[11px] text-[#b8abb4] hud-text-stroke"
          >
            v{appVersion}
          </span>
        </div>
      </div>

      {/* Overwrite Confirmation Dialog when starting New Game over an existing save */}
      {confirmingNewGame && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen"
          style={{ backgroundColor: 'rgba(5, 4, 9, 0.84)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar Novo Jogo"
        >
          <div
            className="w-full max-w-sm rounded-lg border border-[#7f1d1d] p-5 shadow-2xl shadow-black"
            style={{ backgroundColor: '#100c14' }}
          >
            <h2 className="font-display text-lg font-bold text-[#f7efe6] mb-1.5">
              Iniciar nova campanha?
            </h2>
            <p className="text-xs leading-relaxed text-[#cfc2cb] mb-5 a11y-readable-sm">
              O progresso salvo atual será substituído ao iniciar uma nova campanha com{' '}
              <span className="text-[#f5efe8] font-semibold">{activeDef.name}</span>.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmingNewGame(false)}
                className="min-h-[44px] px-4 rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#f2ece4]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingNewGame(false);
                  onStartNew();
                }}
                className="min-h-[44px] px-4 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-xs font-semibold text-white"
              >
                Confirmar Novo Jogo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flat, borderless control hint in bottom safe margin */}
      <div className="relative z-10 px-3 pb-1 sm:px-10 sm:pb-2 lg:px-16 text-[11px] sm:text-xs text-[#b8aeb8] hud-text-stroke leading-snug">
        WASD / Joystick Mover · Espaço / Botão Atacar · Shift Esquivar · Q Especial · E Interagir · P Pausa
      </div>
    </main>
  );
};
