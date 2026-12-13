import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogueModal, DocumentModal, PuzzleModal } from './components/DialogueAndPuzzleModal';
import { GameHud } from './components/GameHud';
import {
  CharacterModal,
  CreditsModal,
  GameOverModal,
  InventoryModal,
  type InventoryModalTab,
  OptionsModal,
  PauseModal,
  PrivacyModal,
  WorldMapModal,
} from './components/RpgModals';
import { PlayerIdentityModal, RankingModal } from './components/PlayerRankingModals';
import { TitleScreen } from './components/TitleScreen';
import { UpdateModal } from './components/UpdateModal';
import { synthAudio } from './game/audio';
import {
  type AppUpdateInfo,
  checkForAppUpdate,
  getAppVersion,
  getConfiguredGitHubRepo,
  isNativeAndroidApk,
} from './game/updater';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CHARACTERS } from './game/characters';
import { type HudSnapshot, StrangerThingsEngine } from './game/engine';
import {
  auth,
  claimGlobalPlayerProfile,
  fetchGlobalRankingBoard,
  fetchMyGlobalProfile,
  renameGlobalPlayerProfile,
  completeGoogleRedirectSignIn,
  signInWithGoogle,
  signOutGoogle,
  syncGlobalRankingFromSave,
} from './game/firebase';
import { GAME_MAPS } from './game/maps';
import {
  getPlayerPersonalSave,
  getPlayerRankPosition,
  type PlayerProfile,
  registerNewPlayer,
  renamePlayerProfile,
  resolveStartupPlayerState,
  savePlayerPersonalSave,
  setActivePlayerId,
  syncPlayerProfileFromSave,
} from './game/playerProfile';
import {
  addItemToInventory,
  canConsumeItemEffectively,
  clearAllLocalGameData,
  computeCharacterStats,
  consumeInventoryItem,
  createNewSaveData,
  parseSaveData,
  readStoredSaveWithRecovery,
  selectBestQuickHealItem,
  serializeSaveData,
  switchActiveCharacterPreservingVitality,
  type StoredSaveLoadResult,
  unlockSkillNode,
  writeStoredSaveSafely,
} from './game/rules';
import {
  claimHuntingContract,
  claimSideQuestReward,
  craftRecipe,
  createNewGamePlusSave,
  DIFFICULTY_META,
  GEAR_TIER_ROMAN,
  type GearSlot,
  solveInvestigation,
  upgradeCharacterGear,
} from './game/rpgSystems';
import { computeCampaignChapter, DIALOGUES } from './game/story';
import type {
  CharacterId,
  GameDifficulty,
  GameScreenState,
  MapId,
  PuzzleId,
  RunSummarySnapshot,
  SaveGameData,
} from './game/types';
import {
  DEFAULT_USER_PREFERENCES,
  describeSoundCue,
  getSystemPrefersReducedMotion,
  loadUserPreferences,
  resolveReducedMotion,
  saveUserPreferences,
  type SoundCueEvent,
  type UserPreferences,
  type VisualSoundCue,
} from './game/preferences';
import {
  GRAPHICS_QUALITY_PRESETS,
  type GraphicsQuality,
  loadGraphicsQualityPreference,
  saveGraphicsQualityPreference,
} from './game/visualBible';

type ActiveOverlay =
  | null
  | { type: 'dialogue'; id: string }
  | { type: 'document'; id: string }
  | { type: 'puzzle'; id: PuzzleId }
  | { type: 'characters' }
  | { type: 'inventory'; tab?: InventoryModalTab }
  | { type: 'worldmap' };

