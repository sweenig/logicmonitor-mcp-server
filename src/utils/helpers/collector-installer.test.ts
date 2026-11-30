// AI-assisted tools generated or optimized code for tests of the collector installer command helper; human developers reviewed, tested, and validated it for security and reproducibility.

import { describe, it, expect } from '@jest/globals';
import {
  versionNumber,
  versionLabel,
  parseRequestedVersion,
  chooseCollectorVersion,
  chooseInstallerPlatform,
  buildInstallerUrl,
  buildInstallerCommand,
} from './collector-installer.js';

// Not a real token: the tests never use one.
const TOKEN = 'FAKE0TOKEN0FOR0TESTS';
const BASE = 'https://acme.logicmonitor.com/santaba/rest';
// The shape portal 41.x offers: a stable GA, a newer beta and an older mandatory release.
const VERSIONS = [
  { majorVersion: 41, minorVersion: 300, stable: false },
  { majorVersion: 41, minorVersion: 3, stable: true },
  { majorVersion: 39, minorVersion: 5, stable: true },
];

describe('collector versions', () => {
  it('writes a version as major * 1000 + minor and back', () => {
    expect(versionNumber({ majorVersion: 41, minorVersion: 3 })).toBe(41003);
    expect(versionNumber({ majorVersion: 41, minorVersion: 300 })).toBe(41300);
    expect(versionNumber({ majorVersion: 39, minorVersion: 5 })).toBe(39005);
    expect(versionLabel(41003)).toBe('41.003');
    expect(versionLabel(41300)).toBe('41.300');
  });

  it('reads the forms a caller might send', () => {
    for (const form of [41003, '41003', '41.003', '41.3']) expect(parseRequestedVersion(form)).toBe(41003);
    expect(parseRequestedVersion('41.300')).toBe(41300);
    expect(parseRequestedVersion('latest')).toBeUndefined();
    expect(parseRequestedVersion('4100')).toBeUndefined();
  });

  it('defaults to the highest stable version, not the newer beta', () => {
    expect(chooseCollectorVersion(undefined, VERSIONS)).toBe(41003);
  });

  it('accepts an offered version, including a non-stable one when asked for by name', () => {
    expect(chooseCollectorVersion('39.5', VERSIONS)).toBe(39005);
    expect(chooseCollectorVersion('41.300', VERSIONS)).toBe(41300);
  });

  it('refuses a version the portal does not offer, naming the ones it does', () => {
    expect(() => chooseCollectorVersion('40.001', VERSIONS)).toThrow(/40\.001 is not available.*41\.300 \(not stable\), 41\.003, 39\.005/);
    expect(() => chooseCollectorVersion('latest', VERSIONS)).toThrow(/not a collector version/);
    expect(() => chooseCollectorVersion(undefined, [{ majorVersion: 41, minorVersion: 300, stable: false }])).toThrow(/no stable collector version/);
  });
});

describe('installer platform', () => {
  it('uses the collector arch lowercased, and lets the caller override it', () => {
    expect(chooseInstallerPlatform(undefined, 'Linux64')).toBe('linux64');
    expect(chooseInstallerPlatform(undefined, 'Win64')).toBe('win64');
    expect(chooseInstallerPlatform('win64', 'Linux64')).toBe('win64');
  });

  it('asks for a platform when the arch is not one it knows', () => {
    expect(() => chooseInstallerPlatform(undefined, 'Win32')).toThrow(/Win32.*pass platform: win64 or linux64/);
    expect(() => chooseInstallerPlatform(undefined, undefined)).toThrow(/pass platform/);
  });
});

describe('installer URL and command', () => {
  const parts = { restBaseUrl: BASE, collectorId: 125, collectorVersion: 41003, token: TOKEN, collectorSize: 'medium' };

  it('builds the Windows URL the portal UI uses, with monitorOthers=true', () => {
    expect(buildInstallerUrl({ ...parts, platform: 'win64' })).toBe(
      `${BASE}/setting/collector/collectors/125/installers/win64?collectorVersion=41003&token=${TOKEN}&collectorSize=medium&v=3&monitorOthers=true`,
    );
  });

  it('builds the Linux URL without monitorOthers, as the UI does', () => {
    expect(buildInstallerUrl({ ...parts, collectorId: 129, platform: 'linux64' })).toBe(
      `${BASE}/setting/collector/collectors/129/installers/linux64?collectorVersion=41003&token=${TOKEN}&collectorSize=medium&v=3`,
    );
  });

  it('writes the PowerShell block with no "cls;" and a silent /q install', () => {
    const url = buildInstallerUrl({ ...parts, platform: 'win64' });
    expect(buildInstallerCommand('win64', 125, url)).toBe([
      'write-host "Downloading installer, please wait...";',
      '[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls11 -bor [System.Net.SecurityProtocolType]::Tls12;',
      `(New-Object System.Net.WebClient).DownloadFile("${url}", "$env:USERPROFILE\\LM125.exe");`,
      'write-host "Download completed, starting installer";',
      '&"$env:USERPROFILE\\LM125.exe" /q',
    ].join('\n'));
    expect(buildInstallerCommand('win64', 125, url)).not.toMatch(/cls/);
  });

  it('writes the Linux curl line, then chmod and sudo', () => {
    const url = buildInstallerUrl({ ...parts, collectorId: 129, platform: 'linux64' });
    expect(buildInstallerCommand('linux64', 129, url)).toBe([
      `curl -o LogicmonitorSetup64_129.bin "${url}"`,
      'chmod +x LogicmonitorSetup64_129.bin',
      'sudo ./LogicmonitorSetup64_129.bin',
    ].join('\n'));
  });
});
