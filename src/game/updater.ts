import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';

export interface AppUpdateInfo {
  version: string;
  tagName: string;
  releaseNotes: string;
  apkUrl: string;
  apkFileName: string;
  apkSizeBytes: number;
  releasePageUrl: string;
  publishedAt: string;
}

export interface UpdateProgressEvent {
  progress: number;
  bytesDownloaded: number;
  totalBytes: number;
}

export type UpdateCheckStatus =
  | 'available'
  | 'up-to-date'
  | 'unconfigured'
  | 'error';

export interface UpdateCheckResult {
  status: UpdateCheckStatus;
  currentVersion: string;
  latest?: AppUpdateInfo;
  message: string;
}

interface AppUpdaterNativePlugin {
  downloadAndInstall(options: {
    url: string;
    version: string;
  }): Promise<{ started: boolean; needsPermission?: boolean; message?: string }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: UpdateProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const AppUpdaterNative = registerPlugin<AppUpdaterNativePlugin>('AppUpdater');

const TRUSTED_UPDATE_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
]);

const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

export function sanitizeAppVersion(raw: string | undefined | null, fallback = '1.0.0'): string {
  if (!raw) return fallback;
  const normalized = normalizeVersion(String(raw));
  return SEMVER_PATTERN.test(normalized) ? normalized : fallback;
}

export function getAppVersion(): string {
  const envVersion =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_VERSION
      ? String(import.meta.env.VITE_APP_VERSION).trim()
      : '';
  return sanitizeAppVersion(envVersion, '1.0.0');
}

export function getConfiguredGitHubRepo(): string {
  const envRepo =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GITHUB_REPO
      ? String(import.meta.env.VITE_GITHUB_REPO).trim()
      : '';
  if (!envRepo || envRepo === 'owner/repo') return '';
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(envRepo) ? envRepo : '';
}

export function isNativeAndroidApk(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^[vV]/, '');
}

function parseVersionParts(raw: string): number[] {
  const clean = normalizeVersion(raw).split('-')[0].split('+')[0];
  return clean
    .split('.')
    .map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
}

