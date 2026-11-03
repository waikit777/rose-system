// Shared Supabase connection helper.
// Returns { accessToken, projectRef, serviceRoleKey } for the ROSE Outreach project.
// Pinned to the project named ROSE_Outreach_Demand — no other project is ever used.
// accessToken is refreshed each call (platform-managed). The project ref and the
// service_role key are resolved ONCE per worker and then shared by every caller:
// the two Supabase Management API round trips are relatively slow, and resolving
// them once (instead of racing to resolve them on every parallel call) is what
// keeps a cold worker from stalling past its request timeout.

const ROSE_PROJECT_NAME = 'ROSE_Outreach_Demand';
const MGMT_TIMEOUT_MS = 10000; // the platform guideline for external API calls
const MGMT_ATTEMPTS = 2; // one retry — the Management API occasionally stalls

let cachedCredentials = null; // { projectRef, serviceRoleKey } once resolved
let inFlight = null; // single-flight promise, so concurrent callers share one resolution

// GET a Supabase Management API endpoint with a timeout and a single retry.
// Transient failures (timeout, network error, 429, 5xx) are retried once; a 4xx
// is not, because it will not fix itself.
async function mgmtGetJson(url, accessToken, label) {
  let lastError = new Error(`${label}: request failed`);
  for (let attempt = 1; attempt <= MGMT_ATTEMPTS; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(MGMT_TIMEOUT_MS),
      });
      if (res.ok) return await res.json();
      lastError = new Error(`${label}: ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (error) {
      lastError = error; // timeout or network failure — worth one retry
    }
    if (attempt < MGMT_ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw lastError;
}

async function resolveCredentials(accessToken) {
  const projects = await mgmtGetJson(
    'https://api.supabase.com/v1/projects?limit=50',
    accessToken,
    'Failed to list Supabase projects',
  );
  const match = (projects || []).find(
    (p) => p.name && p.name.toLowerCase() === ROSE_PROJECT_NAME.toLowerCase()
  );
  if (!match) {
    const names = (projects || []).map((p) => p.name).join(', ') || 'none';
    throw new Error(`Supabase project "${ROSE_PROJECT_NAME}" not found. Available: ${names}`);
  }

  const keys = await mgmtGetJson(
    `https://api.supabase.com/v1/projects/${match.ref}/api-keys`,
    accessToken,
    'Failed to fetch Supabase api-keys',
  );
  const serviceRole = Array.isArray(keys) ? keys.find((k) => k.name === 'service_role') : null;
  if (!serviceRole) throw new Error('service_role key not found for Supabase project');

  return { projectRef: match.ref, serviceRoleKey: serviceRole.api_key };
}

export async function getSupabase(base44) {
  const { accessToken } = await base44.asServiceRole.connectors.getConnection('supabase');

  if (cachedCredentials) return { accessToken, ...cachedCredentials };

  if (!inFlight) {
    inFlight = resolveCredentials(accessToken).then(
      (credentials) => {
        cachedCredentials = credentials;
        return credentials;
      },
      (error) => {
        inFlight = null; // let a later call try again
        throw error;
      },
    );
  }

  const credentials = await inFlight;
  return { accessToken, ...credentials };
}