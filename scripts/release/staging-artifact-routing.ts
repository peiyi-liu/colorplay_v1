import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const stagingHost = 'staging.colorplayapp.com';
const stagingProject = 'colorplay-staging-web';
const publicReadAttempts = 6;
const requestTimeoutMs = 5_000;
const retryDelayMs = 4_000;

interface ProjectRead {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}

interface ArtifactRouting extends ProjectRead {
  assignAlias?: (candidateOrigin: string, token: string) => void;
  sleep?: (ms: number) => Promise<void>;
}

class StagingRoutingError extends Error {}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function readJson(
  fetchImpl: typeof fetch,
  url: URL,
  headers?: HeadersInit,
) {
  const response = await fetchImpl(url, {
    ...(headers ? { headers } : {}),
    method: 'GET',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  if (!response.ok)
    throw new StagingRoutingError('STAGING_ARTIFACT_READ_FAILED');
  return object(await response.json());
}

export async function verifyStagingProject({
  env = process.env,
  fetchImpl = fetch,
}: ProjectRead = {}) {
  const {
    VERCEL_PROJECT_ID: projectId,
    VERCEL_ORG_ID: teamId,
    VERCEL_TOKEN: token,
  } = env;
  if (
    !projectId ||
    !/^prj_[a-z0-9]+$/iu.test(projectId) ||
    !teamId ||
    !/^team_[a-z0-9]+$/iu.test(teamId) ||
    !token
  ) {
    throw new StagingRoutingError('STAGING_VERCEL_CONFIG_INVALID');
  }
  const vercel = (path: string) => {
    const url = new URL(path, 'https://api.vercel.com');
    url.searchParams.set('teamId', teamId);
    return readJson(fetchImpl, url, { Authorization: `Bearer ${token}` });
  };
  const project = await vercel(`/v9/projects/${projectId}`);
  if (
    project.id !== projectId ||
    project.accountId !== teamId ||
    project.name !== stagingProject
  ) {
    throw new StagingRoutingError('STAGING_VERCEL_PROJECT_MISMATCH');
  }
  if (project.autoAssignCustomDomains !== false) {
    throw new StagingRoutingError('STAGING_AUTO_ASSIGN_NOT_DISABLED');
  }
  return { project, projectId, token, vercel };
}

function applyAlias(candidateOrigin: string, token: string) {
  try {
    execFileSync(
      'vercel',
      ['alias', 'set', candidateOrigin, stagingHost, '--token', token],
      { stdio: 'pipe', timeout: 30_000 },
    );
  } catch {
    throw new StagingRoutingError('STAGING_ALIAS_ASSIGN_FAILED');
  }
}

export async function assignVerifiedStagingArtifact({
  env = process.env,
  fetchImpl = fetch,
  assignAlias = applyAlias,
  sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
}: ArtifactRouting = {}) {
  const {
    STAGING_DEPLOYMENT_ID: deploymentId,
    GITHUB_SHA: sha,
    DEPLOYMENT_URL: candidateOrigin,
  } = env;
  if (
    !deploymentId ||
    !/^dpl_[a-z0-9]+$/iu.test(deploymentId) ||
    !sha ||
    !/^[a-f0-9]{40}$/u.test(sha) ||
    !candidateOrigin ||
    !/^https:\/\/[a-z0-9][a-z0-9-]*\.vercel\.app$/u.test(candidateOrigin)
  ) {
    throw new StagingRoutingError('STAGING_ARTIFACT_CONFIG_INVALID');
  }

  const { project, projectId, token, vercel } = await verifyStagingProject({
    env,
    fetchImpl,
  });
  const candidateHost = new URL(candidateOrigin).hostname;
  const matchesDeployment = (deployment: Record<string, unknown>) =>
    deployment.id === deploymentId &&
    deployment.projectId === projectId &&
    deployment.readyState === 'READY' &&
    object(deployment.meta).githubCommitSha === sha &&
    deployment.url === candidateHost;
  const matchesMarker = (marker: Record<string, unknown>) =>
    marker.environment === 'staging' && marker.revision === sha;

  const candidate = await vercel(`/v13/deployments/${deploymentId}`);
  if (!matchesDeployment(candidate)) {
    throw new StagingRoutingError('STAGING_CANDIDATE_IDENTITY_INVALID');
  }
  const bypass = Object.entries(object(project.protectionBypass)).find(
    ([, value]) => object(value).scope === 'automation-bypass',
  )?.[0];
  const markerUrl = (origin: string) => {
    const url = new URL('/admin-release.json', origin);
    url.searchParams.set('staging-verification', deploymentId);
    return url;
  };
  const candidateMarker = await readJson(
    fetchImpl,
    markerUrl(candidateOrigin),
    bypass ? { 'x-vercel-protection-bypass': bypass } : undefined,
  );
  if (!matchesMarker(candidateMarker)) {
    throw new StagingRoutingError('STAGING_CANDIDATE_IDENTITY_INVALID');
  }

  assignAlias(candidateOrigin, token);
  for (let attempt = 1; attempt <= publicReadAttempts; attempt += 1) {
    try {
      const [publicDeployment, publicMarker] = await Promise.all([
        vercel(`/v13/deployments/${stagingHost}`),
        readJson(fetchImpl, markerUrl(`https://${stagingHost}`)),
      ]);
      if (matchesDeployment(publicDeployment) && matchesMarker(publicMarker))
        return;
    } catch {
      // The provider and the public marker can converge at different times.
    }
    if (attempt < publicReadAttempts) await sleep(retryDelayMs);
  }
  throw new StagingRoutingError('STAGING_PUBLIC_IDENTITY_INVALID');
}

async function main() {
  try {
    const command = process.argv[2];
    if (command === 'project') {
      await verifyStagingProject();
      console.log('STAGING_VERCEL_PROJECT_VERIFIED');
    } else if (command === 'assign') {
      await assignVerifiedStagingArtifact();
      console.log('STAGING_PUBLIC_ARTIFACT_VERIFIED');
    } else {
      throw new StagingRoutingError('STAGING_ARTIFACT_COMMAND_INVALID');
    }
  } catch (error) {
    console.error(
      error instanceof StagingRoutingError
        ? error.message
        : 'STAGING_ARTIFACT_VERIFICATION_FAILED',
    );
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  await main();
}
