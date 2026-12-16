export function createFoundLog() {
  return {
    entries: [
      {
        id: 1,
        category: 'route',
        sectorCode: 'SEC-I',
        title: 'Charter Launched',
        detail: 'Scan worlds [SPACE], land [E], unlock outer hyper-lanes.',
        valueTag: 'INIT',
      },
    ],
    nextId: 2,
  };
}

export function appendLogEntry(log, entry) {
  log.entries.unshift({
    id: log.nextId,
    category: entry.category || 'scan',
    sectorCode: entry.sectorCode || 'SEC-I',
    title: entry.title,
    detail: entry.detail,
    valueTag: entry.valueTag || 'LOG',
  });
  log.nextId += 1;
  if (log.entries.length > 24) {
    log.entries.length = 24;
  }
}

export function getRecentLogEntries(log, count = 6) {
  return log.entries.slice(0, count);
}
