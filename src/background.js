// Update checker: compares manifest version against the latest GitHub release.
const REPO_OWNER = 'willowypanda';
const REPO_NAME = 'browser-extension-delay';
const RELEASES_PAGE = `https://github.com/${REPO_OWNER}/${REPO_NAME}/releases/latest`;
const API_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`;
const CHECK_ALARM = 'bld-update-check';
const BADGE_TEXT = 'NEW';

async function fetchLatestVersion() {
  const response = await fetch(API_URL, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const tag = String(data?.tag_name || '').replace(/^v/i, '');
  return /^\d+(\.\d+){0,3}$/.test(tag) ? tag : null;
}

function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

async function checkForUpdate() {
  try {
    const latest = await fetchLatestVersion();
    if (!latest || compareVersions(latest, chrome.runtime.getManifest().version) <= 0) {
      await chrome.storage.local.remove({ updateAvailable: null });
      chrome.action.setBadgeText({ text: '' });
      return { updateAvailable: false };
    }
    await chrome.storage.local.set({
      updateAvailable: true,
      latestVersion: latest,
      releaseUrl: RELEASES_PAGE,
    });
    chrome.action.setBadgeText({ text: BADGE_TEXT });
    chrome.action.setBadgeBackgroundColor({ color: '#d93025' });
    return { updateAvailable: true, latestVersion: latest };
  } catch (_) {
    return { updateAvailable: false, error: true };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(CHECK_ALARM, { periodInMinutes: 360 });
  void checkForUpdate();
});

chrome.runtime.onStartup.addListener(() => {
  void checkForUpdate();
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === CHECK_ALARM) void checkForUpdate();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'BLED_CHECK_UPDATE') {
    void checkForUpdate().then(sendResponse);
    return true;
  }
  if (message?.type === 'BLED_OPEN_RELEASE') {
    chrome.tabs.create({ url: RELEASES_PAGE });
    sendResponse({ ok: true });
  }
  return false;
});
