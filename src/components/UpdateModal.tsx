import React, { useState } from 'react';
import {
  type AppUpdateInfo,
  formatBytes,
  installAppUpdate,
  isNativeAndroidApk,
  type UpdateProgressEvent,
} from '../game/updater';

interface UpdateModalProps {
  currentVersion: string;
  update: AppUpdateInfo;
  onClose: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  currentVersion,
  update,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<UpdateProgressEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'warning' | 'success'>('info');

  const nativeApk = isNativeAndroidApk();

  const handleInstall = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgress({ progress: 0, bytesDownloaded: 0, totalBytes: update.apkSizeBytes });
    setStatusMessage(
      nativeApk
        ? 'Baixando pacote de atualização...'
        : 'Preparando download do novo APK...'
    );
    setStatusTone('info');

    const result = await installAppUpdate(update, (ev) => {
      setProgress(ev);
    });

    setDownloading(false);
    setStatusMessage(result.message);
    setStatusTone(result.ok ? 'success' : 'warning');
  };

  const pct = progress ? Math.max(0, Math.min(100, Math.round(progress.progress))) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Atualização Disponível"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="text-center mb-4">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#fca5a5] mb-1">
            Atualização Automática
          </div>
          <h2 className="font-display text-xl font-bold text-[#f7efe6]">
            Nova Versão Disponível
          </h2>
          <p className="mt-1 font-mono-num text-xs text-[#c7b9c2]">
            v{currentVersion} → <span className="text-[#fde68a] font-semibold">v{update.version}</span>
            {update.apkSizeBytes > 0 ? ` · ${formatBytes(update.apkSizeBytes)}` : ''}
          </p>
        </div>

        <div className="mb-4 max-h-36 overflow-y-auto game-scroll rounded-md border border-[#2d2236] bg-[#16111e] p-3 text-xs leading-relaxed text-[#dfd3da] whitespace-pre-line">
          {update.releaseNotes}
        </div>

        {downloading && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-[11px] text-[#d6c9d2] mb-1.5 font-mono-num">
              <span>Baixando APK...</span>
              <span>{pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1f1829]">
              <div
                className="h-full bg-[#dc2626] transition-all duration-150"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            className={`mb-4 rounded-md border px-3 py-2 text-xs ${
              statusTone === 'success'
                ? 'border-[#10b981] bg-[#0d211a] text-[#d1fae5]'
                : statusTone === 'warning'
                ? 'border-[#f59e0b] bg-[#24190a] text-[#fef3c7]'
                : 'border-[#4a2635] bg-[#19111f] text-[#e5dbe2]'
            }`}
          >
            {statusMessage}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={downloading}
            onClick={handleInstall}
            className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {downloading
              ? 'Baixando Atualização...'
              : nativeApk
              ? 'Atualizar Agora'
              : 'Baixar Novo APK'}
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={onClose}
            className="min-h-[44px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] disabled:opacity-50 text-xs font-semibold text-[#d6c9d2]"
          >
            Mais Tarde
          </button>
        </div>
      </div>
    </div>
  );
};
