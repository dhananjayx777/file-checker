const dropZone = document.getElementById('drop');
const dropInner = document.getElementById('dropInner');
const fileInput = document.getElementById('fileInput');
const resultBox = document.getElementById('result');
const fileNameEl = document.getElementById('fileName');
const fileSizeEl = document.getElementById('fileSize');
const computedHashEl = document.getElementById('computedHash');
const expectedHashEl = document.getElementById('expectedHash');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('resetBtn');
const algoSelect = document.getElementById('algoSelect');
const scanMetaEl = document.getElementById('scanMeta');
const downloadBtn = document.getElementById('downloadBtn');
const quoteEl = document.getElementById('quote');
const historyList = document.getElementById('historyList');
const fileA = document.getElementById('fileA');
const fileB = document.getElementById('fileB');
const slotA = document.getElementById('slotA');
const slotB = document.getElementById('slotB');
const nameA = document.getElementById('nameA');
const nameB = document.getElementById('nameB');
const compareStatus = document.getElementById('compareStatus');

let currentHash = '';
let currentFile = null;
let currentTimestamp = '';
let hashA = '';
let hashB = '';
let history = [];

const quotes = [
  "Security isn’t a wall, it’s a mindset.",
  "The weakest link is usually human, not technical.",
  "Trust, but verify — always check the hash.",
  "A patched system today prevents a breach tomorrow.",
  "Backups are the difference between an incident and a disaster.",
  "Passwords are like toothbrushes — never share them."
];

let quoteIndex = 0;
setInterval(() => {
  quoteIndex = (quoteIndex + 1) % quotes.length;
  quoteEl.style.animation = 'none';
  void quoteEl.offsetWidth;
  quoteEl.textContent = quotes[quoteIndex];
  quoteEl.style.animation = 'fadeQuote 0.6s ease forwards';
}, 5000);

dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('drag');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag');
});

dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag');
  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length) handleFile(fileInput.files[0]);
});

resetBtn.addEventListener('click', () => {
  resultBox.hidden = true;
  fileInput.value = '';
  expectedHashEl.value = '';
  statusEl.textContent = '';
  statusEl.className = 'status';
  scanMetaEl.textContent = '';
  currentFile = null;
});

slotA.addEventListener('click', () => fileA.click());
slotB.addEventListener('click', () => fileB.click());

fileA.addEventListener('change', () => {
  if (fileA.files.length) hashCompareFile(fileA.files[0], 'A');
});

fileB.addEventListener('change', () => {
  if (fileB.files.length) hashCompareFile(fileB.files[0], 'B');
});

async function hashCompareFile(file, slot) {
  const reader = new FileReader();
  reader.onload = async () => {
    const buffer = await crypto.subtle.digest(algoSelect.value, reader.result);
    const hash = bufferToHex(buffer);
    if (slot === 'A') {
      hashA = hash;
      nameA.textContent = file.name;
    } else {
      hashB = hash;
      nameB.textContent = file.name;
    }
    checkCompare();
  };
  reader.readAsArrayBuffer(file);
}

function checkCompare() {
  if (!hashA || !hashB) return;
  if (hashA === hashB) {
    compareStatus.textContent = 'MATCH — files are identical';
    compareStatus.className = 'status match';
  } else {
    compareStatus.textContent = 'MISMATCH — files are different';
    compareStatus.className = 'status mismatch';
  }
}

expectedHashEl.addEventListener('input', compare);

function handleFile(file) {
  currentFile = file;
  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = formatSize(file.size);
  computedHashEl.textContent = 'computing...';
  resultBox.hidden = false;
  resultBox.style.animation = 'none';
  void resultBox.offsetWidth;
  resultBox.style.animation = 'riseIn 0.4s ease forwards';
  expectedHashEl.value = '';
  statusEl.textContent = '';
  statusEl.className = 'status';
  scanMetaEl.textContent = '';

  const reader = new FileReader();
  reader.onload = async () => {
    const algo = algoSelect.value;
    const buffer = await crypto.subtle.digest(algo, reader.result);
    currentHash = bufferToHex(buffer);
    computedHashEl.textContent = currentHash;
    currentTimestamp = new Date().toLocaleString();
    scanMetaEl.textContent = 'Algorithm: ' + algo + '  ·  Scanned: ' + currentTimestamp;
    addHistory(file.name, algo, currentHash, currentTimestamp);
  };
  reader.readAsArrayBuffer(file);
}

algoSelect.addEventListener('change', () => {
  if (currentFile) handleFile(currentFile);
});

function addHistory(name, algo, hash, timestamp) {
  history.unshift({ name, algo, hash, timestamp });
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  history.forEach(item => {
    const el = document.createElement('div');
    el.className = 'history-item';
    el.innerHTML =
      '<span class="h-name">' + item.name + '</span> · ' + item.algo + ' · ' + item.timestamp +
      '<span class="h-hash">' + item.hash + '</span>';
    historyList.appendChild(el);
  });
}

downloadBtn.addEventListener('click', () => {
  if (!currentFile) return;
  const expected = expectedHashEl.value.trim();
  const lines = [
    'FILE INTEGRITY REPORT',
    '----------------------',
    'File name: ' + currentFile.name,
    'File size: ' + formatSize(currentFile.size),
    'Algorithm: ' + algoSelect.value,
    'Scanned at: ' + currentTimestamp,
    'Computed hash: ' + currentHash,
    expected ? 'Expected hash: ' + expected : '',
    expected ? 'Result: ' + (expected.toLowerCase() === currentHash ? 'MATCH' : 'MISMATCH') : ''
  ].filter(Boolean).join('\n');

  const blob = new Blob([lines], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'integrity-report-' + currentFile.name + '.txt';
  a.click();
  URL.revokeObjectURL(url);
});

function compare() {
  const expected = expectedHashEl.value.trim().toLowerCase();
  if (!expected) {
    statusEl.textContent = '';
    statusEl.className = 'status';
    return;
  }
  if (expected === currentHash) {
    statusEl.textContent = 'MATCH — file is intact';
    statusEl.className = 'status match';
  } else {
    statusEl.textContent = 'MISMATCH — file may be corrupted or altered';
    statusEl.className = 'status mismatch';
  }
}

function bufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}