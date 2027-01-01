import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

export function isTrustedPreviewUrl(previewUrl, project, projectSubdomain) {
  if (!previewUrl) return false;
  try {
    const url = new URL(previewUrl);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    const subdomain = (projectSubdomain || (project ? `${project}.pages.dev` : '')).toLowerCase();
    if (!subdomain) return false;
    return host === subdomain || host.endsWith('.' + subdomain);
  } catch {
    return false;
  }
}

export function recoveryPlan({ live, attempted, previous, rules, approved, now }) {
  if (!attempted || live !== attempted || live === previous?.id) return 'stop';
  const expires = Date.parse(rules?.freshUntil);
  const verified = Date.parse(rules?.verifiedAt);
  const safe = previous?.environment === 'production' && previous.id === approved &&
    previous.latest_stage?.status === 'success' && rules?.releaseId &&
    verified <= now && now < expires && expires - verified <= 14 * 86400000 &&
    rules.disabledScopes?.length === 0 &&
    Object.values(rules.localFreshUntil ?? {}).every(t => Date.parse(t) > now);
  return safe ? 'rollback' : 'pause';
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, redirect:'error', signal:AbortSignal.timeout(15000) });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}

async function main() {
  const env = process.env;
  const project = env.CF_PAGES_PROJECT_NAME;
  const base = 'https://api.cloudflare.com/client/v4/accounts/' +
    encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID) + '/pages/projects/' + encodeURIComponent(project);
  const api = async (path = '', method = 'GET') => {
    const data = await request(base + path, {method, headers:{Authorization:'Bearer ' + env.CLOUDFLARE_API_TOKEN}});
    if (!data.success) throw Error('Cloudflare request failed');
    return data.result;
  };
  const current = async () => (await api()).canonical_deployment;
  const record = 'previous-deployment.json';
  if (process.argv[2] === 'record') {
    const deployment = await current();
    fs.writeFileSync(record,JSON.stringify(deployment ? {
      id:deployment.id,environment:deployment.environment,url:deployment.url,
      latest_stage:deployment.latest_stage
    } : null));
    return;
  }
  const projectInfo = await api();
  const live = projectInfo.canonical_deployment;
  if (live?.deployment_trigger?.metadata?.commit_hash !== env.CURRENT_SHA) throw Error('Live commit changed. Recovery stopped.');
  const previous = JSON.parse(fs.readFileSync(record));
  let rules;
  if (previous?.id && previous.id === env.APPROVED_ROLLBACK_ID &&
      isTrustedPreviewUrl(previous.url, project, projectInfo.subdomain)) {
    const url = new URL(previous.url);
    rules = await request(url.origin + '/rule-manifest.json').catch(() => null);
  }
  const plan = recoveryPlan({live:(await current()).id,attempted:live.id,previous,rules,
    approved:env.APPROVED_ROLLBACK_ID,now:Date.now()});
  if (plan === 'stop') throw Error('Deployment changed or no new deployment exists.');
  if (plan === 'rollback') {
    await api('/deployments/' + encodeURIComponent(previous.id) + '/rollback','POST');
  } else {
    const file = 'dist/rule-manifest.json';
    const data = JSON.parse(fs.readFileSync(file));
    data.disabledScopes = [{jurisdiction:'*',reason:'Production verification failed'}];
    fs.writeFileSync(file,JSON.stringify(data));
    execFileSync('npx',['--yes','wrangler@4','pages','deploy','dist','--project-name='+project,
      '--branch=main','--commit-hash='+env.CURRENT_SHA,'--commit-dirty=true'],{stdio:'inherit'});
  }
  for (let n = 0; n < 6; n++) {
    await new Promise(resolve => setTimeout(resolve,10000));
    const actual = await request(env.SITE_ORIGIN + '/rule-manifest.json').catch(()=>null);
    if (plan === 'rollback' ? actual?.releaseId === rules.releaseId && (await current()).id === previous.id :
        actual?.disabledScopes?.some(s=>s.jurisdiction==='*')) {
      console.log('Recovery verified:',plan);
      return;
    }
  }
  throw Error('Recovery not confirmed on live origin');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
