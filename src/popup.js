const DEFAULT = { selected: null, rooms: [] };
let cfg = DEFAULT;
let setStartedAt = null;

const $ = id => document.getElementById(id);
const room = () => configForRoom(cfg, cfg.selected);

function persistConfig() {
  chrome.storage.local.set({ cfg });
}

function tabRoomId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'live.bilibili.com') return null;
    return parsed.pathname.match(/^\/(\d+)/)?.[1] || null;
  } catch (_) {
    return null;
  }
}

function currentTab(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => callback(tabs[0] || null));
}

function roomNameFromTab(tab, id) {
  const title = String(tab?.title || '')
    .replace(/\s*[-|｜]\s*(哔哩哔哩|bilibili).*$/i, '')
    .trim();
  return title || id;
}

function broadcastConfigs() {
  chrome.tabs.query({ url: 'https://live.bilibili.com/*' }, tabs => {
    for (const tab of tabs) {
      const id = tabRoomId(tab.url);
      const tabRoom = configForRoom(cfg, id);
      if (!tabRoom) continue;
      chrome.tabs.sendMessage(
        tab.id,
        { type: 'BLED_STATE', roomId: id, state: tabRoom },
        () => void chrome.runtime.lastError,
      );
    }
  });
}

function commit() {
  persistConfig();
  broadcastConfigs();
}

function navigateToRoom(id) {
  currentTab(tab => {
    if (tab?.id != null) chrome.tabs.update(tab.id, { url: `https://live.bilibili.com/${id}` });
  });
}

function render() {
  $('rooms').replaceChildren(...cfg.rooms.map(item => {
    const row = document.createElement('div');
    row.className = 'room';

    const select = document.createElement('button');
    select.textContent = item.id === cfg.selected ? '✓' : '设置';
    select.title = '设置此直播间的延时';
    select.onclick = () => {
      cfg.selected = item.id;
      persistConfig();
      render();
      broadcastConfigs();
    };

    const label = document.createElement('span');
    label.style.flex = '1';
    label.textContent = `${item.name} (`;
    const link = document.createElement('a');
    link.className = 'room-link';
    link.href = `https://live.bilibili.com/${item.id}`;
    link.textContent = item.id;
    link.title = `打开直播间 ${item.id}`;
    link.onclick = event => {
      event.preventDefault();
      cfg.selected = item.id;
      persistConfig();
      render();
      broadcastConfigs();
      navigateToRoom(item.id);
    };
    label.append(link, document.createTextNode(')'));

    const status = document.createElement('span');
    const delayed = item.enabled && item.delay > 0;
    status.className = delayed ? 'delay-on' : 'delay-off';
    status.textContent = delayed
      ? `（延时${Number(item.delay).toFixed(3)} s）`
      : '（未延时）';

    const del = document.createElement('button');
    del.textContent = '×';
    del.title = '删除直播间';
    del.onclick = () => {
      const wasSelected = item.id === cfg.selected;
      cfg.rooms = cfg.rooms.filter(candidate => candidate.id !== item.id);
      if (wasSelected) cfg.selected = cfg.rooms[0]?.id || null;
      if (!cfg.rooms.length) setStartedAt = null;
      render();
      commit();
    };

    row.append(select, label, status, del);
    return row;
  }));

  const current = room();
  const hasCurrent = Boolean(current);
  $('enabled').disabled = !hasCurrent;
  $('manualDelay').disabled = !hasCurrent;
  $('applyManual').disabled = !hasCurrent;
  $('reset').disabled = !hasCurrent;
  document.querySelectorAll('[data-d]').forEach(button => { button.disabled = !hasCurrent; });
  $('set').disabled = !hasCurrent;

  if (hasCurrent) {
    $('enabled').checked = Boolean(current.enabled);
    $('value').textContent = `${Number(current.delay).toFixed(3)}s`;
    $('manualDelay').value = Number(current.delay).toFixed(3);
  } else {
    $('enabled').checked = false;
    $('value').textContent = '—';
    $('manualDelay').value = '';
  }
  $('set').textContent = '测量延时';
}

