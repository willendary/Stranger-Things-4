import React, { useEffect, useMemo, useState } from 'react';
import { synthAudio } from '../game/audio';
import { CHARACTERS } from '../game/characters';
import { checkGlobalUsernameAvailability } from '../game/firebase';
import { getPortraitDataUrl } from '../game/pixelArt';
import {
  buildRankingBoard,
  PLAYER_NAME_MAX_LEN,
  PLAYER_NAME_MIN_LEN,
  type PlayerProfile,
  type RankingSortMode,
  validatePlayerName,
} from '../game/playerProfile';
import { DIFFICULTY_META } from '../game/rpgSystems';
import { TOTAL_MAPS } from '../game/maps';
import { TOTAL_CHAPTERS } from '../game/story';
import { getAppVersion } from '../game/updater';
import type { SaveGameData } from '../game/types';

/* -------------------------------------------------------------------------- */
/* 1. PLAYER IDENTITY MODAL (Global Firebase Google + Unique Nickname)        */
/* -------------------------------------------------------------------------- */
interface PlayerIdentityModalProps {
  required: boolean;
  isReturningUnnamedPlayer: boolean;
  existingSaveSummary?: Pick<
    SaveGameData,
    'chapter' | 'discoveredMaps' | 'stats' | 'activeCharacter' | 'characterProgress'
  > | null;
  authReady: boolean;
  isSignedInGoogle: boolean;
  firebaseUid: string | null;
  profiles: ReadonlyArray<PlayerProfile>;
  activeProfile: PlayerProfile | null;
  onSignInGoogle: () => Promise<{ ok: boolean; error?: string }>;
  onSignOutGoogle: () => Promise<void>;
  onClaimGlobalName: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onRenameGlobalName: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onRegisterLocalFallback: (name: string) => { ok: boolean; error?: string };
  onSelectExistingLocalPlayer: (playerId: string) => void;
  onRenameLocalPlayer?: (name: string) => { ok: boolean; error?: string };
  onClose?: () => void;
}

