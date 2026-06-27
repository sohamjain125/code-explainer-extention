const DEFAULT_BACKEND = 'http://localhost:3000';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== 'EXPLAIN_CODE') return;

  (async () => {
    try {
      const { backendUrl } = await chrome.storage.sync.get('backendUrl');
      const url = `${backendUrl || DEFAULT_BACKEND}/api/explain`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: message.code }),
      });

      if (!res.ok) {
        const errText = await res.text();
        sendResponse({ error: `Server error (${res.status}): ${errText}` });
        return;
      }

      const data = await res.json();
      sendResponse(data);
    } catch (err) {
      sendResponse({ error: err.message || 'Network error reaching backend.' });
    }
  })();

  return true;
});