$('enabled').onchange = event => {
  const current = room();
  if (!current) return;
  current.enabled = event.target.checked;
  render();
  commit();
};

document.querySelectorAll('[data-d]').forEach(button => {
  button.onclick = () => {
    const current = room();
    if (!current) return;
    current.delay = adjustDelay(current.delay, button.dataset.d);
    render();
    commit();
  };
});

$('applyManual').onclick = () => {
  const current = room();
  if (!current) return;
  const raw = Number($('manualDelay').value);
  if (!Number.isFinite(raw) || raw < 0 || raw > MAX_DELAY_SECONDS) {
    $('status').textContent = `请输入 0 到 ${MAX_DELAY_SECONDS} 秒之间的数字。`;
    return;
  }
  current.delay = clampDelay(raw);
  render();
  commit();
};

$('manualDelay').onkeydown = event => {
  if (event.key === 'Enter') $('applyManual').click();
};

$('reset').onclick = () => {
  const current = room();
  if (!current) return;
  current.delay = 0;
  setStartedAt = null;
  stopSetTicker();
  $('status').textContent = '延时已重置为 0 秒。';
  render();
  commit();
};

let setTicker = null;

function stopSetTicker() {
  if (setTicker) {
    clearInterval(setTicker);
    setTicker = null;
  }
}

$('set').onclick = () => {
  const current = room();
  if (!current) return;
  if (setStartedAt == null) {
    setStartedAt = Date.now();
    $('status').textContent = '计时开始，再按一次测量延时键使用经过的时间。已过去 0.0 秒。';
    setTicker = setInterval(() => {
      if (setStartedAt == null) return stopSetTicker();
      const elapsed = ((Date.now() - setStartedAt) / 1000).toFixed(1);
      $('status').textContent = `计时中，再按一次测量延时键结束。已过去 ${elapsed} 秒。`;
    }, 100);
  } else {
    current.delay = clampDelay((Date.now() - setStartedAt) / 1000);
    setStartedAt = null;
    stopSetTicker();
    $('status').textContent = '已将计时时间设为延时。';
    commit();
  }
  render();
};

$('addCurrent').onclick = () => currentTab(tab => {
  const id = tabRoomId(tab?.url || '');
  if (!id) {
    $('status').textContent = '当前标签页不是 Bilibili 直播间。';
    return;
  }
  const existing = configForRoom(cfg, id);
  if (!existing) {
    cfg.rooms.push({ id, name: roomNameFromTab(tab, id), delay: 0, enabled: false });
  } else if (!existing.name || existing.name === existing.id) {
    existing.name = roomNameFromTab(tab, id);
  }
  cfg.selected = id;
  $('status').textContent = `已添加直播间：${roomNameFromTab(tab, id)}`;
  render();
  commit();
});

function renderUpdateBanner() {
  chrome.storage.local.get({ updateAvailable: false, latestVersion: null, releaseUrl: '#' }, data => {
    const banner = $('updateBanner');
    if (!data.updateAvailable || !data.latestVersion) {
      banner.hidden = true;
      return;
    }
    $('updateLink').textContent = `发现新版本 v${data.latestVersion}，点击前往下载`;
    $('updateLink').onclick = event => {
      event.preventDefault();
      chrome.runtime.sendMessage({ type: 'BLED_OPEN_RELEASE' });
    };
    $('updateCheck').onclick = () => {
      $('updateCheck').textContent = '检查中…';
      chrome.runtime.sendMessage({ type: 'BLED_CHECK_UPDATE' }, result => {
        $('updateCheck').textContent = result?.latestVersion
          ? `最新版本：v${result.latestVersion}`
          : '已是最新版本';
      });
    };
    banner.hidden = false;
  });
}

chrome.storage.local.get({ cfg: DEFAULT }, data => {
  cfg = normalizeConfig(data.cfg);
  currentTab(tab => {
    const id = tabRoomId(tab?.url || '');
    if (id && configForRoom(cfg, id)) {
      cfg.selected = id;
      persistConfig();
    }
    render();
    broadcastConfigs();
  });
  renderUpdateBanner();
});

if (typeof module !== 'undefined') module.exports = { tabRoomId, roomNameFromTab };





































































































































































































































