/**
 * Compares two semantic version strings (e.g. "1.0.2" vs "1.0.10").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

export function isTrustedUpdateUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return TRUSTED_UPDATE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function parseGitHubReleasePayload(payload: unknown): AppUpdateInfo | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  const htmlUrl = typeof obj.html_url === 'string' ? obj.html_url.trim() : '';
  const assets = Array.isArray(obj.assets) ? obj.assets : [];

  if (!tagName) return null;

  let apkAsset: Record<string, unknown> | null = null;
  let fallbackDebugApk: Record<string, unknown> | null = null;
  for (const item of assets) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name : '';
    const lowerName = name.toLowerCase();
    const downloadUrl =
      typeof rec.browser_download_url === 'string' ? rec.browser_download_url : '';
    if (lowerName.endsWith('.apk') && isTrustedUpdateUrl(downloadUrl)) {
      if (lowerName.includes('-debug.apk')) {
        if (!fallbackDebugApk) fallbackDebugApk = rec;
      } else {
        apkAsset = rec;
        break;
      }
    }
  }
  apkAsset = apkAsset ?? fallbackDebugApk;

  if (!apkAsset) return null;

  const version = normalizeVersion(tagName);
  const releaseNotes =
    typeof obj.body === 'string' && obj.body.trim().length > 0
      ? obj.body.trim()
      : 'Melhorias de desempenho, correções e novos conteúdos em Hawkins.';

  return {
    version,
    tagName,
    releaseNotes,
    apkUrl: String(apkAsset.browser_download_url),
    apkFileName: String(apkAsset.name),
    apkSizeBytes: typeof apkAsset.size === 'number' ? apkAsset.size : 0,
    releasePageUrl: isTrustedUpdateUrl(htmlUrl) ? htmlUrl : String(apkAsset.browser_download_url),
    publishedAt: typeof obj.published_at === 'string' ? obj.published_at : '',
  };
}

export function evaluateUpdateStatus(
  currentVersion: string,
  release: AppUpdateInfo | null,
  repoConfigured: boolean
): UpdateCheckResult {
  const normalizedCurrent = normalizeVersion(currentVersion);
  if (!repoConfigured) {
    return {
      status: 'unconfigured',
      currentVersion: normalizedCurrent,
      message:
        'A atualização automática será ativada assim que o APK for compilado pelo GitHub Actions.',
    };
  }

  if (!release) {
    return {
      status: 'up-to-date',
      currentVersion: normalizedCurrent,
      message: `Nenhum pacote APK mais recente encontrado (v${normalizedCurrent}).`,
    };
  }

  if (compareSemver(release.version, normalizedCurrent) > 0) {
    return {
      status: 'available',
      currentVersion: normalizedCurrent,
      latest: release,
      message: `Nova versão v${release.version} disponível!`,
    };
  }

  return {
    status: 'up-to-date',
    currentVersion: normalizedCurrent,
    latest: release,
    message: `Você já está na versão mais recente (v${normalizedCurrent}).`,
  };
}

export async function checkForAppUpdate(options?: {
  repoOverride?: string;
  currentVersionOverride?: string;
  fetchImpl?: typeof fetch;
}): Promise<UpdateCheckResult> {
  const currentVersion = normalizeVersion(options?.currentVersionOverride || getAppVersion());
  const repo = (options?.repoOverride ?? getConfiguredGitHubRepo()).trim();

  if (!repo) {
    return evaluateUpdateStatus(currentVersion, null, false);
  }

  const fetchFn = options?.fetchImpl || fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetchFn(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (res.status === 404) {
      return evaluateUpdateStatus(currentVersion, null, true);
    }

    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        message: `Não foi possível consultar atualizações (HTTP ${res.status}).`,
      };
    }

    const json = await res.json();
    const release = parseGitHubReleasePayload(json);
    return evaluateUpdateStatus(currentVersion, release, true);
  } catch (err) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn('[updater] Falha ao consultar GitHub Releases:', err);
    }
    return {
      status: 'error',
      currentVersion,
      message: 'Sem conexão para verificar atualizações agora.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function installAppUpdate(
  update: AppUpdateInfo,
  onProgress?: (event: UpdateProgressEvent) => void
): Promise<{ ok: boolean; needsPermission?: boolean; message: string }> {
  if (!isTrustedUpdateUrl(update.apkUrl)) {
    return {
      ok: false,
      message: 'URL de atualização bloqueada por segurança.',
    };
  }

  if (isNativeAndroidApk()) {
    let handle: PluginListenerHandle | null = null;
    try {
      if (onProgress) {
        handle = await AppUpdaterNative.addListener('downloadProgress', onProgress);
      }
      const res = await AppUpdaterNative.downloadAndInstall({
        url: update.apkUrl,
        version: update.version,
      });
      if (res.needsPermission) {
        return {
          ok: false,
          needsPermission: true,
          message:
            res.message ||
            'Autorize a instalação de atualizações nas configurações do Android e toque em Atualizar novamente.',
        };
      }
      return {
        ok: Boolean(res.started),
        message: res.message || 'Instalador do Android aberto com a nova versão.',
      };
    } catch (err) {
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        console.warn('[updater] Falha no instalador nativo Android:', err);
      }
      return {
        ok: false,
        message: 'Falha ao baixar ou iniciar o instalador da atualização.',
      };
    } finally {
      if (handle) {
        await handle.remove();
      }
    }
  }

  // Web fallback: trigger direct secure download without window.open
  try {
    const link = document.createElement('a');
    link.href = update.apkUrl;
    link.download = update.apkFileName;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return {
      ok: true,
      message: `Download de ${update.apkFileName} iniciado.`,
    };
  } catch (err) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn('[updater] Falha ao iniciar download web do APK:', err);
    }
    return {
      ok: false,
      message: 'Não foi possível iniciar o download do APK.',
    };
  }
}
