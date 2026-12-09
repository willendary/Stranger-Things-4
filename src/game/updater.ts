import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';

export interface AppUpdateInfo {
  version: string;
  tagName: string;
  releaseNotes: string;
  apkUrl: string;
  apkFileName: string;
  apkSizeBytes: number;
  checksumsUrl?: string;
  expectedSha256?: string;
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
  | 'no-apk'
  | 'unconfigured'
  | 'error';

export interface UpdateCheckResult {
  status: UpdateCheckStatus;
  currentVersion: string;
  latest?: AppUpdateInfo;
  message: string;
}

export interface ParsedReleaseInspection {
  release: AppUpdateInfo | null;
  tagName: string;
  version: string | null;
  hasReleaseWithoutApk: boolean;
  ignoredDraftOrPrerelease: boolean;
}

export interface InstallUpdateResult {
  ok: boolean;
  cancelled?: boolean;
  needsPermission?: boolean;
  message: string;
}

interface AppUpdaterNativePlugin {
  downloadAndInstall(options: {
    url: string;
    version: string;
    expectedSha256?: string;
    expectedSizeBytes?: number;
  }): Promise<{
    started: boolean;
    cancelled?: boolean;
    needsPermission?: boolean;
    message?: string;
  }>;
  cancelDownload(): Promise<{ cancelled: boolean; message?: string }>;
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
const SHA256_HEX_PATTERN = /^[a-f0-9]{64}$/;
const GITHUB_REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const MAX_RELEASE_NOTES_CHARS = 4000;
const MAX_CHECKSUMS_FILE_CHARS = 65_536;

export function isValidGitHubRepo(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === 'owner/repo') return false;
  if (trimmed.includes('..')) return false;
  return GITHUB_REPO_PATTERN.test(trimmed);
}

export function isValidSha256(raw: string | undefined | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return SHA256_HEX_PATTERN.test(raw.trim().toLowerCase());
}

export function sanitizeApkFileName(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 128) return null;
  if (
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    return null;
  }
  if (!trimmed.toLowerCase().endsWith('.apk')) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(trimmed)) return null;
  return trimmed;
}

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

export function isSelfUpdaterEnabled(flagOverride?: string | boolean | null): boolean {
  if (typeof flagOverride === 'boolean') return flagOverride;
  const raw =
    flagOverride !== undefined && flagOverride !== null
      ? String(flagOverride).trim().toLowerCase()
      : typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENABLE_SELF_UPDATER !== undefined
      ? String(import.meta.env.VITE_ENABLE_SELF_UPDATER).trim().toLowerCase()
      : 'true';
  return raw !== 'false' && raw !== '0' && raw !== 'off';
}

export function getConfiguredGitHubRepo(): string {
  if (!isSelfUpdaterEnabled()) return '';
  const envRepo =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GITHUB_REPO
      ? String(import.meta.env.VITE_GITHUB_REPO).trim()
      : '';
  return isValidGitHubRepo(envRepo) ? envRepo : '';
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

/**
 * Parses a standard sha256sum manifest (e.g. SHA256SUMS.txt) and extracts the
 * 64-char hex digest for the exact target APK filename.
 */
export function parseSha256ForAsset(
  sumsText: string | null | undefined,
  apkFileName: string
): string | null {
  if (!sumsText || typeof sumsText !== 'string') return null;
  const safeTarget = sanitizeApkFileName(apkFileName);
  if (!safeTarget) return null;

  const lines = sumsText.slice(0, MAX_CHECKSUMS_FILE_CHARS).split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Fa-f0-9]{64})\s+\*?(.+)$/);
    if (!match) continue;
    const hash = match[1].toLowerCase();
    const rawPath = match[2].trim();
    const baseName = rawPath.split(/[\\/]/).pop() || '';
    if (baseName === safeTarget) {
      return hash;
    }
  }
  return null;
}

