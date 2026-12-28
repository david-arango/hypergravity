import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8').replace(/\r\n/g, '\n');
}

describe('CI/CD Pipeline Configuration', () => {
  it('defines valid semantic integer fields in version.properties', () => {
    const raw = readProjectFile('version.properties');
    expect(raw).toMatch(/^major=\d+$/m);
    expect(raw).toMatch(/^minor=\d+$/m);
    expect(raw).toMatch(/^build=\d+$/m);
  });

  it('configures CI workflow with required Unit Tests job targeting dev', () => {
    const ci = readProjectFile('.github/workflows/ci.yml');
    expect(ci).toContain('name: CI');
    expect(ci).toContain('branches:\n      - dev');
    expect(ci).toContain('name: Unit Tests');
    expect(ci).toContain('cancel-in-progress: true');
    expect(ci).toContain('contents: read');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm run lint:rules');
    expect(ci).toContain('npm test');
    expect(ci).toContain('node --check server.js && npm run build');
  });

  it('configures Release Pipeline matching base structure on main', () => {
    const release = readProjectFile('.github/workflows/release.yml');
    expect(release).toContain('name: Release Pipeline');
    expect(release).toContain('branches:\n      - main');
    expect(release).toContain('name: Build & Publish Release');
    expect(release).toContain('cancel-in-progress: false');
    expect(release).toContain('RELEASE_DEPLOY_KEY');
    expect(release).toContain('Auto-increment Build Version');
    expect(release).toContain('version.properties');
    expect(release).toContain('Prepare Release Assets');
    expect(release).toContain('release-assets/HyperGravity-${TAG_NAME}.tar.gz');
    expect(release).toContain('release-assets/hypergravity.tar.gz');
    expect(release).toContain('SHA256SUMS.txt');
    expect(release).toContain('Commit and Push Version Bump & Tag');
    expect(release).toContain('ci: sync release ${TAG_NAME} back to dev [skip ci]');
    expect(release).toContain('softprops/action-gh-release@v2');
    expect(release).toContain('Check Google Cloud Deploy Credentials');
    expect(release).toContain('Deploy Firestore Rules & Cloud Run Service');
    expect(release).toContain('GCP_WORKLOAD_IDENTITY_PROVIDER');
    expect(release).toContain('GCP_SA_KEY');
  });
});
