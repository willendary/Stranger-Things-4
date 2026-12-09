import React, { useCallback, useEffect, useState } from 'react';
import { synthAudio } from '../game/audio';
import { getPortraitDataUrl } from '../game/pixelArt';
import {
  type DialogueSpeed,
  getDialogueCharsPerSecond,
  getDialogueSpeedLabel,
} from '../game/preferences';
import { validatePuzzleAnswer } from '../game/rules';
import { DIALOGUES, LORE_DOCUMENTS } from '../game/story';
import type { PuzzleId } from '../game/types';

const PUZZLE_CLUE_DOC: Record<PuzzleId, { docId: string; missingTip: string }> = {
  school_lock: {
    docId: 'doc_counselor_notes',
    missingTip: 'Dica: leia as Fichas da Conselheira Kelley na sala ao lado.',
  },
  creel_clock: {
    docId: 'doc_creel_diary',
    missingTip: 'Dica: procure o Diário de Victor Creel na sala da Mansão Creel.',
  },
  lab_terminal: {
    docId: 'doc_nina_dossier',
    missingTip: 'Dica: encontre o Dossiê do Sujeito 001 no Laboratório de Hawkins.',
  },
};

interface DialogueModalProps {
  dialogueId: string;
  dialogueSpeed?: DialogueSpeed;
  reducedMotion?: boolean;
  paused?: boolean;
  onCycleDialogueSpeed?: () => void;
  onPause?: () => void;
  onComplete: (dialogueId: string) => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  dialogueId,
  dialogueSpeed = 'normal',
  reducedMotion = false,
  paused = false,
  onCycleDialogueSpeed,
  onPause,
  onComplete,
}) => {
  const seq = DIALOGUES[dialogueId];
  const [lineIdx, setLineIdx] = useState(0);
  const fullText = seq?.lines[lineIdx]?.text ?? '';
  const charsPerSec = getDialogueCharsPerSecond(dialogueSpeed, reducedMotion);
  const [visibleChars, setVisibleChars] = useState<number>(() =>
    Number.isFinite(charsPerSec) ? 0 : fullText.length
  );

  useEffect(() => {
    setLineIdx(0);
  }, [dialogueId]);

  useEffect(() => {
    if (!seq) return;
    if (!Number.isFinite(charsPerSec)) {
      setVisibleChars(fullText.length);
      return;
    }
    setVisibleChars(0);
  }, [dialogueId, lineIdx, fullText.length, charsPerSec, seq]);

  useEffect(() => {
    if (!seq || paused || !Number.isFinite(charsPerSec)) return;
    if (visibleChars >= fullText.length) return;
    const stepMs = Math.max(12, Math.round(1000 / charsPerSec));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + 1 >= fullText.length) {
          window.clearInterval(timer);
          return fullText.length;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [seq, paused, charsPerSec, visibleChars, fullText.length]);

  const isRevealing = visibleChars < fullText.length;
  const isLast = seq ? lineIdx >= seq.lines.length - 1 : true;

  const handleNext = useCallback(() => {
    if (!seq) return;
    if (isRevealing) {
      setVisibleChars(fullText.length);
      return;
    }
    synthAudio.playSfx('menu_select');
    if (isLast) {
      onComplete(dialogueId);
    } else {
      setLineIdx((prev) => prev + 1);
    }
  }, [seq, isRevealing, fullText.length, isLast, onComplete, dialogueId]);

  useEffect(() => {
    if (!seq || paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seq, paused, handleNext]);

  if (!seq) return null;
  const line = seq.lines[lineIdx];
  const shownText = isRevealing ? fullText.slice(0, visibleChars) : fullText;

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center safe-pad-screen sm:p-8"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.58)' }}
      role="dialog"
      aria-modal="true"
      aria-label={seq.title}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-4 sm:p-5 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="flex items-start gap-3 sm:gap-4">
          <img
            src={getPortraitDataUrl(line.portraitId)}
            alt={line.speaker}
            className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-md border border-[#5c1c2a] pixel-canvas object-cover"
          />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#fca5a5] break-words">
                {line.speaker}
              </h2>
              <span className="font-mono-num text-xs text-[#b8a7b0] shrink-0">
                {lineIdx + 1}/{seq.lines.length}
              </span>
            </div>
            <p
              onClick={isRevealing ? handleNext : undefined}
              className="text-sm sm:text-[15px] leading-relaxed text-[#f2ece4] min-h-[54px] break-words a11y-readable"
            >
              {shownText}
            </p>
            <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {onCycleDialogueSpeed && (
                  <button
                    type="button"
                    onClick={onCycleDialogueSpeed}
                    aria-label={`Velocidade do diálogo: ${getDialogueSpeedLabel(dialogueSpeed)}`}
                    className="min-h-[38px] px-2.5 py-1 rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-[11px] font-medium text-[#d6c9d2] transition-colors whitespace-nowrap"
                  >
                    Texto: {getDialogueSpeedLabel(dialogueSpeed)}
                  </button>
                )}
                {onPause && (
                  <button
                    type="button"
                    onClick={onPause}
                    aria-label="Pausar durante o diálogo"
                    className="min-h-[38px] px-2.5 py-1 rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-[11px] font-medium text-[#d6c9d2] transition-colors whitespace-nowrap"
                  >
                    Pausar
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {isRevealing
                  ? 'Mostrar Tudo [Enter]'
                  : isLast
                  ? 'Concluir Diálogo [Enter]'
                  : 'Continuar [Enter]'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DocumentModalProps {
  documentId: string;
  onClose: () => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({ documentId, onClose }) => {
  const doc = LORE_DOCUMENTS[documentId];

  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto game-scroll rounded-lg border border-[#6e4c36] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#161114' }}
      >
        <div className="text-xs text-[#d6b38c] mb-1 a11y-readable-sm">
          {doc.location} · {doc.date}
        </div>
        <h2 className="font-display text-xl font-bold text-[#f7efe6] mb-3">{doc.title}</h2>
        <p className="text-sm leading-relaxed text-[#dfd5cd] mb-4 a11y-readable">{doc.body}</p>
        {doc.hint && (
          <div className="rounded-md border border-[#7f1d1d] bg-[#210d14] px-3.5 py-2.5 text-xs text-[#fecdd3] mb-5 a11y-readable-sm">
            {doc.hint}
          </div>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Guardar no Diário [Enter]
          </button>
        </div>
      </div>
    </div>
  );
};

interface PuzzleModalProps {
  puzzleId: PuzzleId;
  collectedDocuments?: string[];
  onSolved: (puzzleId: PuzzleId) => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzleId,
  collectedDocuments = [],
  onSolved,
  onClose,
}) => {
  const [seq, setSeq] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSeq([]);
    setErrorMsg(null);
  }, [puzzleId]);

  const clueMeta = PUZZLE_CLUE_DOC[puzzleId];
  const hasClueDoc = clueMeta ? collectedDocuments.includes(clueMeta.docId) : false;
  const clueDoc = clueMeta ? LORE_DOCUMENTS[clueMeta.docId] : undefined;

  const pushInput = useCallback(
    (val: string, targetLen: number) => {
      setErrorMsg(null);
      if (puzzleId === 'creel_clock') {
        synthAudio.playSfx('clock_chime');
      } else {
        synthAudio.playSfx('pickup');
      }

      const next = [...seq, val];
      if (next.length >= targetLen) {
        if (validatePuzzleAnswer(puzzleId, next)) {
          setSeq(next);
          synthAudio.playSfx('puzzle_ok');
          onSolved(puzzleId);
          return;
        }
        synthAudio.playSfx('puzzle_fail');
        setErrorMsg('Sequência incorreta! Consulte os documentos encontrados na área.');
        setSeq([]);
        return;
      }
      setSeq(next);
    },
    [seq, puzzleId, onSolved]
  );

  useEffect(() => {
    if (puzzleId !== 'lab_terminal') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pushInput(e.key, 4);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setSeq((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [puzzleId, pushInput]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Enigma Interativo"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        {hasClueDoc && clueDoc?.hint ? (
          <div className="mb-4 rounded-md border border-[#92400e] bg-[#211509] px-3 py-2 text-xs text-[#fde68a] a11y-readable-sm">
            <div className="font-semibold text-[#fbbf24] mb-0.5">Pista do Diário · {clueDoc.title}</div>
            <div>{clueDoc.hint}</div>
          </div>
        ) : (
          clueMeta && (
            <div className="mb-4 rounded-md border border-[#2d2336] bg-[#16111e] px-3 py-2 text-[11px] text-[#b8abb4] a11y-readable-sm">
              {clueMeta.missingTip}
            </div>
          )
        )}
        {puzzleId === 'school_lock' && (
          <>
            <h2 className="font-display text-xl font-bold text-[#f5efe8] mb-1">
              Cadeado de Frequência — Escola
            </h2>
            <p className="text-xs text-[#c7b9c0] mb-4">
              Alinhe as 3 frequências de cor conforme as Fichas da Conselheira Kelley.
            </p>
            <div className="mb-4 flex items-center justify-center gap-3 py-3 rounded bg-[#181320] border border-[#32263b]">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-9 w-16 rounded border border-[#4c3b57] flex items-center justify-center text-xs font-semibold text-white"
                  style={{
                    backgroundColor:
                      seq[idx] === 'RED'
                        ? '#dc2626'
                        : seq[idx] === 'BLUE'
                        ? '#2563eb'
                        : seq[idx] === 'YELLOW'
                        ? '#ca8a04'
                        : '#0d0b12',
                  }}
                >
                  {seq[idx] || '---'}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => pushInput('RED', 3)}
                className="min-h-[48px] rounded-md bg-[#b91c1c] hover:bg-[#dc2626] text-white text-sm font-semibold"
              >
                Vermelho
              </button>
              <button
                type="button"
                onClick={() => pushInput('BLUE', 3)}
                className="min-h-[48px] rounded-md bg-[#1d4ed8] hover:bg-[#2563eb] text-white text-sm font-semibold"
              >
                Azul
              </button>
              <button
                type="button"
                onClick={() => pushInput('YELLOW', 3)}
                className="min-h-[48px] rounded-md bg-[#a16207] hover:bg-[#ca8a04] text-white text-sm font-semibold"
              >
                Amarelo
              </button>
            </div>
          </>
        )}

        {puzzleId === 'creel_clock' && (
          <>
            <h2 className="font-display text-xl font-bold text-[#f5efe8] mb-1">
              O Relógio de Pêndulo Creel
            </h2>
            <p className="text-xs text-[#c7b9c0] mb-4">
              Toque as 4 badaladas na ordem exata registrada no Diário de Victor Creel.
            </p>
            <div className="mb-4 text-center font-mono-num text-sm text-[#fde68a] py-2 rounded bg-[#1c1116] border border-[#4f212e]">
              Badaladas: {seq.length > 0 ? seq.join(' → ') : 'Aguardando...'}
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {['12', '3', '6', '9'].map((hr) => (
                <button
                  key={hr}
                  type="button"
                  onClick={() => pushInput(hr, 4)}
                  className="min-h-[52px] rounded-md border border-[#7f1d1d] bg-[#210f16] hover:bg-[#3a1624] font-display text-lg font-bold text-[#fef3c7]"
                >
                  {hr}:00
                </button>
              ))}
            </div>
          </>
        )}

        {puzzleId === 'lab_terminal' && (
          <>
            <h2 className="font-display text-xl font-bold text-[#a7f3d0] mb-1">
              Terminal de Segurança NINA
            </h2>
            <p className="text-xs text-[#9caeb3] mb-4">
              Digite o código de 4 dígitos encontrado no Dossiê do Sujeito 001.
            </p>
            <div className="mb-4 text-center font-mono-num text-2xl tracking-[0.4em] text-[#34d399] py-3 rounded bg-[#071612] border border-[#14532d]">
              {(seq.join('') + '____').slice(0, 4)}
            </div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => pushInput(digit, 4)}
                  className={`min-h-[46px] rounded-md border border-[#1f4739] bg-[#0c211b] hover:bg-[#14382e] font-mono-num text-base font-bold text-[#d1fae5] ${
                    digit === '0' ? 'col-span-3' : ''
                  }`}
                >
                  {digit}
                </button>
              ))}
            </div>
          </>
        )}

        {errorMsg && <p className="text-xs text-[#f87171] mb-3">{errorMsg}</p>}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSeq([]);
              setErrorMsg(null);
            }}
            className="min-h-[44px] px-4 py-2 rounded-md border border-[#3a2d3f] text-xs text-[#d6c9d2] hover:bg-[#1d1724]"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-md bg-[#261f2e] hover:bg-[#342a40] text-xs font-semibold text-white"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
