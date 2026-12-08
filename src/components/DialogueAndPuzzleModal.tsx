import React, { useState } from 'react';
import { synthAudio } from '../game/audio';
import { getPortraitDataUrl } from '../game/pixelArt';
import { validatePuzzleAnswer } from '../game/rules';
import { DIALOGUES, LORE_DOCUMENTS } from '../game/story';
import type { PuzzleId } from '../game/types';

interface DialogueModalProps {
  dialogueId: string;
  onComplete: (dialogueId: string) => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({ dialogueId, onComplete }) => {
  const seq = DIALOGUES[dialogueId];
  const [lineIdx, setLineIdx] = useState(0);

  if (!seq) return null;
  const line = seq.lines[lineIdx];
  const isLast = lineIdx >= seq.lines.length - 1;

  const handleNext = () => {
    synthAudio.playSfx('pickup');
    if (isLast) {
      onComplete(dialogueId);
    } else {
      setLineIdx((prev) => prev + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center p-4 sm:p-8"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.58)' }}
      role="dialog"
      aria-modal="true"
      aria-label={seq.title}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-[#7f1d1d] p-4 sm:p-5 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="flex items-start gap-4">
          <img
            src={getPortraitDataUrl(line.portraitId)}
            alt={line.speaker}
            className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-md border border-[#5c1c2a] pixel-canvas object-cover"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#fca5a5]">
                {line.speaker}
              </h2>
              <span className="font-mono-num text-xs text-[#9c8c94]">
                {lineIdx + 1}/{seq.lines.length}
              </span>
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#f2ece4] min-h-[56px]">
              {line.text}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {isLast ? 'Concluir Diálogo' : 'Continuar'}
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
  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-[#6e4c36] p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#161114' }}
      >
        <div className="text-xs text-[#d6b38c] mb-1">
          {doc.location} · {doc.date}
        </div>
        <h2 className="font-display text-xl font-bold text-[#f7efe6] mb-3">{doc.title}</h2>
        <p className="text-sm leading-relaxed text-[#dfd5cd] mb-4">{doc.body}</p>
        {doc.hint && (
          <div className="rounded-md border border-[#7f1d1d] bg-[#210d14] px-3.5 py-2.5 text-xs text-[#fecdd3] mb-5">
            {doc.hint}
          </div>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold"
          >
            Guardar no Diário
          </button>
        </div>
      </div>
    </div>
  );
};

interface PuzzleModalProps {
  puzzleId: PuzzleId;
  onSolved: (puzzleId: PuzzleId) => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ puzzleId, onSolved, onClose }) => {
  const [seq, setSeq] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pushInput = (val: string, targetLen: number) => {
    setErrorMsg(null);
    if (puzzleId === 'creel_clock') {
      synthAudio.playSfx('clock_chime');
    } else {
      synthAudio.playSfx('pickup');
    }

    const next = [...seq, val];
    setSeq(next);

    if (next.length >= targetLen) {
      if (validatePuzzleAnswer(puzzleId, next)) {
        synthAudio.playSfx('puzzle_ok');
        onSolved(puzzleId);
      } else {
        synthAudio.playSfx('puzzle_fail');
        setErrorMsg('Sequência incorreta! Consulte os documentos encontrados na área.');
        setSeq([]);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Enigma Interativo"
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#7f1d1d] p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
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
