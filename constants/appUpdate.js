export const VERSION_URL = 'https://guiribeiro118-biblia-quiz.expo.app/version.json';

export const STORE_URLS = {
  ios: 'https://apps.apple.com/br/app/id6817559189',
  android: 'https://play.google.com/store/apps/details?id=com.guiribeiro.bibliaquiz',
};

export function isNewerVersion(latest, current) {
  const a = String(latest).split('.').map(Number);
  const b = String(current).split('.').map(Number);
  if ([...a, ...b].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

// Returns the version to offer, or null. Each version is offered only once.
export function getPendingUpdate(manifest, platform, currentVersion, dismissedVersion) {
  const latest = manifest?.[platform]?.latest;
  if (!latest || latest === dismissedVersion) return null;
  return isNewerVersion(latest, currentVersion) ? latest : null;
}
