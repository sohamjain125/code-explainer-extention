const input = document.getElementById('backendUrl');
const status = document.getElementById('status');

chrome.storage.sync.get('backendUrl', ({ backendUrl }) => {
  input.value = backendUrl || 'http://localhost:3000';
});

document.getElementById('save').addEventListener('click', () => {
  const url = input.value.trim().replace(/\/$/, '');
  chrome.storage.sync.set({ backendUrl: url }, () => {
    status.textContent = 'Saved!';
    setTimeout(() => (status.textContent = ''), 1500);
  });
});
