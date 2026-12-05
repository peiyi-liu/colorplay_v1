import { describe, expect, it, vi } from 'vitest';

import {
  assignVerifiedStagingArtifact,
  verifyStagingProject,
} from '../../scripts/release/staging-artifact-routing';

const projectId = 'prj_stagingFixture';
const deploymentId = 'dpl_verifiedFixture';
const teamId = 'team_stagingFixture';
const sha = 'a'.repeat(40);
const candidateHost = 'colorplay-staging-candidate.vercel.app';
const stagingHost = 'staging.colorplayapp.com';
const env = {
  VERCEL_TOKEN: 'synthetic-vercel-credential',
  VERCEL_PROJECT_ID: projectId,
  VERCEL_ORG_ID: teamId,
  GITHUB_SHA: sha,
  STAGING_DEPLOYMENT_ID: deploymentId,
  DEPLOYMENT_URL: `https://${candidateHost}`,
};
const deployment = {
  id: deploymentId,
  projectId,
  readyState: 'READY',
  meta: { githubCommitSha: sha },
  url: candidateHost,
};
const marker = { environment: 'staging', revision: sha };

function fixture({
  project = { autoAssignCustomDomains: false },
  candidate = deployment,
  candidateMarker = marker,
  publicDeployments = [deployment],
  publicMarker = marker,
}: {
  project?: { autoAssignCustomDomains?: boolean };
  candidate?: typeof deployment;
  candidateMarker?: typeof marker;
  publicDeployments?: (typeof deployment)[];
  publicMarker?: typeof marker;
} = {}) {
  const events: string[] = [];
  let publicRead = 0;
  const responseFor = (input: RequestInfo | URL, options?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = new Headers(options?.headers);
    const endpoint = url.origin + url.pathname;
    events.push(endpoint);
    if (url.host === 'api.vercel.com') {
      expect(headers.get('authorization')).toBe(`Bearer ${env.VERCEL_TOKEN}`);
      expect(url.searchParams.get('teamId')).toBe(teamId);
    } else {
      expect(headers.has('authorization')).toBe(false);
    }
    if (url.pathname === `/v9/projects/${projectId}`) {
      return Response.json({
        id: projectId,
        accountId: teamId,
        name: 'colorplay-staging-web',
        protectionBypass: {
          'synthetic-bypass': { scope: 'automation-bypass' },
        },
        ...project,
      });
    }
    if (url.pathname === `/v13/deployments/${deploymentId}`) {
      return Response.json(candidate);
    }
    if (url.pathname === `/v13/deployments/${stagingHost}`) {
      const entry =
        publicDeployments[Math.min(publicRead, publicDeployments.length - 1)];
      publicRead += 1;
      return Response.json(entry);
    }
    if (url.host === candidateHost && url.pathname === '/admin-release.json') {
      expect(headers.get('x-vercel-protection-bypass')).toBe(
        'synthetic-bypass',
      );
      return Response.json(candidateMarker);
    }
    if (url.host === stagingHost && url.pathname === '/admin-release.json') {
      expect(headers.has('x-vercel-protection-bypass')).toBe(false);
      return Response.json(publicMarker);
    }
    throw new Error(`Unexpected test request: ${endpoint}`);
  };
  const fetchImpl: typeof fetch = (input, options) =>
    Promise.resolve(responseFor(input, options));
  const assignAlias = vi.fn(() => {
    events.push('assign');
  });
  return {
    env,
    fetchImpl,
    assignAlias,
    events,
    sleep: () => Promise.resolve(),
  };
}

describe('protected Staging artifact routing', () => {
  it.each([true, undefined])(
    'stops when automatic domain assignment is %s',
    async (autoAssign) => {
      const settings =
        autoAssign === undefined ? {} : { autoAssignCustomDomains: autoAssign };
      await expect(
        verifyStagingProject(fixture({ project: settings })),
      ).rejects.toThrow('STAGING_AUTO_ASSIGN_NOT_DISABLED');
      const testCase = fixture({ project: settings });
      await expect(assignVerifiedStagingArtifact(testCase)).rejects.toThrow(
        'STAGING_AUTO_ASSIGN_NOT_DISABLED',
      );
      expect(testCase.assignAlias).not.toHaveBeenCalled();
    },
  );

  it.each([
    [
      'wrong environment',
      { candidateMarker: { ...marker, environment: 'local' } },
    ],
    [
      'wrong marker SHA',
      { candidateMarker: { ...marker, revision: 'b'.repeat(40) } },
    ],
    [
      'wrong provider SHA',
      {
        candidate: { ...deployment, meta: { githubCommitSha: 'b'.repeat(40) } },
      },
    ],
    [
      'wrong deployment ID',
      { candidate: { ...deployment, id: 'dpl_otherFixture' } },
    ],
    [
      'wrong candidate URL',
      { candidate: { ...deployment, url: 'another-candidate.vercel.app' } },
    ],
  ])(
    'keeps the public alias untouched for a candidate with %s',
    async (_case, overrides) => {
      const testCase = fixture(overrides);
      await expect(assignVerifiedStagingArtifact(testCase)).rejects.toThrow(
        'STAGING_CANDIDATE_IDENTITY_INVALID',
      );
      expect(testCase.assignAlias).not.toHaveBeenCalled();
    },
  );

  it('assigns the verified candidate and reads back the public identity', async () => {
    const testCase = fixture();
    await expect(
      assignVerifiedStagingArtifact(testCase),
    ).resolves.toBeUndefined();
    expect(testCase.assignAlias).toHaveBeenCalledExactlyOnceWith(
      env.DEPLOYMENT_URL,
      env.VERCEL_TOKEN,
    );
    const afterAssignment = testCase.events.slice(
      testCase.events.indexOf('assign') + 1,
    );
    expect(afterAssignment).toContain(
      `https://api.vercel.com/v13/deployments/${stagingHost}`,
    );
    expect(afterAssignment).toContain(
      `https://${stagingHost}/admin-release.json`,
    );
  });

  it.each([
    [
      'same SHA on a different deployment',
      { publicDeployments: [{ ...deployment, id: 'dpl_otherFixture' }] },
    ],
    [
      'wrong public environment',
      { publicMarker: { ...marker, environment: 'local' } },
    ],
    [
      'wrong public SHA',
      { publicMarker: { ...marker, revision: 'b'.repeat(40) } },
    ],
  ])('does not accept public readback with %s', async (_case, overrides) => {
    const testCase = fixture(overrides);
    await expect(assignVerifiedStagingArtifact(testCase)).rejects.toThrow(
      'STAGING_PUBLIC_IDENTITY_INVALID',
    );
    expect(testCase.assignAlias).toHaveBeenCalledTimes(1);
  });

  it('waits for the public deployment ID to converge without reassigning', async () => {
    const testCase = fixture({
      publicDeployments: [
        { ...deployment, id: 'dpl_otherFixture' },
        deployment,
      ],
    });
    await expect(
      assignVerifiedStagingArtifact(testCase),
    ).resolves.toBeUndefined();
    expect(testCase.assignAlias).toHaveBeenCalledTimes(1);
  });
});