export default function App() {
  const initialLoad = useRef<StoredSaveLoadResult>(readStoredSaveWithRecovery());
  const initialStored = initialLoad.current.save;
  const initialPlayer = useRef(resolveStartupPlayerState(initialStored));
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screenState, setScreenState] = useState<GameScreenState>(autostart ? 'playing' : 'title');
  const [selectedTitleChar, setSelectedTitleChar] = useState<CharacterId>(
    initialStored?.activeCharacter || 'eleven'
  );
  const [saveData, setSaveData] = useState<SaveGameData>(
    () => initialStored || createNewSaveData('eleven')
  );
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(Boolean(initialStored));
  const [playerProfiles, setPlayerProfiles] = useState<PlayerProfile[]>(
    () => initialPlayer.current.profiles
  );
  const [activePlayer, setActivePlayer] = useState<PlayerProfile | null>(
    () => initialPlayer.current.activeProfile
  );
  const [playerModalMode, setPlayerModalMode] = useState<
    null | 'mandatory_new' | 'mandatory_returning' | 'manage'
  >(() =>
    !autostart && initialPlayer.current.needsIdentification
      ? initialPlayer.current.isReturningUnnamedPlayer
        ? 'mandatory_returning'
        : 'mandatory_new'
      : null
  );
  const [pendingStartAction, setPendingStartAction] = useState<
    null | { type: 'continue' } | { type: 'new'; charId?: CharacterId }
  >(null);
  const [showRankingModal, setShowRankingModal] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [globalRankings, setGlobalRankings] = useState<PlayerProfile[]>([]);
  const [isGlobalOnline, setIsGlobalOnline] = useState<boolean>(false);
  const [rankingLoading, setRankingLoading] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'warning' | 'success' } | null>(
    null
  );
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() =>
    getSystemPrefersReducedMotion()
  );
  const [soundCue, setSoundCue] = useState<VisualSoundCue | null>(null);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    loadGraphicsQualityPreference()
  );
  const [runSummary, setRunSummary] = useState<RunSummarySnapshot | null>(null);
  const [titleModal, setTitleModal] = useState<'options' | 'credits' | 'privacy' | null>(null);
  const [pauseSubModal, setPauseSubModal] = useState<'credits' | 'privacy' | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState<boolean>(false);
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [updateFeedback, setUpdateFeedback] = useState<string | null>(null);

  const appVersion = getAppVersion();
  const effectiveReducedMotion = resolveReducedMotion(
    userPrefs.reducedMotion,
    systemReducedMotion
  );
  const displayedRankingProfiles = isGlobalOnline ? globalRankings : playerProfiles;
  const activePlayerRank = getPlayerRankPosition(displayedRankingProfiles, activePlayer?.id, 'score');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<StrangerThingsEngine | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const soundCueTimerRef = useRef<number | null>(null);
  const soundCueSeqRef = useRef<number>(1);
  const screenStateRef = useRef<GameScreenState>(screenState);
  const overlayRef = useRef<ActiveOverlay>(overlay);
  const visualCuesEnabledRef = useRef<boolean>(userPrefs.visualCues);
  const activePlayerRef = useRef<PlayerProfile | null>(activePlayer);
  const firebaseUserRef = useRef<User | null>(firebaseUser);
  const globalSyncTimerRef = useRef<number | null>(null);
  const latestPendingGlobalSaveRef = useRef<SaveGameData | null>(null);

  screenStateRef.current = screenState;
  overlayRef.current = overlay;
  visualCuesEnabledRef.current = userPrefs.visualCues;
  activePlayerRef.current = activePlayer;
  firebaseUserRef.current = firebaseUser;

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screenState;
    if (screenState === 'title') synthAudio.setMood('title');
  }, [screenState]);

  useEffect(() => {
    if (overlay?.type === 'dialogue') synthAudio.setMood('emotional');
  }, [overlay]);

  // Track OS prefers-reduced-motion live changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    setSystemReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync audio & reduced-motion preferences into Web Audio engine & simulation engine
  useEffect(() => {
    synthAudio.applySettings({
      musicVolume: userPrefs.musicVolume,
      sfxVolume: userPrefs.sfxVolume,
      muted: userPrefs.muted,
    });
    engineRef.current?.setReducedMotion(effectiveReducedMotion);
    engineRef.current?.setReduceFlashing(userPrefs.reduceFlashing);
    if (!userPrefs.visualCues) {
      setSoundCue(null);
    }
  }, [userPrefs, effectiveReducedMotion]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setUserPrefs((prev) => {
      const next: UserPreferences = { ...prev, ...patch };
      saveUserPreferences(next);
      return next;
    });
  }, []);

  const showSoundCue = useCallback((event: SoundCueEvent) => {
    if (!visualCuesEnabledRef.current) return;
    const desc = describeSoundCue(event);
    const id = soundCueSeqRef.current++;
    setSoundCue({ id, label: desc.label, tone: desc.tone });
    if (soundCueTimerRef.current !== null) {
      window.clearTimeout(soundCueTimerRef.current);
    }
    soundCueTimerRef.current = window.setTimeout(() => {
      setSoundCue(null);
    }, 2200);
  }, []);

  // Automatic pause & audio suspend when app loses focus or goes to background (Mobile/Desktop lifecycle)
  useEffect(() => {
    const pauseOnFocusLoss = (suspendAudio: boolean) => {
      engineRef.current?.clearInputs();
      if (suspendAudio) {
        synthAudio.setBackgroundSuspended(true);
      }
      if (screenStateRef.current === 'playing' && !overlayRef.current) {
        engineRef.current?.setPaused(true);
        document.body.dataset.state = 'paused';
        setScreenState('paused');
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        pauseOnFocusLoss(true);
      } else {
        synthAudio.setBackgroundSuspended(false);
      }
    };

    const onWindowBlur = () => {
      pauseOnFocusLoss(false);
    };

    const onWindowFocus = () => {
      synthAudio.setBackgroundSuspended(false);
    };

    const onPageHide = () => {
      pauseOnFocusLoss(true);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  // Notify player if a corrupted local save was restored from rolling backup or quarantined on startup
  useEffect(() => {
    if (initialLoad.current.restoredFromBackup) {
      setNotice({
        text: 'Save principal estava corrompido — último backup válido restaurado automaticamente.',
        tone: 'warning',
      });
      const timer = window.setTimeout(() => setNotice(null), 5500);
      return () => window.clearTimeout(timer);
    }
    if (initialLoad.current.recoveredFromCorruption) {
      setNotice({
        text: 'Save anterior corrompido detectado — backup preservado com segurança.',
        tone: 'warning',
      });
      const timer = window.setTimeout(() => setNotice(null), 5500);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Silent background auto-update check on launch when built from GitHub Actions
  useEffect(() => {
    // APK update prompt only inside the Android app. On the web (Safari/iPhone)
    // it compared the Pages build number against APK releases and kept asking
    // to "update the app" over the login screen.
    if (!isNativeAndroidApk() || !getConfiguredGitHubRepo()) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await checkForAppUpdate();
      if (cancelled) return;
      if (result.status === 'available' && result.latest) {
        setAvailableUpdate(result.latest);
        if (screenStateRef.current === 'title') {
          setShowUpdateModal(true);
        }
      }
    }, 2400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const showNotice = useCallback((text: string, tone: 'info' | 'warning' | 'success' = 'info') => {
    setNotice({ text, tone });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (soundCueTimerRef.current !== null) {
        window.clearTimeout(soundCueTimerRef.current);
      }
      if (globalSyncTimerRef.current !== null) {
        window.clearTimeout(globalSyncTimerRef.current);
      }
    };
  }, []);

  const refreshGlobalRanking = useCallback(async () => {
    setRankingLoading(true);
    try {
      const board = await fetchGlobalRankingBoard(100);
      setGlobalRankings(board);
      setIsGlobalOnline(true);
    } catch {
      setIsGlobalOnline(false);
    } finally {
      setRankingLoading(false);
    }
  }, []);

  const flushGlobalRankingSync = useCallback(async (saveSnap: SaveGameData) => {
    const user = firebaseUserRef.current;
    const cur = activePlayerRef.current;
    if (!user || !cur || cur.id !== user.uid) return;
    try {
      const updated = await syncGlobalRankingFromSave(user.uid, cur, saveSnap);
      if (updated !== cur) {
        setActivePlayer(updated);
        activePlayerRef.current = updated;
        setGlobalRankings((prev) => {
          const exists = prev.some((p) => p.id === updated.id);
          return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [...prev, updated];
        });
      }
    } catch {
      // Keep local save safe; error already structured & logged by handleFirestoreError
    }
  }, []);

  const scheduleGlobalRankingSync = useCallback(
    (saveSnap: SaveGameData, immediate = false) => {
      const user = firebaseUserRef.current;
      const cur = activePlayerRef.current;
      if (!user || !cur || cur.id !== user.uid) return;
      latestPendingGlobalSaveRef.current = saveSnap;
      if (globalSyncTimerRef.current !== null) {
        window.clearTimeout(globalSyncTimerRef.current);
        globalSyncTimerRef.current = null;
      }
      if (immediate) {
        void flushGlobalRankingSync(saveSnap);
        return;
      }
      // Quota-safe debounce (>= 10s during gameplay; never writes on game ticks)
      globalSyncTimerRef.current = window.setTimeout(() => {
        globalSyncTimerRef.current = null;
        if (latestPendingGlobalSaveRef.current) {
          void flushGlobalRankingSync(latestPendingGlobalSaveRef.current);
        }
      }, 10000);
    },
    [flushGlobalRankingSync]
  );

  // Firebase Auth readiness gate + initial Global Ranking load
  useEffect(() => {
    void (async () => {
      const redirectResult = await completeGoogleRedirectSignIn();
      if (redirectResult && !redirectResult.ok) {
        showNotice(redirectResult.error, 'warning');
      }
    })();
    void refreshGlobalRanking();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.info('[auth] state:', user ? 'signed-in' : 'signed-out');
      setFirebaseUser(user);
      firebaseUserRef.current = user;
      setAuthReady(true);

      if (!user) return;

      try {
        const globalProfile = await fetchMyGlobalProfile(user.uid);
        if (globalProfile) {
          setActivePlayer(globalProfile);
          activePlayerRef.current = globalProfile;
          setGlobalRankings((prev) => {
            const exists = prev.some((p) => p.id === globalProfile.id);
            return exists
              ? prev.map((p) => (p.id === globalProfile.id ? globalProfile : p))
              : [...prev, globalProfile];
          });
          setIsGlobalOnline(true);

          const hasLocalSave = Boolean(readStoredSaveWithRecovery().save);
          // Link current local save to this authenticated global profile (preserving returning progress!)
          const currentSnap = engineRef.current?.getSaveSnapshot() || saveData;
          const linkedSave: SaveGameData = {
            ...currentSnap,
            playerId: globalProfile.id,
            playerName: globalProfile.name,
            stats: {
              ...currentSnap.stats,
              bestScore: Math.max(currentSnap.stats.bestScore, globalProfile.bestScore),
            },
          };
          setSaveData(linkedSave);
          engineRef.current?.applySave(linkedSave, false);
          if (hasLocalSave) {
            writeStoredSaveSafely(linkedSave);
            void flushGlobalRankingSync(linkedSave);
          }

          setPlayerModalMode((prev) =>
            prev === 'mandatory_new' || prev === 'mandatory_returning' ? null : prev
          );
        } else if (!autostart) {
          // Signed in with Google, but has not chosen a globally unique nickname yet!
          const hasLocalSave = Boolean(readStoredSaveWithRecovery().save);
          setPlayerModalMode(hasLocalSave ? 'mandatory_returning' : 'mandatory_new');
        }
      } catch {
        // Offline or transient read failure; user can still play locally or retry
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mount Canvas & Simulation Engine ONCE (decoupled from React HUD re-renders)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new StrangerThingsEngine(canvas, saveData, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onOpenDialogue: (dialogueId) => {
        engine.setPaused(true);
        setOverlay({ type: 'dialogue', id: dialogueId });
      },
      onOpenPuzzle: (puzzleId) => {
        engine.setPaused(true);
        setOverlay({ type: 'puzzle', id: puzzleId });
      },
      onOpenDocument: (docId) => {
        engine.setPaused(true);
        setOverlay({ type: 'document', id: docId });
      },
      onNotice: (msg, tone) => showNotice(msg, tone || 'info'),
      onSoundCue: (event) => showSoundCue(event),
      onSaveChanged: (updated) => {
        const curPlayer = activePlayerRef.current;
        const bound: SaveGameData = curPlayer
          ? { ...updated, playerId: curPlayer.id, playerName: curPlayer.name }
          : updated;
        setSaveData(bound);
        setHasSavedGame(true);
        if (curPlayer) {
          if (firebaseUserRef.current && curPlayer.id === firebaseUserRef.current.uid) {
            scheduleGlobalRankingSync(bound, false);
          } else {
            const refreshed = syncPlayerProfileFromSave(bound);
            setPlayerProfiles(refreshed);
            const match = refreshed.find((p) => p.id === curPlayer.id);
            if (match) {
              setActivePlayer(match);
              activePlayerRef.current = match;
            }
          }
        }
      },
      onGameOver: (summary) => {
        engine.setPaused(true);
        setOverlay(null);
        const curPlayer = activePlayerRef.current;
        const snap = engine.getSaveSnapshot();
        if (curPlayer) {
          const bound: SaveGameData = {
            ...snap,
            playerId: curPlayer.id,
            playerName: curPlayer.name,
            stats: {
              ...snap.stats,
              score: Math.max(snap.stats.score, summary.score),
              bestScore: Math.max(snap.stats.bestScore, summary.bestScore, summary.score),
            },
          };
          if (firebaseUserRef.current && curPlayer.id === firebaseUserRef.current.uid) {
            scheduleGlobalRankingSync(bound, true);
          } else {
            const refreshed = syncPlayerProfileFromSave(bound);
            setPlayerProfiles(refreshed);
            const match = refreshed.find((p) => p.id === curPlayer.id);
            if (match) {
              setActivePlayer(match);
              activePlayerRef.current = match;
            }
          }
        }
        setRunSummary({
          ...summary,
          playerName: curPlayer?.name || summary.playerName,
        });
        setScreenState('gameover');
      },
      onPauseRequest: () => {
        if (overlayRef.current) {
          if (overlayRef.current.type === 'dialogue') {
            if (screenStateRef.current === 'playing') {
              engine.setPaused(true);
              setScreenState('paused');
            } else if (screenStateRef.current === 'paused') {
              synthAudio.unlock();
              setScreenState('playing');
            }
            return;
          }
          setOverlay(null);
          engine.setPaused(false);
          return;
        }
        if (screenStateRef.current === 'playing') {
          engine.setPaused(true);
          setScreenState('paused');
        } else if (screenStateRef.current === 'paused') {
          synthAudio.unlock();
          engine.setPaused(false);
          setScreenState('playing');
        }
      },
    });

    engine.setReducedMotion(effectiveReducedMotion);
    engine.setReduceFlashing(userPrefs.reduceFlashing);
    engineRef.current = engine;
    engine.start(!autostart);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Additional RPG modal keyboard shortcuts (I = Inventory, C = Characters, Tab = World Map, M = Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenStateRef.current !== 'playing') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'KeyM') {
        setUserPrefs((prev) => {
          const next = { ...prev, muted: !prev.muted };
          saveUserPreferences(next);
          return next;
        });
        return;
      }

      if (e.code === 'KeyI') {
        e.preventDefault();
        if (overlayRef.current?.type === 'inventory') {
          setOverlay(null);
          engineRef.current?.setPaused(false);
        } else {
          engineRef.current?.setPaused(true);
          setOverlay({ type: 'inventory', tab: 'items' });
        }
      } else if (e.code === 'KeyK') {
        e.preventDefault();
        if (overlayRef.current?.type === 'inventory' && overlayRef.current.tab === 'workshop') {
          setOverlay(null);
          engineRef.current?.setPaused(false);
        } else {
          engineRef.current?.setPaused(true);
          setOverlay({ type: 'inventory', tab: 'workshop' });
        }
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        if (overlayRef.current?.type === 'characters') {
          setOverlay(null);
          engineRef.current?.setPaused(false);
        } else {
          engineRef.current?.setPaused(true);
          setOverlay({ type: 'characters' });
        }
      } else if (e.code === 'Tab') {
        e.preventDefault();
        if (overlayRef.current?.type === 'worldmap') {
          setOverlay(null);
          engineRef.current?.setPaused(false);
        } else {
          engineRef.current?.setPaused(true);
          setOverlay({ type: 'worldmap' });
        }
      } else if (e.code === 'KeyH' && !overlayRef.current) {
        e.preventDefault();
        quickHealRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncActivePlayerRanking = useCallback(
    (nextSave: SaveGameData) => {
      const curPlayer = activePlayerRef.current;
      if (!curPlayer) return;
      const bound: SaveGameData = {
        ...nextSave,
        playerId: curPlayer.id,
        playerName: curPlayer.name,
      };
      if (firebaseUserRef.current && curPlayer.id === firebaseUserRef.current.uid) {
        scheduleGlobalRankingSync(bound, true);
        return;
      }
      const refreshed = syncPlayerProfileFromSave(bound);
      setPlayerProfiles(refreshed);
      const match = refreshed.find((p) => p.id === curPlayer.id);
      if (match) {
        setActivePlayer(match);
        activePlayerRef.current = match;
      }
    },
    [scheduleGlobalRankingSync]
  );

  const enterPlaying = useCallback(
    (nextSave: SaveGameData, reloadMap: boolean) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      synthAudio.unlock();
      const curPlayer = activePlayerRef.current;
      const boundSave: SaveGameData = curPlayer
        ? { ...nextSave, playerId: curPlayer.id, playerName: curPlayer.name }
        : nextSave;
      setSaveData(boundSave);
      setOverlay(null);
      setRunSummary(null);
      document.body.dataset.state = 'playing';
      setScreenState('playing');
      const engine = engineRef.current;
      if (engine) {
        engine.applySave(boundSave, reloadMap);
        engine.setTitleMode(false);
        engine.setPaused(false);
        engine.persistAutoSave();
      }
      syncActivePlayerRanking(boundSave);
    },
    [syncActivePlayerRanking]
  );

  const handleSignInGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const res = await signInWithGoogle();
    if (!res.ok) return { ok: false, error: res.error };
    // Apply the popup result immediately instead of relying only on
    // onAuthStateChanged, which can lag/never fire if the listener was
    // registered before persistence finished restoring on iOS.
    setFirebaseUser(res.user);
    firebaseUserRef.current = res.user;
    setAuthReady(true);
    return { ok: true };
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    await signOutGoogle();
    setFirebaseUser(null);
    firebaseUserRef.current = null;
    setActivePlayer(null);
    activePlayerRef.current = null;
    setPlayerModalMode(hasSavedGame ? 'mandatory_returning' : 'mandatory_new');
    showNotice('Conta Google desconectada.', 'info');
  }, [hasSavedGame, showNotice]);

  const handleClaimGlobalName = useCallback(
    async (rawName: string): Promise<{ ok: boolean; error?: string }> => {
      const user = firebaseUserRef.current;
      if (!user) return { ok: false, error: 'Entre com sua conta Google primeiro.' };

      const migratingUnnamedSave =
        playerModalMode === 'mandatory_returning' || hasSavedGame;
      const currentSnap = migratingUnnamedSave
        ? engineRef.current?.getSaveSnapshot() || saveData
        : null;

      try {
        const res = await claimGlobalPlayerProfile(user.uid, rawName, currentSnap);
        if (!res.ok) return { ok: false, error: res.error };

        const baseSave = currentSnap || createNewSaveData(selectedTitleChar);
        const linkedSave: SaveGameData = {
          ...baseSave,
          playerId: res.profile.id,
          playerName: res.profile.name,
        };

        if (currentSnap) {
          writeStoredSaveSafely(linkedSave);
          setHasSavedGame(true);
        }
        setSaveData(linkedSave);
        setActivePlayer(res.profile);
        activePlayerRef.current = res.profile;
        engineRef.current?.applySave(linkedSave, false);
        setPlayerModalMode(null);
        setGlobalRankings((prev) => {
          const exists = prev.some((p) => p.id === res.profile.id);
          return exists
            ? prev.map((p) => (p.id === res.profile.id ? res.profile : p))
            : [...prev, res.profile];
        });
        setIsGlobalOnline(true);
        showNotice(`Apelido global “${res.profile.name}” registrado no Ranking!`, 'success');
        void refreshGlobalRanking();

        const queued = pendingStartAction;
        setPendingStartAction(null);
        if (queued?.type === 'continue') {
          enterPlaying(linkedSave, true);
        } else if (queued?.type === 'new') {
          const fresh = createNewSaveData(queued.charId || selectedTitleChar);
          fresh.playerId = res.profile.id;
          fresh.playerName = res.profile.name;
          fresh.stats.bestScore = res.profile.bestScore;
          enterPlaying(fresh, true);
        }
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Erro ao salvar no Ranking Global. Verifique sua conexão e tente novamente.',
        };
      }
    },
    [
      enterPlaying,
      hasSavedGame,
      pendingStartAction,
      playerModalMode,
      refreshGlobalRanking,
      saveData,
      selectedTitleChar,
      showNotice,
    ]
  );

  const handleRenameGlobalName = useCallback(
    async (newRawName: string): Promise<{ ok: boolean; error?: string }> => {
      const user = firebaseUserRef.current;
      const cur = activePlayerRef.current;
      if (!user || !cur) return { ok: false, error: 'Sessão Google não encontrada.' };
      try {
        const res = await renameGlobalPlayerProfile(user.uid, cur, newRawName);
        if (!res.ok) return { ok: false, error: res.error };

        const currentSnap = engineRef.current?.getSaveSnapshot() || saveData;
        const renamedSave: SaveGameData = {
          ...currentSnap,
          playerId: res.profile.id,
          playerName: res.profile.name,
        };
        if (hasSavedGame) {
          writeStoredSaveSafely(renamedSave);
        }
        setSaveData(renamedSave);
        setActivePlayer(res.profile);
        activePlayerRef.current = res.profile;
        engineRef.current?.applySave(renamedSave, false);
        setGlobalRankings((prev) =>
          prev.map((p) => (p.id === res.profile.id ? res.profile : p))
        );
        setPlayerModalMode(null);
        showNotice(`Apelido global atualizado para “${res.profile.name}”!`, 'success');
        void refreshGlobalRanking();
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Não foi possível renomear no Ranking Global. Tente novamente.',
        };
      }
    },
    [hasSavedGame, refreshGlobalRanking, saveData, showNotice]
  );

  const handleStartNew = useCallback(
    (charOverride?: CharacterId) => {
      if (!activePlayerRef.current) {
        setPendingStartAction({ type: 'new', charId: charOverride || selectedTitleChar });
        setPlayerModalMode(hasSavedGame ? 'mandatory_returning' : 'mandatory_new');
        return;
      }
      const prevSnap = engineRef.current?.getSaveSnapshot() || saveData;
      const preservedBestScore = Math.max(
        prevSnap.stats.bestScore,
        prevSnap.stats.score,
        activePlayerRef.current.bestScore
      );
      const fresh = createNewSaveData(charOverride || selectedTitleChar);
      fresh.playerId = activePlayerRef.current.id;
      fresh.playerName = activePlayerRef.current.name;
      fresh.stats.bestScore = preservedBestScore;
      enterPlaying(fresh, true);
      showNotice('Capítulo 1 iniciado — Fale com Robin Buckley na Praça de Hawkins.', 'info');
    },
    [enterPlaying, hasSavedGame, saveData, selectedTitleChar, showNotice]
  );

  const handleContinue = useCallback(() => {
    if (!activePlayerRef.current) {
      setPendingStartAction({ type: 'continue' });
      setPlayerModalMode(hasSavedGame ? 'mandatory_returning' : 'mandatory_new');
      return;
    }
    const result = readStoredSaveWithRecovery();
    if (result.restoredFromBackup && result.save) {
      enterPlaying(result.save, true);
      showNotice(
        `Save principal corrompido — backup restaurado em ${GAME_MAPS[result.save.currentMap].name}.`,
        'warning'
      );
      return;
    }
    if (result.recoveredFromCorruption) {
      const fresh = createNewSaveData(selectedTitleChar);
      fresh.playerId = activePlayerRef.current.id;
      fresh.playerName = activePlayerRef.current.name;
      setHasSavedGame(false);
      enterPlaying(fresh, true);
      showNotice(
        'Save anterior estava corrompido (backup preservado). Nova campanha iniciada com segurança.',
        'warning'
      );
      return;
    }
    const loaded = result.save || saveData;
    enterPlaying(loaded, true);
    showNotice(`Campanha retomada em ${GAME_MAPS[loaded.currentMap].name}.`, 'info');
  }, [enterPlaying, hasSavedGame, saveData, selectedTitleChar, showNotice]);

  const handleRegisterPlayer = useCallback(
    (rawName: string): { ok: boolean; error?: string } => {
      const migratingUnnamedSave =
        playerModalMode === 'mandatory_returning' || (hasSavedGame && !activePlayerRef.current);

      if (migratingUnnamedSave) {
        const currentSnap = engineRef.current?.getSaveSnapshot() || saveData;
        const res = registerNewPlayer(rawName, currentSnap);
        if (!res.ok) return { ok: false, error: res.error };

        const linkedSave: SaveGameData = {
          ...currentSnap,
          playerId: res.profile.id,
          playerName: res.profile.name,
        };
        writeStoredSaveSafely(linkedSave);
        savePlayerPersonalSave(res.profile.id, linkedSave);
        setSaveData(linkedSave);
        setHasSavedGame(true);
        setPlayerProfiles(res.profiles);
        setActivePlayer(res.profile);
        activePlayerRef.current = res.profile;
        engineRef.current?.applySave(linkedSave, false);
        setPlayerModalMode(null);
        showNotice(`Campanha vinculada ao jogador ${res.profile.name}!`, 'success');

        const queued = pendingStartAction;
        setPendingStartAction(null);
        if (queued?.type === 'continue') {
          enterPlaying(linkedSave, true);
        } else if (queued?.type === 'new') {
          const fresh = createNewSaveData(queued.charId || selectedTitleChar);
          fresh.playerId = res.profile.id;
          fresh.playerName = res.profile.name;
          fresh.stats.bestScore = res.profile.bestScore;
          enterPlaying(fresh, true);
        }
        return { ok: true };
      }

      // Preserve outgoing active player's personal save before creating another player
      if (activePlayerRef.current && hasSavedGame) {
        const outgoingSnap = engineRef.current?.getSaveSnapshot() || saveData;
        savePlayerPersonalSave(activePlayerRef.current.id, {
          ...outgoingSnap,
          playerId: activePlayerRef.current.id,
          playerName: activePlayerRef.current.name,
        });
      }

      const res = registerNewPlayer(rawName, null);
      if (!res.ok) return { ok: false, error: res.error };

      const fresh = createNewSaveData(selectedTitleChar);
      fresh.playerId = res.profile.id;
      fresh.playerName = res.profile.name;
      setSaveData(fresh);
      setHasSavedGame(false);
      setPlayerProfiles(res.profiles);
      setActivePlayer(res.profile);
      activePlayerRef.current = res.profile;
      engineRef.current?.applySave(fresh, true);
      setPlayerModalMode(null);
      showNotice(`Jogador ${res.profile.name} registrado no Ranking de Hawkins!`, 'success');

      const queued = pendingStartAction;
      setPendingStartAction(null);
      if (queued) {
        enterPlaying(fresh, true);
      }
      return { ok: true };
    },
    [
      enterPlaying,
      hasSavedGame,
      pendingStartAction,
      playerModalMode,
      saveData,
      selectedTitleChar,
      showNotice,
    ]
  );

  const handleSelectExistingPlayer = useCallback(
    (playerId: string) => {
      const target = playerProfiles.find((p) => p.id === playerId);
      if (!target) return;

      if (activePlayerRef.current && activePlayerRef.current.id !== target.id && hasSavedGame) {
        const outgoingSnap = engineRef.current?.getSaveSnapshot() || saveData;
        savePlayerPersonalSave(activePlayerRef.current.id, {
          ...outgoingSnap,
          playerId: activePlayerRef.current.id,
          playerName: activePlayerRef.current.name,
        });
      }

      setActivePlayerId(target.id);
      setActivePlayer(target);
      activePlayerRef.current = target;

      const personalSave = getPlayerPersonalSave(target.id);
      if (personalSave) {
        const bound: SaveGameData = {
          ...personalSave,
          playerId: target.id,
          playerName: target.name,
        };
        writeStoredSaveSafely(bound);
        setSaveData(bound);
        setSelectedTitleChar(bound.activeCharacter);
        setHasSavedGame(true);
        engineRef.current?.applySave(bound, true);
      } else {
        const fresh = createNewSaveData(target.favoriteCharacter);
        fresh.playerId = target.id;
        fresh.playerName = target.name;
        fresh.stats.bestScore = target.bestScore;
        setSaveData(fresh);
        setSelectedTitleChar(target.favoriteCharacter);
        setHasSavedGame(false);
        engineRef.current?.applySave(fresh, true);
      }

      setPlayerModalMode(null);
      setPendingStartAction(null);
      showNotice(`Jogador ativo alterado para ${target.name}.`, 'info');
    },
    [hasSavedGame, playerProfiles, saveData, showNotice]
  );

  const handleRenameActivePlayer = useCallback(
    (newRawName: string): { ok: boolean; error?: string } => {
      const cur = activePlayerRef.current;
      if (!cur) return { ok: false, error: 'Nenhum jogador ativo.' };
      const res = renamePlayerProfile(cur.id, newRawName);
      if (!res.ok) return { ok: false, error: res.error };

      const currentSnap = engineRef.current?.getSaveSnapshot() || saveData;
      const renamedSave: SaveGameData = {
        ...currentSnap,
        playerId: res.profile.id,
        playerName: res.profile.name,
      };
      if (hasSavedGame) {
        writeStoredSaveSafely(renamedSave);
        savePlayerPersonalSave(res.profile.id, renamedSave);
      }
      setSaveData(renamedSave);
      setPlayerProfiles(res.profiles);
      setActivePlayer(res.profile);
      activePlayerRef.current = res.profile;
      engineRef.current?.applySave(renamedSave, false);
      setPlayerModalMode(null);
      showNotice(`Nome atualizado para ${res.profile.name}!`, 'success');
      return { ok: true };
    },
    [hasSavedGame, saveData, showNotice]
  );

  const handleCloseOverlay = useCallback(() => {
    setOverlay(null);
    engineRef.current?.setPaused(false);
  }, []);

  const handleDialogueComplete = useCallback(
    (dialogueId: string) => {
      const seq = DIALOGUES[dialogueId];
      const engine = engineRef.current;
      if (seq && engine) {
        const snap = engine.getSaveSnapshot();
        const nextFlags = { ...snap.flags };
        const isFirstCompletion = !snap.flags[`xp_dialogue_${dialogueId}`];
        if (seq.onCompleteFlag) nextFlags[seq.onCompleteFlag] = true;
        nextFlags[`xp_dialogue_${dialogueId}`] = true;

        let nextInv = snap.inventory;
        if (seq.grantItemId && !snap.flags[`granted_${dialogueId}`]) {
          nextInv = addItemToInventory(nextInv, seq.grantItemId, 1);
          nextFlags[`granted_${dialogueId}`] = true;
        }

        let nextDocs = snap.collectedDocuments;
        if (seq.grantDocumentId && !nextDocs.includes(seq.grantDocumentId)) {
          nextDocs = [...nextDocs, seq.grantDocumentId];
        }

        const dialogueXpTable: Record<string, number> = {
          intro_robin: 80,
          eddie_forest: 65,
          joyce_cemetery: 75,
          hopper_lab: 70,
          creel_whisper: 45,
          vecna_confrontation: 50,
          murray_bunker: 85,
          henry_memory_echo: 90,
          robin_lake: 80,
          owens_mirror: 95,
          dimension_x_monolith: 110,
          mind_lair_confrontation: 120,
        };
        const rewardXp = isFirstCompletion ? dialogueXpTable[dialogueId] || (dialogueId.startsWith('act2_') ? 700 : dialogueId.startsWith('arc_') ? 600 : dialogueId.startsWith('ending_') ? 500 : dialogueId.startsWith('npc_') ? 200 : 40) : 0;

        const nextSave: SaveGameData = {
          ...snap,
          flags: nextFlags,
          inventory: nextInv,
          collectedDocuments: nextDocs,
          chapter: computeCampaignChapter(
            nextFlags,
            snap.solvedPuzzles,
            snap.defeatedBosses,
            nextDocs,
            Math.max(snap.chapter, seq.advanceChapter || snap.chapter)
          ),
        };
        setSaveData(nextSave);
        engine.applySave(nextSave, false);
        if (rewardXp > 0) {
          engine.awardExternalXp(rewardXp);
        } else {
          engine.persistAutoSave();
        }
        showNotice(
          rewardXp > 0
            ? `Objetivo atualizado: ${seq.title} (+${rewardXp} XP)`
            : `Objetivo atualizado: ${seq.title}`,
          'success'
        );
      }
      setOverlay(null);
      engineRef.current?.setPaused(false);
      if (dialogueId.startsWith('ending_')) {
        engineRef.current?.checkFinalVictory();
      }
    },
    [showNotice]
  );

  const handlePuzzleSolved = useCallback(
    (puzzleId: PuzzleId) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const alreadySolved = snap.solvedPuzzles.includes(puzzleId);
      const nextSolved = alreadySolved ? snap.solvedPuzzles : [...snap.solvedPuzzles, puzzleId];
      const nextFlags = { ...snap.flags };
      let nextInv = snap.inventory;
      let nextChapter = snap.chapter;
      let msg = 'Enigma resolvido!';
      let rewardXp = 0;

      if (puzzleId === 'school_lock') {
        nextFlags.school_lock_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'walkman_tape', 1);
          rewardXp = 120;
        }
        nextChapter = Math.max(nextChapter, 3);
        msg = 'Arquivo da Escola aberto (+120 XP)! Siga para a Casa Creel a oeste de Hawkins.';
      } else if (puzzleId === 'creel_clock') {
        nextFlags.creel_clock_solved = true;
        if (!alreadySolved) rewardXp = 160;
        nextChapter = Math.max(nextChapter, 4);
        msg = 'Relógio Creel alinhado (+160 XP)! Siga a leste pela Floresta até o Laboratório.';
      } else if (puzzleId === 'lab_terminal') {
        nextFlags.lab_terminal_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'lab_keycard', 1);
          rewardXp = 190;
        }
        nextChapter = Math.max(nextChapter, 5);
        msg = 'Terminal NINA desbloqueado (+190 XP)! O elevador para os Túneis Subterrâneos abriu!';
      } else if (puzzleId === 'byers_lights') {
        nextFlags.byers_lights_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'walkman_tape', 1);
          nextInv = addItemToInventory(nextInv, 'upside_spore', 1);
          rewardXp = 150;
        }
        msg = 'Sinal das Luzes de Natal decifrado (+150 XP)! A parede vibrou com um eco do Mundo Invertido.';
      } else if (puzzleId === 'arcade_cipher') {
        nextFlags.arcade_cipher_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'alkaline_battery', 2);
          nextInv = addItemToInventory(nextInv, 'magnetic_tape', 1);
          rewardXp = 140;
        }
        msg = 'Modo diagnóstico do Dig Dug ativado (+140 XP)! Frequências ocultas gravadas em fita.';
      } else if (puzzleId === 'bunker_reactor') {
        nextFlags.bunker_reactor_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'dimension_shard', 1);
          nextInv = addItemToInventory(nextInv, 'psychic_ampoule', 1);
          rewardXp = 190;
        }
        msg = 'Reator Soviético estabilizado (+190 XP)! Fragmento Dimensional coletado.';
      } else if (puzzleId === 'creel_attic_chimes') {
        nextFlags.creel_attic_chimes_solved = true;
        if (!alreadySolved) {
          nextInv = addItemToInventory(nextInv, 'dimension_shard', 1);
          nextInv = addItemToInventory(nextInv, 'walkman_tape', 1);
          rewardXp = 210;
        }
        msg = 'Sinos do Sótão revertidos (+210 XP)! O eco de Henry recuou diante da música.';
      }

      const syncedChapter = computeCampaignChapter(
        nextFlags,
        nextSolved,
        snap.defeatedBosses,
        snap.collectedDocuments,
        nextChapter
      );

      const nextSave: SaveGameData = {
        ...snap,
        solvedPuzzles: nextSolved,
        flags: nextFlags,
        inventory: nextInv,
        chapter: syncedChapter,
        stats: {
          ...snap.stats,
          score: snap.stats.score + (alreadySolved ? 0 : 450),
          bestScore: Math.max(snap.stats.bestScore, snap.stats.score + (alreadySolved ? 0 : 450)),
        },
      };
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      if (rewardXp > 0) {
        engine.awardExternalXp(rewardXp);
      } else {
        engine.persistAutoSave();
      }
      setOverlay(null);
      engine.setPaused(false);
      showNotice(msg, 'success');
    },
    [showNotice]
  );

  const handleSelectCharacter = useCallback(
    (charId: CharacterId) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const nextSave = switchActiveCharacterPreservingVitality(snap, charId);
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.persistAutoSave();
      showNotice(`${CHARACTERS[charId].name} assumiu a liderança!`, 'info');
    },
    [showNotice]
  );

  const handleUnlockSkill = useCallback(
    (charId: CharacterId, skillId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = unlockSkillNode(charId, snap.characterProgress[charId], skillId);
      if (!res.success) return;
      const nextSave: SaveGameData = {
        ...snap,
        characterProgress: {
          ...snap.characterProgress,
          [charId]: res.next,
        },
      };
      synthAudio.playSfx('level_up');
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.persistAutoSave();
    },
    []
  );

  const handleUseItem = useCallback(
    (itemId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const stats = computeCharacterStats(
        snap.activeCharacter,
        snap.characterProgress[snap.activeCharacter],
        snap.inventory,
        snap.solvedInvestigations
      );
      const targetItem = snap.inventory.find((i) => i.id === itemId);
      if (
        !targetItem ||
        !canConsumeItemEffectively(
          targetItem,
          snap.playerHp,
          stats.maxHp,
          snap.playerEnergy,
          stats.maxEnergy,
          Boolean(hud?.curseActive)
        )
      ) {
        showNotice('Vida e Energia já estão no máximo para este suprimento.', 'info');
        return;
      }
      const res = consumeInventoryItem(
        snap.inventory,
        itemId,
        snap.playerHp,
        stats.maxHp,
        snap.playerEnergy,
        stats.maxEnergy
      );
      if (!res.used) return;

      const nextSave: SaveGameData = {
        ...snap,
        inventory: res.inventory,
        playerHp: res.hp,
        playerEnergy: res.energy,
      };
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.healAndClearCurse(
        res.hp,
        res.energy,
        res.clearsCurse,
        res.hp - snap.playerHp,
        res.energy - snap.playerEnergy
      );
      showNotice(`Usado: ${targetItem.name}`, 'success');
    },
    [hud?.curseActive, showNotice]
  );

  const handleQuickHeal = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const snap = engine.getSaveSnapshot();
    const stats = computeCharacterStats(
      snap.activeCharacter,
      snap.characterProgress[snap.activeCharacter],
      snap.inventory,
      snap.solvedInvestigations
    );
    const chosen = selectBestQuickHealItem(
      snap.inventory,
      snap.playerHp,
      stats.maxHp,
      snap.playerEnergy,
      stats.maxEnergy,
      Boolean(hud?.curseActive)
    );
    if (!chosen) {
      showNotice('Sem suprimentos de cura na mochila.', 'warning');
      return;
    }
    if (
      snap.playerHp >= stats.maxHp &&
      snap.playerEnergy >= stats.maxEnergy &&
      !hud?.curseActive
    ) {
      showNotice('Vida e Energia já estão no máximo.', 'info');
      return;
    }
    const res = consumeInventoryItem(
      snap.inventory,
      chosen.id,
      snap.playerHp,
      stats.maxHp,
      snap.playerEnergy,
      stats.maxEnergy
    );
    if (!res.used) return;
    const nextSave: SaveGameData = {
      ...snap,
      inventory: res.inventory,
      playerHp: res.hp,
      playerEnergy: res.energy,
    };
    setSaveData(nextSave);
    engine.applySave(nextSave, false);
    engine.healAndClearCurse(
      res.hp,
      res.energy,
      res.clearsCurse,
      res.hp - snap.playerHp,
      res.energy - snap.playerEnergy
    );
    showNotice(`Usado: ${chosen.name}`, 'success');
  }, [hud?.curseActive, showNotice]);

  const quickHealRef = useRef<() => void>(() => {});
  quickHealRef.current = handleQuickHeal;

  const handleEquipItem = useCallback(
    (itemId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const item = snap.inventory.find((i) => i.id === itemId && i.category === 'equipment');
      if (!item) return;
      const cid = snap.activeCharacter;
      const prog = snap.characterProgress[cid];
      const nextProg = {
        ...prog,
        equippedWeapon: item.slot === 'weapon' ? item.name : prog.equippedWeapon,
        equippedAccessory: item.slot === 'accessory' ? item.name : prog.equippedAccessory,
      };
      const nextSave: SaveGameData = {
        ...snap,
        characterProgress: {
          ...snap.characterProgress,
          [cid]: nextProg,
        },
      };
      synthAudio.playSfx('pickup');
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.persistAutoSave();
      showNotice(`${item.name} equipado em ${CHARACTERS[cid].name}.`, 'success');
    },
    [showNotice]
  );

  const handleCraftRecipe = useCallback(
    (recipeId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = craftRecipe(snap.inventory, recipeId);
      if (!res.success) {
        showNotice('Materiais insuficientes para esta receita.', 'warning');
        return;
      }
      const nextSave: SaveGameData = {
        ...snap,
        inventory: res.inventory,
        craftedCount: (snap.craftedCount || 0) + 1,
      };
      synthAudio.playSfx('pickup');
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.persistAutoSave();
      showNotice(`Forjado na Oficina: ${res.craftedItemName}!`, 'success');
    },
    [showNotice]
  );

  const handleUpgradeGear = useCallback(
    (charId: CharacterId, slot: GearSlot) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = upgradeCharacterGear(snap, charId, slot);
      if (!res.success) {
        showNotice('Materiais insuficientes para aprimorar este equipamento.', 'warning');
        return;
      }
      synthAudio.playSfx('level_up');
      setSaveData(res.nextSave);
      engine.applySave(res.nextSave, false);
      engine.persistAutoSave();
      const label = slot === 'weapon' ? 'Arma' : 'Armadura';
      showNotice(
        `${label} de ${CHARACTERS[charId].name} aprimorada para Nível ${GEAR_TIER_ROMAN[res.newTier]}!`,
        'success'
      );
    },
    [showNotice]
  );

  const handleSolveInvestigation = useCallback(
    (investigationId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = solveInvestigation(snap, investigationId);
      if (!res.success || !res.definition) return;
      synthAudio.playSfx('level_up');
      setSaveData(res.nextSave);
      engine.applySave(res.nextSave, false);
      if (res.rewardXp > 0) {
        engine.awardExternalXp(res.rewardXp);
      } else {
        engine.persistAutoSave();
      }
      showNotice(
        `Dedução concluída: ${res.definition.title}! Bônus: ${res.definition.bonusLabel}`,
        'success'
      );
    },
    [showNotice]
  );

  const handleClaimSideQuest = useCallback(
    (questId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = claimSideQuestReward(snap, questId);
      if (!res.success || !res.definition) return;
      synthAudio.playSfx('level_up');
      setSaveData(res.nextSave);
      engine.applySave(res.nextSave, false);
      if (res.rewardXp > 0) {
        engine.awardExternalXp(res.rewardXp);
      } else {
        engine.persistAutoSave();
      }
      showNotice(
        `Missão Secundária concluída: ${res.definition.title} (+${res.rewardXp} XP)!`,
        'success'
      );
    },
    [showNotice]
  );

  const handleClaimContract = useCallback(
    (contractId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      const res = claimHuntingContract(snap, contractId);
      if (!res.success || !res.definition) return;
      synthAudio.playSfx('level_up');
      setSaveData(res.nextSave);
      engine.applySave(res.nextSave, false);
      if (res.rewardXp > 0) {
        engine.awardExternalXp(res.rewardXp);
      } else {
        engine.persistAutoSave();
      }
      showNotice(
        `Contrato de Caça pago: ${res.definition.title} (+${res.rewardXp} XP)!`,
        'success'
      );
    },
    [showNotice]
  );

  const handleStartSurvival = useCallback(() => {
    setOverlay(null);
    engineRef.current?.setPaused(false);
    engineRef.current?.startSurvivalMode();
  }, []);

  const handleStopSurvival = useCallback(() => {
    engineRef.current?.stopSurvivalMode();
  }, []);

  const handleChangeDifficulty = useCallback(
    (difficulty: GameDifficulty) => {
      const engine = engineRef.current;
      if (!engine) return;
      const snap = engine.getSaveSnapshot();
      if ((snap.difficulty || 'normal') === difficulty) return;
      const nextSave: SaveGameData = { ...snap, difficulty };
      synthAudio.playSfx('menu_select');
      setSaveData(nextSave);
      engine.applySave(nextSave, false);
      engine.persistAutoSave();
      showNotice(`Dificuldade alterada para ${DIFFICULTY_META[difficulty].label}.`, 'info');
    },
    [showNotice]
  );

  const handleStartNewGamePlus = useCallback(() => {
    const snap = engineRef.current?.getSaveSnapshot() || saveData;
    const ngSave = createNewGamePlusSave(snap);
    enterPlaying(ngSave, true);
    showNotice(
      `Nova Campanha+ (NG+${ngSave.ngPlusCycle} · Pesadelo) iniciada! Níveis, forjas e relíquias preservados.`,
      'success'
    );
  }, [enterPlaying, saveData, showNotice]);

  const handleFastTravel = useCallback((mapId: MapId) => {
    setOverlay(null);
    engineRef.current?.setPaused(false);
    engineRef.current?.travelToMap(mapId);
  }, []);

  const handleExportJson = useCallback(() => {
    const snap = engineRef.current?.getSaveSnapshot() || saveData;
    const blob = new Blob([serializeSaveData(snap)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stranger-things-hawkins-save.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Arquivo de save JSON exportado.', 'success');
  }, [saveData, showNotice]);

  const handleImportJson = useCallback(
    (raw: string) => {
      const parsed = parseSaveData(raw);
      if (!parsed) {
        showNotice('Arquivo JSON de save inválido.', 'warning');
        return;
      }
      enterPlaying(parsed, true);
      showNotice('Save JSON carregado com sucesso!', 'success');
    },
    [enterPlaying, showNotice]
  );

  const handleRetryAfterGameOver = useCallback(() => {
    if (runSummary?.outcome === 'victory') {
      const activeChar = engineRef.current?.getSaveSnapshot().activeCharacter || saveData.activeCharacter;
      handleStartNew(activeChar);
      return;
    }
    const snap = engineRef.current?.getSaveSnapshot() || saveData;
    const mapDef = GAME_MAPS[snap.currentMap];
    const stats = computeCharacterStats(
      snap.activeCharacter,
      snap.characterProgress[snap.activeCharacter],
      snap.inventory,
      snap.solvedInvestigations
    );
    const restored: SaveGameData = {
      ...snap,
      playerX: mapDef.checkpointPos.x,
      playerY: mapDef.checkpointPos.y,
      playerHp: stats.maxHp,
      playerEnergy: stats.maxEnergy,
    };
    enterPlaying(restored, true);
    showNotice('Renascido no último Checkpoint.', 'info');
  }, [enterPlaying, handleStartNew, runSummary?.outcome, saveData, showNotice]);

  const handleReturnTitle = useCallback(() => {
    setOverlay(null);
    setRunSummary(null);
    setPauseSubModal(null);
    setTitleModal(null);
    setScreenState('title');
    engineRef.current?.setTitleMode(true);
  }, []);

  const handleEraseLocalData = useCallback(() => {
    clearAllLocalGameData();
    const fresh = createNewSaveData('eleven');
    setSelectedTitleChar('eleven');
    setSaveData(fresh);
    setHasSavedGame(false);
    setPlayerProfiles([]);
    setActivePlayer(null);
    activePlayerRef.current = null;
    setShowRankingModal(false);
    setUserPrefs({ ...DEFAULT_USER_PREFERENCES });
    setGraphicsQuality('high');
    setSoundCue(null);
    setOverlay(null);
    setRunSummary(null);
    setPauseSubModal(null);
    setTitleModal(null);
    setScreenState('title');
    setPlayerModalMode('mandatory_new');
    if (engineRef.current) {
      engineRef.current.setGraphicsQuality('high');
      engineRef.current.applySave(fresh, true);
      engineRef.current.setTitleMode(true);
    }
    showNotice('Todos os dados locais (save, ranking, perfis e preferências) foram apagados.', 'success');
  }, [showNotice]);

  const handleCycleDialogueSpeed = useCallback(() => {
    const order: Array<UserPreferences['dialogueSpeed']> = ['normal', 'fast', 'instant'];
    const idx = order.indexOf(userPrefs.dialogueSpeed);
    const next = order[(idx + 1) % order.length];
    synthAudio.unlock();
    synthAudio.playSfx('menu_select');
    updatePreferences({ dialogueSpeed: next });
  }, [updatePreferences, userPrefs.dialogueSpeed]);

  const handleToggleGraphicsQuality = useCallback(() => {
    setGraphicsQuality((prev) => {
      const next: GraphicsQuality = prev === 'high' ? 'low' : 'high';
      saveGraphicsQualityPreference(next);
      engineRef.current?.setGraphicsQuality(next);
      showNotice(
        `Qualidade gráfica ajustada para ${GRAPHICS_QUALITY_PRESETS[next].label}.`,
        'info'
      );
      return next;
    });
  }, [showNotice]);

  const handleCheckUpdates = useCallback(async () => {
    if (availableUpdate) {
      setShowUpdateModal(true);
      return;
    }
    setCheckingUpdate(true);
    setUpdateFeedback(null);
    const result = await checkForAppUpdate();
    setCheckingUpdate(false);
    setUpdateFeedback(result.message);
    if (result.status === 'available' && result.latest) {
      setAvailableUpdate(result.latest);
      setShowUpdateModal(true);
    }
  }, [availableUpdate]);

  return (
    <div
      className={`relative h-dvh w-screen overflow-hidden bg-[#07070c] ${
        userPrefs.largeText ? 'a11y-large-text' : ''
      } ${effectiveReducedMotion ? 'a11y-reduced-motion' : ''}`}
    >
      {/* Isolated Full-Viewport HD Pixel Art Canvas */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="block h-full w-full pixel-canvas"
        />
      </div>

      {(screenState === 'title' || screenState === 'paused') && (
      <button
        type="button"
        aria-label="Tela cheia deitado (paisagem)"
        title="Tela cheia deitado"
        className="fixed right-3 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-md border border-[#3a2c40] bg-black/60 text-sm font-semibold text-[#f2ece4]"
        style={{ marginRight: 'env(safe-area-inset-right)', marginTop: 'env(safe-area-inset-top)' }}
        onClick={async () => {
          try {
            await document.documentElement.requestFullscreen?.();
            const orientation = screen.orientation as ScreenOrientation & {
              lock?: (o: string) => Promise<void>;
            };
            await orientation.lock?.('landscape').catch(() => undefined);
          } catch {
            showNotice('Gire o aparelho de lado para jogar em paisagem.', 'info');
          }
        }}
      >
        ⛶
      </button>
      )}

      {/* Title Screen */}
      {screenState === 'title' && (
        <TitleScreen
          selectedChar={selectedTitleChar}
          onSelectChar={setSelectedTitleChar}
          hasSavedGame={hasSavedGame}
          appVersion={appVersion}
          playerName={activePlayer?.name || null}
          playerRank={activePlayerRank}
          modalOpen={titleModal !== null || playerModalMode !== null || showRankingModal}
          onStartNew={() => {
            setTitleModal(null);
            handleStartNew(selectedTitleChar);
          }}
          onContinue={() => {
            setTitleModal(null);
            handleContinue();
          }}
          onOpenPlayerProfile={() => {
            setTitleModal(null);
            setShowRankingModal(false);
            setPlayerModalMode(
              activePlayer
                ? 'manage'
                : hasSavedGame
                ? 'mandatory_returning'
                : 'mandatory_new'
            );
          }}
          onOpenRanking={() => {
            setTitleModal(null);
            setShowRankingModal(true);
            void refreshGlobalRanking();
          }}
          onOpenOptions={() => setTitleModal('options')}
          onOpenCredits={() => setTitleModal('credits')}
          onOpenPrivacy={() => setTitleModal('privacy')}
        />
      )}

      {/* Title Screen Options, Credits & Privacy Modals */}
      {screenState === 'title' && titleModal === 'options' && (
        <OptionsModal
          appVersion={appVersion}
          graphicsQuality={graphicsQuality}
          preferences={userPrefs}
          effectiveReducedMotion={effectiveReducedMotion}
          onUpdatePreferences={(patch) => {
            synthAudio.unlock();
            updatePreferences(patch);
            if (patch.muted === undefined || !patch.muted) {
              synthAudio.playSfx('menu_select');
            }
          }}
          onToggleGraphicsQuality={handleToggleGraphicsQuality}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setTitleModal(null);
          }}
        />
      )}
      {screenState === 'title' && titleModal === 'credits' && (
        <CreditsModal
          appVersion={appVersion}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setTitleModal(null);
          }}
        />
      )}
      {screenState === 'title' && titleModal === 'privacy' && (
        <PrivacyModal
          appVersion={appVersion}
          hasSavedGame={hasSavedGame}
          onEraseLocalData={handleEraseLocalData}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setTitleModal(null);
          }}
        />
      )}

      {/* Active Playing HUD + Virtual Mobile Controls */}
      {screenState === 'playing' && hud && (
        <GameHud
          hud={hud}
          muted={userPrefs.muted}
          soundCue={userPrefs.visualCues ? soundCue : null}
          notice={notice}
          onToggleMute={() => updatePreferences({ muted: !userPrefs.muted })}
          onOpenInventory={() => {
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            engineRef.current?.setPaused(true);
            setOverlay({ type: 'inventory' });
          }}
          onOpenCharacters={() => {
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            engineRef.current?.setPaused(true);
            setOverlay({ type: 'characters' });
          }}
          onOpenWorldMap={() => {
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            engineRef.current?.setPaused(true);
            setOverlay({ type: 'worldmap' });
          }}
          onPause={() => {
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            engineRef.current?.setPaused(true);
            setScreenState('paused');
          }}
          onJoystickChange={(nx, ny) => engineRef.current?.setJoystick(nx, ny)}
          onAttack={() => engineRef.current?.triggerAttack()}
          onDodge={() => engineRef.current?.triggerDodge()}
          onSpecial={() => engineRef.current?.triggerSpecial()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onQuickHeal={handleQuickHeal}
          onStopSurvival={handleStopSurvival}
        />
      )}

      {/* Subtle Transient Notification Toast on Title Screen */}
      {notice && screenState === 'title' && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 max-w-[92vw]">
          <div
            data-testid="title-toast"
            className={`rounded-md border px-4 py-2 text-xs font-semibold shadow-lg shadow-black/80 text-center a11y-readable-sm ${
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

      {/* In-Game Overlays */}
      {overlay?.type === 'dialogue' && (
        <DialogueModal
          dialogueId={overlay.id}
          dialogueSpeed={userPrefs.dialogueSpeed}
          reducedMotion={effectiveReducedMotion}
          paused={screenState === 'paused'}
          onCycleDialogueSpeed={handleCycleDialogueSpeed}
          onPause={() => {
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            engineRef.current?.setPaused(true);
            setScreenState('paused');
          }}
          onComplete={handleDialogueComplete}
        />
      )}
      {overlay?.type === 'document' && (
        <DocumentModal documentId={overlay.id} onClose={handleCloseOverlay} />
      )}
      {overlay?.type === 'puzzle' && (
        <PuzzleModal
          puzzleId={overlay.id}
          collectedDocuments={(engineRef.current?.getSaveSnapshot() || saveData).collectedDocuments}
          onSolved={handlePuzzleSolved}
          onClose={handleCloseOverlay}
        />
      )}
      {overlay?.type === 'characters' && (
        <CharacterModal
          save={engineRef.current?.getSaveSnapshot() || saveData}
          onSelectCharacter={handleSelectCharacter}
          onUnlockSkill={handleUnlockSkill}
          onClose={handleCloseOverlay}
        />
      )}
      {overlay?.type === 'inventory' && (
        <InventoryModal
          key={overlay.tab || 'items'}
          save={engineRef.current?.getSaveSnapshot() || saveData}
          initialTab={overlay.tab || 'items'}
          onUseItem={handleUseItem}
          onEquipItem={handleEquipItem}
          onCraftRecipe={handleCraftRecipe}
          onUpgradeGear={handleUpgradeGear}
          onSolveInvestigation={handleSolveInvestigation}
          onClose={handleCloseOverlay}
        />
      )}
      {overlay?.type === 'worldmap' && (
        <WorldMapModal
          save={engineRef.current?.getSaveSnapshot() || saveData}
          objectiveTargetMap={hud?.objectiveTargetMap}
          onFastTravel={handleFastTravel}
          onClaimSideQuest={handleClaimSideQuest}
          onClaimContract={handleClaimContract}
          onStartSurvival={handleStartSurvival}
          onChangeDifficulty={handleChangeDifficulty}
          onStartNewGamePlus={handleStartNewGamePlus}
          onClose={handleCloseOverlay}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && pauseSubModal === null && !showRankingModal && (
        <PauseModal
          save={engineRef.current?.getSaveSnapshot() || saveData}
          appVersion={appVersion}
          playerName={activePlayer?.name || null}
          playerRank={activePlayerRank}
          graphicsQuality={graphicsQuality}
          preferences={userPrefs}
          effectiveReducedMotion={effectiveReducedMotion}
          checkingUpdate={checkingUpdate}
          updateFeedback={updateFeedback}
          hasAvailableUpdate={Boolean(availableUpdate)}
          onUpdatePreferences={(patch) => {
            synthAudio.unlock();
            updatePreferences(patch);
            if (patch.muted === undefined || !patch.muted) {
              synthAudio.playSfx('menu_select');
            }
          }}
          onToggleGraphicsQuality={handleToggleGraphicsQuality}
          onChangeDifficulty={handleChangeDifficulty}
          onCheckUpdates={handleCheckUpdates}
          onOpenRanking={() => {
            synthAudio.playSfx('menu_select');
            setShowRankingModal(true);
            void refreshGlobalRanking();
          }}
          onOpenCredits={() => {
            synthAudio.playSfx('menu_select');
            setPauseSubModal('credits');
          }}
          onOpenPrivacy={() => {
            synthAudio.playSfx('menu_select');
            setPauseSubModal('privacy');
          }}
          onResume={() => {
            synthAudio.setBackgroundSuspended(false);
            synthAudio.unlock();
            synthAudio.playSfx('menu_select');
            if (!overlayRef.current) {
              engineRef.current?.setPaused(false);
            }
            setScreenState('playing');
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onRestart={() =>
            handleStartNew(engineRef.current?.getSaveSnapshot().activeCharacter || saveData.activeCharacter)
          }
          onReturnTitle={handleReturnTitle}
        />
      )}

      {screenState === 'paused' && pauseSubModal === 'credits' && (
        <CreditsModal
          appVersion={appVersion}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setPauseSubModal(null);
          }}
        />
      )}

      {screenState === 'paused' && pauseSubModal === 'privacy' && (
        <PrivacyModal
          appVersion={appVersion}
          hasSavedGame={hasSavedGame}
          onEraseLocalData={handleEraseLocalData}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setPauseSubModal(null);
          }}
        />
      )}

      {/* Auto-Update Modal */}
      {showUpdateModal && availableUpdate && (
        <UpdateModal
          currentVersion={appVersion}
          update={availableUpdate}
          onBeforeInstall={() => {
            if (screenStateRef.current === 'playing' || screenStateRef.current === 'paused') {
              engineRef.current?.persistAutoSave();
            }
          }}
          onClose={() => setShowUpdateModal(false)}
        />
      )}

      {/* Victory / Defeat Modal */}
      {screenState === 'gameover' && runSummary && !showRankingModal && (
        <GameOverModal
          summary={runSummary}
          playerName={activePlayer?.name || null}
          playerRank={activePlayerRank}
          onOpenRanking={() => {
            synthAudio.playSfx('menu_select');
            setShowRankingModal(true);
            void refreshGlobalRanking();
          }}
          onRetry={handleRetryAfterGameOver}
          onStartNewGamePlus={handleStartNewGamePlus}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Hall of Fame / Global Ranking Modal */}
      {showRankingModal && (
        <RankingModal
          profiles={displayedRankingProfiles}
          activePlayerId={activePlayer?.id || null}
          isGlobalOnline={isGlobalOnline}
          isSignedInGoogle={Boolean(firebaseUser)}
          loading={rankingLoading}
          onRefresh={() => {
            void refreshGlobalRanking();
          }}
          onOpenManagePlayer={() => {
            setShowRankingModal(false);
            setPlayerModalMode(
              activePlayer
                ? 'manage'
                : hasSavedGame
                ? 'mandatory_returning'
                : 'mandatory_new'
            );
          }}
          onClose={() => {
            synthAudio.playSfx('menu_select');
            setShowRankingModal(false);
          }}
        />
      )}

      {/* Mandatory or Manage Player Identification Modal */}
      {playerModalMode !== null && (
        <PlayerIdentityModal
          required={playerModalMode !== 'manage'}
          isReturningUnnamedPlayer={playerModalMode === 'mandatory_returning'}
          existingSaveSummary={
            playerModalMode === 'mandatory_returning' ? saveData : null
          }
          authReady={authReady}
          isSignedInGoogle={Boolean(firebaseUser)}
          firebaseUid={firebaseUser?.uid || null}
          profiles={playerProfiles}
          activeProfile={activePlayer}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onClaimGlobalName={handleClaimGlobalName}
          onRenameGlobalName={handleRenameGlobalName}
          onRegisterLocalFallback={handleRegisterPlayer}
          onSelectExistingLocalPlayer={handleSelectExistingPlayer}
          onRenameLocalPlayer={handleRenameActivePlayer}
          onClose={
            playerModalMode === 'manage'
              ? () => {
                  synthAudio.playSfx('menu_select');
                  setPlayerModalMode(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
