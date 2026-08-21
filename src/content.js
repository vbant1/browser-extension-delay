(() => {
  if (window.__bilibiliLiveDelayLoaded) return;
  window.__bilibiliLiveDelayLoaded = true;

  const MAX_DELAY_SECONDS = 179;
  const state = { enabled: false, delay: 0 };
  let audioContext = null;
  let source = null;
  let directGain = null;
  let delayedGain = null;
  let delayNode = null;
  let currentVideo = null;
  let currentRoomId = getRoomId();
  let scanTimer = null;

  function getRoomId() {
    const match = location.pathname.match(/^\/(\d+)/);
    return match?.[1] || null;
  }

  function findMedia() {
    const videos = [...document.querySelectorAll('video')];
    return videos.find(video => video.readyState >= 1) || videos[0] || null;
  }

  function disconnectGraph() {
    try {
      source?.disconnect();
      directGain?.disconnect();
      delayedGain?.disconnect();
      delayNode?.disconnect();
    } catch (_) {}
    source = directGain = delayedGain = delayNode = null;
  }

  function setPathGains() {
    if (!directGain || !delayedGain || !audioContext) return;
    const now = audioContext.currentTime;
    const delayed = state.enabled && state.delay > 0;
    directGain.gain.setTargetAtTime(delayed ? 0 : 1, now, 0.01);
    delayedGain.gain.setTargetAtTime(delayed ? 1 : 0, now, 0.01);
    if (delayed) delayNode.delayTime.setTargetAtTime(state.delay, now, 0.01);
  }

  function ensureGraph(video) {
    if (currentVideo === video && source) return;
    disconnectGraph();
    currentVideo = video;
    if (!audioContext) audioContext = new AudioContext();
    source = audioContext.createMediaElementSource(video);
    directGain = audioContext.createGain();
    delayedGain = audioContext.createGain();
    delayNode = audioContext.createDelay(MAX_DELAY_SECONDS);
    source.connect(directGain).connect(audioContext.destination);
    source.connect(delayNode).connect(delayedGain).connect(audioContext.destination);
  }

  async function apply() {
    const newRoomId = getRoomId();
    if (newRoomId !== currentRoomId) {
      currentRoomId = newRoomId;
      state.enabled = false;
      state.delay = 0;
    }
    const video = findMedia();
    if (!video) return { ok: false, error: 'VIDEO_NOT_FOUND' };
    try {
      ensureGraph(video);
      setPathGains();
      if (audioContext.state !== 'running') await audioContext.resume();
      if (audioContext.state !== 'running') return { ok: false, error: 'AUDIO_CONTEXT_SUSPENDED' };
      video.toggleAttribute('data-bld-active', state.enabled && state.delay > 0);
      return { ok: true, roomId: currentRoomId };
    } catch (error) {
      video.removeAttribute('data-bld-active');
      return { ok: false, error: error.name || 'AUDIO_SETUP_FAILED' };
    }
  }

  function scheduleApply() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => { scanTimer = null; void apply(); }, 200);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'BLED_STATE') return false;
    if (message.roomId !== currentRoomId) {
      sendResponse({ ok: false, error: 'ROOM_MISMATCH', roomId: currentRoomId });
      return false;
    }
    state.enabled = Boolean(message.state?.enabled);
    state.delay = Math.min(MAX_DELAY_SECONDS, Math.max(0, Number(message.state?.delay) || 0));
    void apply().then(sendResponse);
    return true;
  });

  chrome.storage.local.get({ cfg: null }, data => {
    const room = data.cfg?.rooms?.find(item => item.id === currentRoomId);
    if (room) {
      state.enabled = Boolean(room.enabled);
      state.delay = Math.min(MAX_DELAY_SECONDS, Math.max(0, Number(room.delay) || 0));
    }
    void apply();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.cfg?.newValue) return;
    const room = changes.cfg.newValue.rooms?.find(item => item.id === currentRoomId);
    state.enabled = Boolean(room?.enabled);
    state.delay = Math.min(MAX_DELAY_SECONDS, Math.max(0, Number(room?.delay) || 0));
    void apply();
  });

  const observer = new MutationObserver(scheduleApply);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setInterval(() => {
    if (getRoomId() !== currentRoomId || !currentVideo || !document.contains(currentVideo)) scheduleApply();
  }, 1000);
  void apply();
})();