export function inspectGitHubReleasePayload(payload: unknown): ParsedReleaseInspection {
  if (!payload || typeof payload !== 'object') {
    return {
      release: null,
      tagName: '',
      version: null,
      hasReleaseWithoutApk: false,
      ignoredDraftOrPrerelease: false,
    };
  }
  const obj = payload as Record<string, unknown>;
  if (obj.draft === true || obj.prerelease === true) {
    return {
      release: null,
      tagName: typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '',
      version: null,
      hasReleaseWithoutApk: false,
      ignoredDraftOrPrerelease: true,
    };
  }

  const tagName = typeof obj.tag_name === 'string' ? obj.tag_name.trim() : '';
  const htmlUrl = typeof obj.html_url === 'string' ? obj.html_url.trim() : '';
  const assets = Array.isArray(obj.assets) ? obj.assets : [];

  const normalizedVersion = normalizeVersion(tagName);
  if (!tagName || !SEMVER_PATTERN.test(normalizedVersion)) {
    return {
      release: null,
      tagName,
      version: null,
      hasReleaseWithoutApk: false,
      ignoredDraftOrPrerelease: false,
    };
  }

  let apkAsset: Record<string, unknown> | null = null;
  let apkAssetFileName = '';
  let fallbackDebugApk: Record<string, unknown> | null = null;
  let fallbackDebugFileName = '';
  let checksumsUrl: string | undefined;

  for (const item of assets) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawName = typeof rec.name === 'string' ? rec.name.trim() : '';
    const downloadUrl =
      typeof rec.browser_download_url === 'string' ? rec.browser_download_url.trim() : '';

    if (
      !checksumsUrl &&
      rawName.toUpperCase() === 'SHA256SUMS.TXT' &&
      isTrustedUpdateUrl(downloadUrl)
    ) {
      checksumsUrl = downloadUrl;
      continue;
    }

    const safeName = sanitizeApkFileName(rawName);
    if (safeName && isTrustedUpdateUrl(downloadUrl)) {
      if (safeName.toLowerCase().includes('-debug.apk')) {
        if (!fallbackDebugApk) {
          fallbackDebugApk = rec;
          fallbackDebugFileName = safeName;
        }
      } else if (!apkAsset) {
        apkAsset = rec;
        apkAssetFileName = safeName;
      }
    }
  }
  if (!apkAsset && fallbackDebugApk) {
    apkAsset = fallbackDebugApk;
    apkAssetFileName = fallbackDebugFileName;
  }

  if (!apkAsset || !apkAssetFileName) {
    return {
      release: null,
      tagName,
      version: normalizedVersion,
      hasReleaseWithoutApk: true,
      ignoredDraftOrPrerelease: false,
    };
  }

  const rawBody = typeof obj.body === 'string' ? obj.body.trim() : '';
  const releaseNotes =
    rawBody.length > 0
      ? rawBody.slice(0, MAX_RELEASE_NOTES_CHARS)
      : 'Melhorias de desempenho, correções e novos conteúdos em Hawkins.';

  const release: AppUpdateInfo = {
    version: normalizedVersion,
    tagName,
    releaseNotes,
    apkUrl: String(apkAsset.browser_download_url).trim(),
    apkFileName: apkAssetFileName,
    apkSizeBytes:
      typeof apkAsset.size === 'number' && Number.isFinite(apkAsset.size) && apkAsset.size >= 0
        ? apkAsset.size
        : 0,
    checksumsUrl,
    releasePageUrl: isTrustedUpdateUrl(htmlUrl)
      ? htmlUrl
      : String(apkAsset.browser_download_url).trim(),
    publishedAt: typeof obj.published_at === 'string' ? obj.published_at.slice(0, 64) : '',
  };

  return {
    release,
    tagName,
    version: normalizedVersion,
    hasReleaseWithoutApk: false,
    ignoredDraftOrPrerelease: false,
  };
}

export function parseGitHubReleasePayload(payload: unknown): AppUpdateInfo | null {
  return inspectGitHubReleasePayload(payload).release;
}

export function evaluateUpdateStatus(
  currentVersion: string,
  release: AppUpdateInfo | null,
  repoConfigured: boolean,
  inspection?: Pick<ParsedReleaseInspection, 'hasReleaseWithoutApk' | 'version'>
): UpdateCheckResult {
  const normalizedCurrent = sanitizeAppVersion(currentVersion, '1.0.0');
  if (!repoConfigured) {
    return {
      status: 'unconfigured',
      currentVersion: normalizedCurrent,
      message:
        'A atualização automática será ativada nas compilações diretas geradas pelo GitHub Actions.',
    };
  }

  if (!release) {
    if (
      inspection?.hasReleaseWithoutApk &&
      inspection.version &&
      compareSemver(inspection.version, normalizedCurrent) > 0
    ) {
      return {
        status: 'no-apk',
        currentVersion: normalizedCurrent,
        message: `A release v${inspection.version} foi encontrada, mas ainda não possui um pacote APK compatível anexado.`,
      };
    }
    return {
      status: 'up-to-date',
      currentVersion: normalizedCurrent,
      message: `Nenhum pacote APK mais recente encontrado (v${normalizedCurrent}).`,
    };
  }

  const cmp = compareSemver(release.version, normalizedCurrent);
  if (cmp > 0) {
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
    message:
      cmp < 0
        ? `Sua versão instalada (v${normalizedCurrent}) é mais recente que a última release pública (v${release.version}).`
        : `Você já está na versão mais recente (v${normalizedCurrent}).`,
  };
}

