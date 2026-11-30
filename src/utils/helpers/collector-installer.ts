// AI-assisted tools generated or optimized code for a LogicMonitor collector installer command helper; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * Building the download URL and the shell command that installs a LogicMonitor collector. The portal
 * gives only a token (GET .../collectors/{id}/downloadToken); the URL and command are assembled here
 * from it, the way the portal UI does.
 */

import { InvalidArgumentError } from '../core/error-handler.js';

export type InstallerPlatform = 'win64' | 'linux64';

export const INSTALLER_PLATFORMS: InstallerPlatform[] = ['win64', 'linux64'];

export interface CollectorVersionInfo {
  majorVersion: number;
  minorVersion: number;
  stable?: boolean;
}

/** LogicMonitor writes a collector version as major * 1000 + minor in the installer URL (41.003 is 41003). */
export function versionNumber(version: CollectorVersionInfo): number {
  return version.majorVersion * 1000 + version.minorVersion;
}

/** The "41.003" form of a version number such as 41003. */
export function versionLabel(number: number): string {
  return `${Math.floor(number / 1000)}.${String(number % 1000).padStart(3, '0')}`;
}

/**
 * Read a requested version: 41003, "41003", "41.003" or "41.3" (the minor part is a number, so
 * "41.3" and "41.003" are the same version). Returns undefined for anything else.
 */
export function parseRequestedVersion(input: unknown): number | undefined {
  const text = String(input ?? '').trim();
  if (/^\d{5}$/.test(text)) return Number(text);
  const dotted = /^(\d+)\.(\d+)$/.exec(text);
  return dotted ? Number(dotted[1]) * 1000 + Number(dotted[2]) : undefined;
}

/**
 * The version number to install: the requested one when the portal offers it, else (no request) the
 * highest stable version. Throws, naming what is offered, when the request is not available.
 */
export function chooseCollectorVersion(requested: unknown, available: CollectorVersionInfo[]): number {
  const offered = available
    .filter(v => Number.isFinite(v?.majorVersion) && Number.isFinite(v?.minorVersion))
    .map(v => ({ number: versionNumber(v), stable: v.stable === true }));
  const list = offered.map(v => `${versionLabel(v.number)}${v.stable ? '' : ' (not stable)'}`).join(', ') || 'none';

  if (requested === undefined || requested === null || requested === '') {
    const stable = offered.filter(v => v.stable).map(v => v.number);
    if (stable.length === 0) {
      throw new InvalidArgumentError(`The portal lists no stable collector version to install by default (available: ${list}). Pass version.`);
    }
    return Math.max(...stable);
  }
  const wanted = parseRequestedVersion(requested);
  if (wanted === undefined) {
    throw new InvalidArgumentError(`version "${String(requested)}" is not a collector version; use 41.003 or 41003 (available: ${list}).`);
  }
  if (!offered.some(v => v.number === wanted)) {
    throw new InvalidArgumentError(`Collector version ${versionLabel(wanted)} is not available on this portal (available: ${list}).`);
  }
  return wanted;
}

/** The installer platform: the caller's choice, else the collector's own "arch" lowercased ("Linux64" is linux64). */
export function chooseInstallerPlatform(requested: unknown, arch: unknown): InstallerPlatform {
  const candidate = String(requested ?? arch ?? '').trim().toLowerCase();
  if ((INSTALLER_PLATFORMS as string[]).includes(candidate)) return candidate as InstallerPlatform;
  throw new InvalidArgumentError(
    `Cannot tell which installer to use${arch ? ` (the collector reports arch "${String(arch)}")` : ''}; pass platform: ${INSTALLER_PLATFORMS.join(' or ')}.`,
  );
}

export interface InstallerUrlParts {
  /** The portal's REST base, for example https://acme.logicmonitor.com/santaba/rest */
  restBaseUrl: string;
  collectorId: number;
  platform: InstallerPlatform;
  /** Version number as in the URL, for example 41003 */
  collectorVersion: number;
  token: string;
  collectorSize: string;
}

/** The URL the portal UI downloads the installer from. Windows adds monitorOthers=true, as the UI does; Linux does not. */
export function buildInstallerUrl(parts: InstallerUrlParts): string {
  const query = [
    `collectorVersion=${parts.collectorVersion}`,
    `token=${encodeURIComponent(parts.token)}`,
    `collectorSize=${encodeURIComponent(parts.collectorSize)}`,
    'v=3',
    ...(parts.platform === 'win64' ? ['monitorOthers=true'] : []),
  ].join('&');
  return `${parts.restBaseUrl}/setting/collector/collectors/${parts.collectorId}/installers/${parts.platform}?${query}`;
}

/**
 * The commands that download and start the installer. Windows is the PowerShell block the team sends
 * (no "cls;", ends in "/q" for a silent install). Linux is the portal UI's curl line followed by the
 * usual chmod and sudo steps; no installer flags are added.
 */
export function buildInstallerCommand(platform: InstallerPlatform, collectorId: number, url: string): string {
  if (platform === 'win64') {
    const file = `$env:USERPROFILE\\LM${collectorId}.exe`;
    return [
      'write-host "Downloading installer, please wait...";',
      '[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls11 -bor [System.Net.SecurityProtocolType]::Tls12;',
      `(New-Object System.Net.WebClient).DownloadFile("${url}", "${file}");`,
      'write-host "Download completed, starting installer";',
      `&"${file}" /q`,
    ].join('\n');
  }
  const file = `LogicmonitorSetup64_${collectorId}.bin`;
  return [`curl -o ${file} "${url}"`, `chmod +x ${file}`, `sudo ./${file}`].join('\n');
}
