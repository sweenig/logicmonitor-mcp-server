// AI-assisted tools generated or optimized code for checking that the release version is kept in one place; human developers reviewed, tested, and validated it for security and reproducibility.
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf-8');

describe('release version', () => {
  const version = read('VERSION').trim();

  it('is MAJOR.MINOR in the VERSION file', () => {
    expect(version).toMatch(/^\d+\.\d+$/);
  });

  it('is carried by package.json and package-lock.json as MAJOR.MINOR.0 (npm needs three parts)', () => {
    expect(JSON.parse(read('package.json')).version).toBe(`${version}.0`);
    const lock = JSON.parse(read('package-lock.json'));
    expect(lock.version).toBe(`${version}.0`);
    expect(lock.packages[''].version).toBe(`${version}.0`);
  });

  it('is copied into the image and set as its version label', () => {
    const dockerfile = read('Dockerfile');
    expect(dockerfile).toMatch(/COPY VERSION/);
    expect(dockerfile).toMatch(/LABEL org\.opencontainers\.image\.version="\$\{VERSION\}"/);
  });

  it('has a CHANGELOG with one Unreleased section', () => {
    expect(read('CHANGELOG.md').match(/^## \[Unreleased\]$/gm)).toHaveLength(1);
  });
});
