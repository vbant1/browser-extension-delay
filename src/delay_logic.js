const MAX_DELAY_SECONDS = 179;

function clampDelay(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_DELAY_SECONDS, Math.max(0, Math.round(n * 1000) / 1000));
}

function adjustDelay(current, delta) {
  return clampDelay(Number(current) + Number(delta));
}

function toggleSetTimer(startedAt, now) {
  if (startedAt == null) return { startedAt: now, delay: null };
  return { startedAt: null, delay: clampDelay((now - startedAt) / 1000) };
}

function roomIdFromInput(raw) {
  const text = String(raw ?? '').trim();
  if (/^\d+$/.test(text)) return text;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    if (url.hostname !== 'live.bilibili.com') return null;
    return url.pathname.match(/^\/(\d+)/)?.[1] ?? null;
  } catch (_) {
    return null;
  }
}

function normalizeConfig(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const inputRooms = Array.isArray(source.rooms) ? source.rooms : [];
  const rooms = [];
  for (const item of inputRooms) {
    const id = roomIdFromInput(item?.id);
    if (!id || rooms.some(room => room.id === id)) continue;
    rooms.push({
      id,
      name: String(item.name || id).slice(0, 100),
      delay: clampDelay(item.delay),
      enabled: Boolean(item.enabled),
    });
  }
  const selected = rooms.some(room => room.id === source.selected)
    ? source.selected
    : (rooms[0]?.id || null);
  return { rooms, selected };
}

function configForRoom(config, id) {
  return config?.rooms?.find(room => room.id === id) || null;
}

if (typeof module !== 'undefined') {
  module.exports = {
    MAX_DELAY_SECONDS,
    clampDelay,
    adjustDelay,
    toggleSetTimer,
    roomIdFromInput,
    normalizeConfig,
    configForRoom,
  };
}




































































































































































































































