export const PlayerIdentityModal: React.FC<PlayerIdentityModalProps> = ({
  required,
  isReturningUnnamedPlayer,
  existingSaveSummary,
  authReady,
  isSignedInGoogle,
  firebaseUid,
  profiles,
  activeProfile,
  onSignInGoogle,
  onSignOutGoogle,
  onClaimGlobalName,
  onRenameGlobalName,
  onRegisterLocalFallback,
  onSelectExistingLocalPlayer,
  onRenameLocalPlayer,
  onClose,
}) => {
  const [useOfflineLocal, setUseOfflineLocal] = useState(false);
  const [localTab, setLocalTab] = useState<'create' | 'rename'>('create');
  const [nameInput, setNameInput] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [globalCheckState, setGlobalCheckState] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'error'
  >('idle');
  const [globalCheckError, setGlobalCheckError] = useState<string | null>(null);

  const isGlobalRenameMode = isSignedInGoogle && Boolean(activeProfile) && !required;

  useEffect(() => {
    if (isGlobalRenameMode && activeProfile) {
      setNameInput(activeProfile.name);
      setSubmitError(null);
    } else if (!isSignedInGoogle && useOfflineLocal && localTab === 'rename' && activeProfile) {
      setNameInput(activeProfile.name);
      setSubmitError(null);
    } else {
      setNameInput('');
      setSubmitError(null);
    }
  }, [isGlobalRenameMode, isSignedInGoogle, useOfflineLocal, localTab, activeProfile]);

  useEffect(() => {
    if (required || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [required, onClose]);

  const localValidation = useMemo(
    () =>
      validatePlayerName(
        nameInput,
        isSignedInGoogle ? [] : profiles,
        isGlobalRenameMode || localTab === 'rename' ? activeProfile?.id : undefined
      ),
    [nameInput, isSignedInGoogle, profiles, isGlobalRenameMode, localTab, activeProfile?.id]
  );

  // Live debounced global uniqueness check against Firestore /usernames/{nameKey}
  useEffect(() => {
    if (!isSignedInGoogle) {
      setGlobalCheckState('idle');
      setGlobalCheckError(null);
      return;
    }
    if (!nameInput.trim() || !localValidation.valid) {
      setGlobalCheckState('idle');
      setGlobalCheckError(null);
      return;
    }

    let cancelled = false;
    setGlobalCheckState('checking');
    setGlobalCheckError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await checkGlobalUsernameAvailability(nameInput, firebaseUid || undefined);
        if (cancelled) return;
        if (res.available) {
          setGlobalCheckState('available');
          setGlobalCheckError(null);
        } else {
          setGlobalCheckState('taken');
          setGlobalCheckError(
            res.error || 'Este nome de jogador já está em uso no Ranking Global.'
          );
        }
      } catch {
        if (cancelled) return;
        setGlobalCheckState('error');
        setGlobalCheckError(
          'Não foi possível verificar disponibilidade agora. Tente novamente.'
        );
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isSignedInGoogle, nameInput, localValidation.valid, firebaseUid]);

  const handleGoogleLogin = async () => {
    synthAudio.unlock();
    setSigningIn(true);
    setSubmitError(null);
    const res = await onSignInGoogle();
    setSigningIn(false);
    if (!res.ok) {
      setSubmitError(res.error || 'Falha no login com Google.');
      return;
    }
    synthAudio.playSfx('menu_select');
    setUseOfflineLocal(false);
  };

  const handleGlobalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    synthAudio.unlock();
    if (!localValidation.valid || globalCheckState === 'checking' || globalCheckState === 'taken') {
      setSubmitError(globalCheckError || localValidation.error || 'Nome inválido.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const res = isGlobalRenameMode
      ? await onRenameGlobalName(nameInput)
      : await onClaimGlobalName(nameInput);
    setSubmitting(false);
    if (!res.ok) {
      setSubmitError(res.error || 'Não foi possível registrar este nome.');
      return;
    }
    synthAudio.playSfx('menu_select');
  };

  const handleLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    synthAudio.unlock();
    if (!localValidation.valid) {
      setSubmitError(localValidation.error || 'Nome de jogador inválido.');
      return;
    }
    const res =
      localTab === 'rename' && onRenameLocalPlayer
        ? onRenameLocalPlayer(nameInput)
        : onRegisterLocalFallback(nameInput);
    if (!res.ok) {
      setSubmitError(res.error || 'Não foi possível salvar este nome.');
      return;
    }
    synthAudio.playSfx('menu_select');
    setSubmitError(null);
  };

  const returningChar = existingSaveSummary
    ? CHARACTERS[existingSaveSummary.activeCharacter]
    : null;
  const returningLevel = existingSaveSummary
    ? existingSaveSummary.characterProgress[existingSaveSummary.activeCharacter]?.level || 1
    : 1;

  const displayedError =
    submitError ||
    globalCheckError ||
    (nameInput.trim().length > 0 && !localValidation.valid ? localValidation.error : null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Identificação do Jogador"
      data-testid="player-identity-modal"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#9f1239] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100b14' }}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fbbf24] mb-1">
              {isSignedInGoogle ? 'Ranking Global · Firebase' : 'Identificação · Ranking Global'}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#f7efe6] leading-snug">
              {isReturningUnnamedPlayer
                ? 'Identifique sua Campanha'
                : isSignedInGoogle && !activeProfile
                ? 'Escolha seu Apelido Único'
                : isGlobalRenameMode
                ? 'Perfil no Ranking Global'
                : required
                ? 'Entre no Ranking Global'
                : 'Gerenciar Jogador'}
            </h2>
          </div>
          {!required && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-3 rounded-md bg-[#221928] hover:bg-[#31243a] text-xs font-semibold text-[#f2ece4] shrink-0"
            >
              Fechar
            </button>
          )}
        </div>

        {/* Returning Player Existing Save Preservation Callout */}
        {isReturningUnnamedPlayer && existingSaveSummary && (
          <div className="mb-4 rounded-md border border-[#d97706]/70 bg-[#1e140b] p-3 flex items-center gap-3">
            {returningChar && (
              <img
                src={getPortraitDataUrl(existingSaveSummary.activeCharacter)}
                alt={returningChar.name}
                className="h-10 w-10 rounded-sm border border-[#f59e0b] pixel-canvas object-cover shrink-0"
              />
            )}
            <div className="min-w-0 text-xs">
              <div className="font-semibold text-[#fde68a]">Progresso atual preservado</div>
              <div className="text-[11px] text-[#e7d8c5] font-mono-num">
                Cap. {existingSaveSummary.chapter}/{TOTAL_CHAPTERS} · Nv.{returningLevel} ·{' '}
                {existingSaveSummary.discoveredMaps.length}/{TOTAL_MAPS} mapas ·{' '}
                {Math.max(existingSaveSummary.stats.bestScore, existingSaveSummary.stats.score)} pts
              </div>
            </div>
          </div>
        )}

        {/* STEP A: Not signed in with Google yet (and not in offline local fallback) */}
        {!isSignedInGoogle && !useOfflineLocal && (
          <div className="space-y-3.5">
            <p className="text-xs text-[#cfc2cb] leading-relaxed a11y-readable-sm">
              {isReturningUnnamedPlayer
                ? 'Detectamos uma campanha já salva sem nome de jogador! Entre com sua conta Google e escolha um apelido único para manter 100% do seu progresso e competir no Ranking Global.'
                : 'Entre com sua conta Google para reservar seu apelido único (não pode repetir entre nenhum jogador) e disputar o Ranking Global de Hawkins.'}
            </p>

            <button
              type="button"
              data-testid="google-signin-btn"
              disabled={!authReady || signingIn}
              onClick={handleGoogleLogin}
              className="min-h-[48px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-black/50 transition-colors flex items-center justify-center gap-2.5"
            >
              <span>
                {!authReady
                  ? 'Conectando ao Firebase...'
                  : signingIn
                  ? 'Abrindo login do Google...'
                  : 'Entrar com Google (Ranking Global)'}
              </span>
            </button>

            <p className="text-[10px] text-[#8f8090] text-center font-mono-num" data-testid="auth-diagnostic">
              v{getAppVersion()} · Firebase: {authReady ? 'pronto' : 'conectando'} ·{' '}
              {signingIn ? 'aguardando janela do Google…' : 'toque em Entrar com Google'}
            </p>

            {submitError && (
              <p
                role="alert"
                className="rounded border border-[#9f1239] bg-[#2a0c16] px-3 py-2 text-xs font-medium text-[#fecdd3]"
              >
                {submitError}
              </p>
            )}

            <div className="pt-2 border-t border-[#2c1f2e] flex flex-col gap-2">
              <button
                type="button"
                data-testid="offline-fallback-btn"
                onClick={() => {
                  setSubmitError(null);
                  setUseOfflineLocal(true);
                }}
                className="min-h-[40px] w-full rounded-md border border-[#3a2c40] bg-[#16111e] hover:bg-[#22192d] text-xs font-medium text-[#cfc2cb]"
              >
                Jogar sem conta Google (identificação somente local)
              </button>
              <p className="text-[10px] text-[#8f8090] text-center leading-snug">
                Nenhuma informação pessoal (como e-mail) aparece no Ranking — apenas seu apelido escolhido.
              </p>
            </div>
          </div>
        )}

        {/* STEP B: Signed in with Google -> Choose or Rename Globally Unique Nickname */}
        {isSignedInGoogle && (
          <div className="space-y-4">
            <p className="text-xs text-[#cfc2cb] leading-relaxed a11y-readable-sm">
              {isGlobalRenameMode
                ? 'Você pode alterar seu apelido único no Ranking Global. Seu antigo apelido será liberado automaticamente.'
                : isReturningUnnamedPlayer
                ? 'Conta Google conectada! Agora escolha seu apelido único global para vincular sua campanha salva ao Ranking.'
                : 'Conta Google conectada! Escolha um apelido único — ele não pode repetir com nenhum outro jogador do mundo.'}
            </p>

            <form onSubmit={handleGlobalSubmit} className="space-y-3" noValidate>
              <div>
                <label
                  htmlFor="global-player-name-input"
                  className="block text-xs font-semibold text-[#f5efe8] mb-1.5"
                >
                  {isGlobalRenameMode ? 'Novo apelido único global' : 'Apelido do Jogador (único global)'}
                </label>
                <input
                  id="global-player-name-input"
                  data-testid="player-name-input"
                  type="text"
                  autoFocus
                  autoComplete="nickname"
                  maxLength={PLAYER_NAME_MAX_LEN}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="Ex: MADMAX, Hellfire86, HopperBR"
                  className="w-full min-h-[46px] rounded-md border border-[#4a344d] bg-[#16111f] px-3.5 py-2.5 text-sm text-[#f7efe6] placeholder:text-[#7e6f7d] focus:border-[#ef4444] focus:outline-none"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#9e8f9c]">
                    {PLAYER_NAME_MIN_LEN} a {PLAYER_NAME_MAX_LEN} caracteres · único no Ranking Global
                  </span>
                  <span className="font-mono-num text-[#b8abb4]">
                    {nameInput.trim().length}/{PLAYER_NAME_MAX_LEN}
                  </span>
                </div>

                {globalCheckState === 'checking' && (
                  <p className="mt-2 rounded border border-[#3a2c40] bg-[#171220] px-3 py-1.5 text-xs text-[#cfc2cb]">
                    Verificando disponibilidade no Ranking Global...
                  </p>
                )}

                {displayedError && globalCheckState !== 'checking' && (
                  <p
                    data-testid="player-name-error"
                    role="alert"
                    className="mt-2 rounded border border-[#9f1239] bg-[#2a0c16] px-3 py-2 text-xs font-medium text-[#fecdd3]"
                  >
                    {displayedError}
                  </p>
                )}

                {!displayedError && globalCheckState === 'available' && (
                  <p
                    data-testid="player-name-available"
                    className="mt-2 rounded border border-[#166534] bg-[#0b2316] px-3 py-1.5 text-xs font-medium text-[#86efac]"
                  >
                    ✓ Apelido “{localValidation.normalizedName}” disponível no Ranking Global!
                  </p>
                )}
              </div>

              <button
                type="submit"
                data-testid="player-name-submit"
                disabled={
                  submitting ||
                  !localValidation.valid ||
                  globalCheckState === 'checking' ||
                  globalCheckState === 'taken'
                }
                className={`min-h-[48px] w-full rounded-md text-sm font-semibold transition-colors ${
                  !submitting &&
                  localValidation.valid &&
                  globalCheckState !== 'checking' &&
                  globalCheckState !== 'taken'
                    ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white shadow-lg shadow-black/50'
                    : 'bg-[#2a1c24] text-[#8a7984] cursor-not-allowed'
                }`}
              >
                {submitting
                  ? 'Salvando no Ranking Global...'
                  : isGlobalRenameMode
                  ? 'Atualizar Apelido Global'
                  : isReturningUnnamedPlayer
                  ? 'Vincular Campanha ao Ranking Global'
                  : 'Confirmar Apelido Global'}
              </button>
            </form>

            <div className="pt-3 border-t border-[#2c1f2e] flex items-center justify-between gap-2 text-xs">
              <span className="text-[#a99ba6]">Conectado via Google</span>
              <button
                type="button"
                onClick={async () => {
                  await onSignOutGoogle();
                }}
                className="min-h-[34px] px-3 rounded border border-[#4a344d] bg-[#1a1324] hover:border-[#ef4444] text-[11px] font-semibold text-[#f5efe8]"
              >
                Trocar Conta Google
              </button>
            </div>
          </div>
        )}

        {/* STEP C: Offline Local Fallback */}
        {!isSignedInGoogle && useOfflineLocal && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded border border-[#3a2c40] bg-[#16111e] px-3 py-2 text-[11px] text-[#cfc2cb]">
              <span>Modo Offline (Ranking apenas neste dispositivo)</span>
              <button
                type="button"
                onClick={() => {
                  setSubmitError(null);
                  setUseOfflineLocal(false);
                }}
                className="font-semibold text-[#fde68a] hover:text-white shrink-0"
              >
                Usar Google
              </button>
            </div>

            {!required && activeProfile && onRenameLocalPlayer && (
              <div className="grid grid-cols-2 gap-1.5" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={localTab === 'create'}
                  onClick={() => setLocalTab('create')}
                  className={`min-h-[38px] rounded text-xs font-semibold ${
                    localTab === 'create'
                      ? 'bg-[#dc2626] text-white'
                      : 'bg-[#181221] text-[#c7b9c2]'
                  }`}
                >
                  Novo Jogador
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={localTab === 'rename'}
                  onClick={() => setLocalTab('rename')}
                  className={`min-h-[38px] rounded text-xs font-semibold ${
                    localTab === 'rename'
                      ? 'bg-[#dc2626] text-white'
                      : 'bg-[#181221] text-[#c7b9c2]'
                  }`}
                >
                  Renomear Atual
                </button>
              </div>
            )}

            <form onSubmit={handleLocalSubmit} className="space-y-3" noValidate>
              <div>
                <label
                  htmlFor="local-player-name-input"
                  className="block text-xs font-semibold text-[#f5efe8] mb-1.5"
                >
                  Nome do Jogador (único neste dispositivo)
                </label>
                <input
                  id="local-player-name-input"
                  data-testid="player-name-input"
                  type="text"
                  autoFocus
                  maxLength={PLAYER_NAME_MAX_LEN}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="Ex: MADMAX, Hellfire86"
                  className="w-full min-h-[46px] rounded-md border border-[#4a344d] bg-[#16111f] px-3.5 py-2.5 text-sm text-[#f7efe6] placeholder:text-[#7e6f7d] focus:border-[#ef4444] focus:outline-none"
                />
                {displayedError && (
                  <p
                    data-testid="player-name-error"
                    role="alert"
                    className="mt-2 rounded border border-[#9f1239] bg-[#2a0c16] px-3 py-2 text-xs font-medium text-[#fecdd3]"
                  >
                    {displayedError}
                  </p>
                )}
                {!displayedError &&
                  nameInput.trim().length >= PLAYER_NAME_MIN_LEN &&
                  localValidation.valid && (
                    <p
                      data-testid="player-name-available"
                      className="mt-2 rounded border border-[#166534] bg-[#0b2316] px-3 py-1.5 text-xs font-medium text-[#86efac]"
                    >
                      ✓ Nome “{localValidation.normalizedName}” disponível!
                    </p>
                  )}
              </div>
              <button
                type="submit"
                data-testid="player-name-submit"
                disabled={!localValidation.valid}
                className={`min-h-[48px] w-full rounded-md text-sm font-semibold ${
                  localValidation.valid
                    ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                    : 'bg-[#2a1c24] text-[#8a7984] cursor-not-allowed'
                }`}
              >
                {isReturningUnnamedPlayer ? 'Vincular Nome e Continuar' : 'Confirmar Jogador'}
              </button>
            </form>

            {profiles.length > 0 && !isReturningUnnamedPlayer && (
              <div className="pt-3 border-t border-[#2c1f2e] space-y-1.5 max-h-[150px] overflow-y-auto game-scroll">
                {buildRankingBoard(profiles, 'score').map((entry) => {
                  const isCurrent = activeProfile?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={isCurrent}
                      onClick={() => onSelectExistingLocalPlayer(entry.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs ${
                        isCurrent
                          ? 'border-[#ef4444] bg-[#2a0c16]'
                          : 'border-[#33263a] bg-[#16111e] hover:border-[#6e404e]'
                      }`}
                    >
                      <span className="font-semibold text-[#f5efe8] truncate">{entry.name}</span>
                      <span className="font-mono-num text-[11px] text-[#fde68a]">
                        {entry.bestScore} pts
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. GLOBAL HALL OF FAME / RANKING MODAL                                     */
/* -------------------------------------------------------------------------- */
interface RankingModalProps {
  profiles: ReadonlyArray<PlayerProfile>;
  activePlayerId: string | null;
  isGlobalOnline: boolean;
  isSignedInGoogle: boolean;
  loading: boolean;
  onRefresh: () => void;
  onOpenManagePlayer: () => void;
  onClose: () => void;
}

function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(sec % 60).padStart(2, '0')}s`;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  profiles,
  activePlayerId,
  isGlobalOnline,
  isSignedInGoogle,
  loading,
  onRefresh,
  onOpenManagePlayer,
  onClose,
}) => {
  const [sortMode, setSortMode] = useState<RankingSortMode>('score');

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

  const ranked = useMemo(() => buildRankingBoard(profiles, sortMode), [profiles, sortMode]);
  const myEntry = ranked.find((entry) => entry.id === activePlayerId) || null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-pad-screen sm:p-6"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.86)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Ranking Global de Jogadores de Hawkins"
      data-testid="ranking-modal"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-lg border border-[#7f1d1d] shadow-2xl shadow-black overflow-hidden"
        style={{ backgroundColor: '#0f0b14' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#2c1f2b] px-4 sm:px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#fbbf24]">
                Palace Arcade · Hall da Fama
              </span>
              <span
                className={`rounded px-1.5 py-[1px] text-[9px] font-bold uppercase ${
                  isGlobalOnline
                    ? 'bg-[#0b3b24] text-[#86efac] border border-[#166534]'
                    : 'bg-[#2a1b0b] text-[#fde68a] border border-[#92400e]'
                }`}
              >
                {isGlobalOnline ? 'Global Online' : 'Local'}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#f7efe6] truncate">
              Ranking Global ({ranked.length})
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                synthAudio.playSfx('menu_select');
                onRefresh();
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-md border border-[#3a2c40] bg-[#181222] hover:bg-[#241b33] disabled:opacity-50 text-xs font-semibold text-[#e6dce3]"
            >
              {loading ? '...' : 'Atualizar'}
            </button>
            <button
              type="button"
              onClick={() => {
                synthAudio.playSfx('menu_select');
                onOpenManagePlayer();
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-md border border-[#4a344d] bg-[#1a1324] hover:bg-[#261c33] text-xs font-semibold text-[#f5efe8]"
            >
              {isSignedInGoogle ? 'Perfil' : 'Entrar'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 rounded-md bg-[#241b29] hover:bg-[#33263b] text-xs font-semibold text-white"
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Prompt local-only players to connect Google for global sync */}
        {!isSignedInGoogle && (
          <div className="border-b border-[#3d2614] bg-[#21130a] px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#fde68a]">
              Entre com sua conta Google para publicar sua pontuação no Ranking Global!
            </span>
            <button
              type="button"
              onClick={onOpenManagePlayer}
              className="min-h-[30px] px-3 rounded bg-[#dc2626] hover:bg-[#b91c1c] text-[11px] font-semibold text-white shrink-0"
            >
              Conectar Google
            </button>
          </div>
        )}

        {/* Active Player Summary Strip */}
        {myEntry && (
          <div className="border-b border-[#2b1d2b] bg-[#1a0d16] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono-num font-bold text-[#fbbf24] text-sm">#{myEntry.rank}</span>
              <span className="font-semibold text-[#f7efe6] truncate">{myEntry.name}</span>
              <span className="rounded bg-[#dc2626] px-1.5 py-[1px] text-[9px] font-bold text-white">
                VOCÊ
              </span>
            </div>
            <div className="font-mono-num text-[11px] text-[#e5d5dd]">
              {myEntry.bestScore} pts · Onda {myEntry.survivalBestWave} · Cap. {myEntry.highestChapter}/{TOTAL_CHAPTERS} · Nv.{myEntry.highestLevel}
            </div>
          </div>
        )}

        {/* Category Tabs */}
        <div className="px-4 sm:px-5 pt-3">
          <div className="grid grid-cols-3 gap-1.5" role="tablist">
            {(
              [
                ['score', 'Pontuação'],
                ['survival', 'Dimensão X'],
                ['progress', 'Progresso RPG'],
              ] as Array<[RankingSortMode, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={sortMode === tabId}
                onClick={() => {
                  synthAudio.playSfx('menu_select');
                  setSortMode(tabId);
                }}
                className={`min-h-[38px] rounded text-xs font-semibold transition-colors ${
                  sortMode === tabId
                    ? 'bg-[#dc2626] text-white'
                    : 'bg-[#181221] text-[#c7b9c2] hover:bg-[#231b2f]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Ranked Leaderboard List */}
        <div className="flex-1 overflow-y-auto game-scroll px-4 sm:px-5 py-3.5 space-y-2">
          {loading && ranked.length === 0 ? (
            <div className="rounded-md border border-[#2f2336] bg-[#15101c] p-6 text-center text-xs text-[#b8abb4]">
              Carregando Ranking Global de Hawkins...
            </div>
          ) : ranked.length === 0 ? (
            <div className="rounded-md border border-[#2f2336] bg-[#15101c] p-6 text-center text-xs text-[#b8abb4]">
              Nenhum jogador no Ranking Global ainda. Entre com Google e seja o #1 de Hawkins!
            </div>
          ) : (
            ranked.map((entry) => {
              const isMe = entry.id === activePlayerId;
              const charDef = CHARACTERS[entry.favoriteCharacter];
              const medalStyle =
                entry.rank === 1
                  ? 'border-[#f59e0b] bg-[#2a1c0a] text-[#fde68a]'
                  : entry.rank === 2
                  ? 'border-[#94a3b8] bg-[#1b222e] text-[#f1f5f9]'
                  : entry.rank === 3
                  ? 'border-[#b45309] bg-[#26160c] text-[#fed7aa]'
                  : 'border-[#33273a] bg-[#17121f] text-[#b8abb4]';

              return (
                <div
                  key={entry.id}
                  data-testid={`ranking-row-${entry.rank}`}
                  className={`rounded-md border p-3 flex items-center justify-between gap-3 ${
                    isMe
                      ? 'border-[#ef4444] bg-[#230c15]'
                      : 'border-[#2f2336] bg-[#15101c]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 shrink-0 rounded border flex items-center justify-center font-mono-num text-xs font-bold ${medalStyle}`}
                    >
                      #{entry.rank}
                    </div>
                    <img
                      src={getPortraitDataUrl(entry.favoriteCharacter)}
                      alt={charDef.name}
                      className="h-9 w-9 rounded-sm border border-[#44314a] pixel-canvas object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-[#f7efe6] truncate">
                          {entry.name}
                        </span>
                        {isMe && (
                          <span className="rounded bg-[#dc2626] px-1.5 py-[1px] text-[9px] font-bold text-white">
                            VOCÊ
                          </span>
                        )}
                        {entry.vecnaDefeated && (
                          <span className="rounded border border-[#f59e0b]/70 bg-[#2a1a08] px-1.5 py-[1px] text-[9px] font-bold text-[#fde68a]">
                            VECNA SELADO
                          </span>
                        )}
                        {entry.ngPlusCycle > 0 && (
                          <span className="rounded border border-[#fb7185]/70 bg-[#320c19] px-1.5 py-[1px] text-[9px] font-bold text-[#fecdd3]">
                            NG+{entry.ngPlusCycle}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#b8abb4] flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                        <span>{charDef.name.split(' ')[0]}</span>
                        <span className="font-mono-num">Cap. {entry.highestChapter}/{TOTAL_CHAPTERS}</span>
                        <span className="font-mono-num">Nv.{entry.highestLevel}</span>
                        <span className="font-mono-num">{entry.mostMapsDiscovered}/{TOTAL_MAPS} mapas</span>
                        <span>{DIFFICULTY_META[entry.difficulty]?.label || 'Normal'}</span>
                        {entry.elapsedSeconds > 0 && (
                          <span className="font-mono-num">{formatDuration(entry.elapsedSeconds)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Primary Metric Column */}
                  <div className="text-right shrink-0">
                    {sortMode === 'survival' ? (
                      <>
                        <div className="font-mono-num text-sm sm:text-base font-bold text-[#fda4af]">
                          Onda {entry.survivalBestWave}
                        </div>
                        <div className="font-mono-num text-[10px] text-[#fde68a]">
                          {entry.survivalBestScore} pts
                        </div>
                      </>
                    ) : sortMode === 'progress' ? (
                      <>
                        <div className="font-mono-num text-sm sm:text-base font-bold text-[#93c5fd]">
                          Nv.{entry.highestLevel}
                        </div>
                        <div className="font-mono-num text-[10px] text-[#c7b9c2]">
                          {entry.totalEnemiesDefeated} abates
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-mono-num text-sm sm:text-base font-bold text-[#fde68a]">
                          {entry.bestScore} pts
                        </div>
                        <div className="font-mono-num text-[10px] text-[#b8abb4]">
                          Onda {entry.survivalBestWave} · {entry.totalEnemiesDefeated} abates
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#2c1f2b] px-4 sm:px-5 py-2.5 text-[11px] text-[#9e8f9c] flex flex-wrap items-center justify-between gap-2">
          <span>
            {isGlobalOnline
              ? 'Sincronizado via Firebase Firestore · Apelidos únicos garantidos globalmente.'
              : 'Mostrando jogadores locais · Conecte-se para ver o Ranking Global.'}
          </span>
          <span className="font-mono-num text-[#b8abb4]">Top {ranked.length} Hawkins</span>
        </div>
      </div>
    </div>
  );
};