async function fetchExpectedSha256(
  checksumsUrl: string,
  apkFileName: string,
  fetchFn: typeof fetch
): Promise<string | undefined> {
  if (!isTrustedUpdateUrl(checksumsUrl)) return undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetchFn(checksumsUrl, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return undefined;
    const text = await res.text();
    const parsed = parseSha256ForAsset(text, apkFileName);
    return parsed ?? undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkForAppUpdate(options?: {
  repoOverride?: string;
  currentVersionOverride?: string;
  fetchImpl?: typeof fetch;
}): Promise<UpdateCheckResult> {
  const currentVersion = sanitizeAppVersion(
    options?.currentVersionOverride || getAppVersion(),
    '1.0.0'
  );
  const rawRepo = (options?.repoOverride ?? getConfiguredGitHubRepo()).trim();

  if (!isValidGitHubRepo(rawRepo)) {
    return evaluateUpdateStatus(currentVersion, null, false);
  }
  const repo = rawRepo;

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

    if (res.status === 403 || res.status === 429) {
      return {
        status: 'error',
        currentVersion,
        message: 'Limite temporário de consultas atingido. Tente verificar novamente em alguns minutos.',
      };
    }

    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        message: `Não foi possível consultar atualizações agora (HTTP ${res.status}).`,
      };
    }

    const json = await res.json();
    const inspected = inspectGitHubReleasePayload(json);
    const statusResult = evaluateUpdateStatus(currentVersion, inspected.release, true, inspected);

    if (
      statusResult.status === 'available' &&
      statusResult.latest &&
      statusResult.latest.checksumsUrl
    ) {
      const expectedSha256 = await fetchExpectedSha256(
        statusResult.latest.checksumsUrl,
        statusResult.latest.apkFileName,
        fetchFn
      );
      if (expectedSha256) {
        statusResult.latest = {
          ...statusResult.latest,
          expectedSha256,
        };
      }
    }

    return statusResult;
  } catch (err) {
    const isAbort =
      err instanceof Error && (err.name === 'AbortError' || /abort/i.test(err.message));
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.warn('[updater] Falha ao consultar GitHub Releases:', err);
    }
    return {
      status: 'error',
      currentVersion,
      message: isAbort
        ? 'Tempo limite esgotado ao consultar atualizações. Verifique sua conexão.'
        : 'Sem conexão para verificar atualizações agora.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function cancelAppUpdateDownload(): Promise<{ cancelled: boolean; message: string }> {
  if (!isNativeAndroidApk()) {
    return {
      cancelled: true,
      message: 'Download cancelado.',
    };
  }
  try {
    const res = await AppUpdaterNative.cancelDownload();
    return {
      cancelled: Boolean(res.cancelled),
      message: res.message || 'Download cancelado pelo usuário.',
    };
  } catch {
    return {
      cancelled: false,
      message: 'Não foi possível cancelar o download em andamento.',
    };
  }
}

export async function installAppUpdate(
  update: AppUpdateInfo,
  onProgress?: (event: UpdateProgressEvent) => void,
  currentVersionOverride?: string
): Promise<InstallUpdateResult> {
  const safeFileName = sanitizeApkFileName(update.apkFileName);
  if (!safeFileName || !isTrustedUpdateUrl(update.apkUrl)) {
    return {
      ok: false,
      message: 'Pacote ou URL de atualização bloqueado por segurança.',
    };
  }

  const currentVersion = sanitizeAppVersion(currentVersionOverride || getAppVersion(), '1.0.0');
  if (compareSemver(update.version, currentVersion) <= 0) {
    return {
      ok: false,
      message: `Atualização bloqueada: a versão v${update.version} não é mais recente que a instalada (v${currentVersion}).`,
    };
  }

  const validatedSha256 = isValidSha256(update.expectedSha256)
    ? update.expectedSha256!.trim().toLowerCase()
    : undefined;

  if (isNativeAndroidApk()) {
    let handle: PluginListenerHandle | null = null;
    try {
      if (onProgress) {
        handle = await AppUpdaterNative.addListener('downloadProgress', onProgress);
      }
      const res = await AppUpdaterNative.downloadAndInstall({
        url: update.apkUrl,
        version: update.version,
        expectedSha256: validatedSha256,
        expectedSizeBytes:
          Number.isFinite(update.apkSizeBytes) && update.apkSizeBytes > 0
            ? Math.round(update.apkSizeBytes)
            : undefined,
      });
      if (res.cancelled) {
        return {
          ok: false,
          cancelled: true,
          message:
            res.message ||
            'Download cancelado. Nenhum arquivo foi alterado e seu progresso salvo permanece intacto.',
        };
      }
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
      const rawMessage =
        err instanceof Error && err.message.trim().length > 0 ? err.message.trim() : '';
      return {
        ok: false,
        message:
          rawMessage ||
          'Falha ao baixar ou validar o pacote de atualização. Seu jogo e seu progresso salvo continuam intactos.',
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
    link.download = safeFileName;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return {
      ok: true,
      message: `Download de ${safeFileName} iniciado.`,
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
