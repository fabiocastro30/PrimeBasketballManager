import {
  simulateEndOfRegularSafe,
  runWorkerAction,
} from './workerHelpers.js';

let cancelled = false;

self.onmessage = (e) => {
  const msg = e.data || {};
  if (msg.type === 'CANCEL') {
    cancelled = true;
    return;
  }

  if (msg.type === 'RUN_BATCH') {
    cancelled = false;
    const { action, league, payload = {} } = msg;
    try {
      const totalEstimate = league.schedule.filter((g) => g.status === 'scheduled').length || 1;
      let done = 0;

      const result = runWorkerAction(action, league, payload, {
        shouldCancel: () => cancelled,
        onProgress: (game) => {
          done += 1;
          if (done % 15 === 0 || done === totalEstimate) {
            self.postMessage({
              type: 'PROGRESS',
              completed: done,
              total: totalEstimate,
              currentDate: game.date,
            });
          }
        },
      });

      self.postMessage({
        type: 'DONE',
        league,
        result,
      });
    } catch (err) {
      self.postMessage({
        type: 'ERROR',
        message: err?.message || 'Erro no Web Worker da temporada',
      });
    }
  }
};
