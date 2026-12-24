export function createSaveQueue({ version, savedData, save, onStatus, delay = 500 }) {
  let saved = savedData === null ? null : JSON.stringify(savedData);
  let pending = null;
  let inFlight = false;
  let blocked = false;
  let disposed = false;
  let timer;

  async function flush() {
    if (disposed || inFlight || blocked || pending === null) return;
    if (pending === saved) {
      pending = null;
      onStatus('saved');
      return;
    }
    const data = pending;
    pending = null;
    inFlight = true;
    onStatus('saving');
    try {
      version = await save(JSON.parse(data), version);
      saved = data;
    } catch (error) {
      if (disposed) return;
      pending ??= data;
      blocked = true;
      onStatus(error.conflict ? 'conflict' : 'error', error.message);
    } finally {
      inFlight = false;
    }
    if (disposed || blocked) return;
    if (pending !== null) flush();
    else onStatus('saved');
  }

  return {
    schedule(data) {
      if (disposed) return;
      pending = JSON.stringify(data);
      clearTimeout(timer);
      if (!blocked) {
        onStatus('pending');
        timer = setTimeout(flush, delay);
      }
    },
    retry() {
      if (disposed) return;
      blocked = false;
      flush();
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
    },
  };
}
