import React, { useState } from 'react';
import {
  type AppUpdateInfo,
  cancelAppUpdateDownload,
  formatBytes,
  installAppUpdate,
  isNativeAndroidApk,
  type UpdateProgressEvent,
} from '../game/updater';

interface UpdateModalProps {
  currentVersion: string;
  update: AppUpdateInfo;
  onBeforeInstall?: () => void;
  onClose: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  currentVersion,
  update,
  onBeforeInstall,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [progress, setProgress] = useState<UpdateProgressEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'warning' | 'success'>('info');

  const nativeApk = isNativeAndroidApk();
  const hasChecksum = Boolean(update.expectedSha256);

  const handleInstall = async () => {
    if (downloading) return;
    onBeforeInstall?.();
    setDownloading(true);
    setCancelling(false);
    setProgress({ progress: 0, bytesDownloaded: 0, totalBytes: update.apkSizeBytes });
    setStatusMessage(
      nativeApk
        ? hasChecksum
          ? 'Baixando APK com verificação de integridade SHA-256...'
          : 'Baixando pacote de atualização via HTTPS...'
        : 'Preparando download seguro do novo APK...'
    );
    setStatusTone('info');

    const result = await installAppUpdate(
      update,
      (ev) => {
        setProgress(ev);
      },
      currentVersion
    );

    setDownloading(false);
    setCancelling(false);
    setStatusMessage(result.message);
    if (result.ok) {
      setStatusTone('success');
    } else if (result.cancelled) {
      setStatusTone('info');
    } else {
      setStatusTone('warning');
    }
  };

  const handleCancelDownload = async () => {
    if (!downloading || cancelling) return;
    setCancelling(true);
    setStatusMessage('Cancelando download e limpando arquivos temporários...');
    setStatusTone('info');
    await cancelAppUpdateDownload();
  };

  const pct = progress ? Math.max(0, Math.min(100, Math.round(progress.progress))) : 0;
  const bytesSummary =
    progress && progress.bytesDownloaded > 0
      ? progress.totalBytes > 0
        ? `${formatBytes(progress.bytesDownloaded)} / ${formatBytes(progress.totalBytes)}`
        : formatBytes(progress.bytesDownloaded)
      : update.apkSizeBytes > 0
      ? `0 KB / ${formatBytes(update.apkSizeBytes)}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-pad-screen"
      style={{ backgroundColor: 'rgba(5, 4, 9, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto game-scroll rounded-lg border border-[#7f1d1d] p-5 sm:p-6 shadow-2xl shadow-black"
        style={{ backgroundColor: '#100c14' }}
      >
        <div className="text-center mb-4">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#fca5a5] mb-1">
            Atualização Segura
          </div>
          <h2 id="update-modal-title" className="font-display text-xl font-bold text-[#f7efe6]">
            Nova Versão Disponível
          </h2>
          <p className="mt-1.5 font-mono-num text-xs text-[#c7b9c2]">
            Atual: v{currentVersion} →{' '}
            <span className="text-[#fde68a] font-semibold">Nova: v{update.version}</span>
            {update.apkSizeBytes > 0 ? ` · ${formatBytes(update.apkSizeBytes)}` : ''}
          </p>
          <div className="mt-2 text-[11px] text-[#a7f3d0]">
            {hasChecksum
              ? 'Verificação HTTPS + integridade SHA-256 ativa'
              : 'Origem HTTPS oficial verificada (GitHub Releases)'}
          </div>
        </div>

        <div className="mb-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#b7a9b4] mb-1.5">
            Notas da Versão
          </div>
          <div className="max-h-36 overflow-y-auto game-scroll rounded-md border border-[#2d2236] bg-[#16111e] p-3 text-xs leading-relaxed text-[#dfd3da] whitespace-pre-line">
            {update.releaseNotes}
          </div>
        </div>

        {downloading && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-[11px] text-[#d6c9d2] mb-1.5 font-mono-num">
              <span>{cancelling ? 'Cancelando...' : 'Baixando APK...'}</span>
              <span>
                {pct}%{bytesSummary ? ` · ${bytesSummary}` : ''}
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#1f1829]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Progresso do download da atualização"
            >
              <div
                className="h-full bg-[#dc2626] transition-all duration-150"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            role={statusTone === 'warning' ? 'alert' : 'status'}
            className={`mb-4 rounded-md border px-3 py-2 text-xs leading-relaxed ${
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
          {!downloading ? (
            <>
              <button
                type="button"
                onClick={handleInstall}
                className="min-h-[46px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold transition-colors"
              >
                {nativeApk ? 'Atualizar Agora' : 'Baixar Novo APK'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] w-full rounded-md border border-[#3a2c40] bg-[#17121f] hover:bg-[#221b2e] text-xs font-semibold text-[#d6c9d2]"
              >
                Mais Tarde
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelDownload}
              className="min-h-[46px] w-full rounded-md border border-[#7f1d1d] bg-[#241118] hover:bg-[#361722] disabled:opacity-60 text-xs font-semibold text-[#fecaca] transition-colors"
            >
              {cancelling ? 'Cancelando Download...' : 'Cancelar Download'}
            </button>
          )}
        </div>

        <p className="mt-3 text-center text-[11px] text-[#9b8d99]">
          Seu progresso salvo localmente é preservado durante a atualização.
        </p>
      </div>
    </div>
  );
};
