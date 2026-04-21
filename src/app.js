/**
 * ID Verify — App Logic
 * Uses TensorFlow.js + Teachable Machine Image
 * Supports webcam (live) and file upload classification
 */

// ─── State ─────────────────────────────────────────────────────────────────
let model = null;
let webcamStream = null;
let classifyInterval = null;
let currentMode = 'webcam';
let uploadedImageElement = null;
const detectionHistory = [];

// Label map from metadata
const LABELS = ['ID ', 'NO ID (NO ENTRY)'];
const MODEL_PATH = './model/';

// ─── Model Loading ──────────────────────────────────────────────────────────
async function loadModel() {
  setStatus('loading', 'Loading model…');
  try {
    const modelURL = MODEL_PATH + 'model.json';
    const metadataURL = MODEL_PATH + 'metadata.json';
    model = await tmImage.load(modelURL, metadataURL);
    setStatus('ready', 'Model ready');
    document.getElementById('webcam-start-btn').disabled = false;
    console.log('Model loaded successfully');
  } catch (err) {
    console.error('Model load error:', err);
    setStatus('error', 'Model failed to load');
  }
}

function setStatus(state, text) {
  const dot = document.querySelector('.status-dot');
  const statusText = document.getElementById('status-text');
  dot.className = 'status-dot ' + state;
  statusText.textContent = text;
}

// ─── Mode Switching ─────────────────────────────────────────────────────────
function switchMode(mode) {
  currentMode = mode;
  stopWebcam();

  const webcamBtn = document.getElementById('btn-webcam');
  const uploadBtn = document.getElementById('btn-upload');
  const webcamMode = document.getElementById('webcam-mode');
  const uploadMode = document.getElementById('upload-mode');

  if (mode === 'webcam') {
    webcamBtn.classList.add('active');
    uploadBtn.classList.remove('active');
    webcamMode.style.display = 'flex';
    uploadMode.style.display = 'none';
  } else {
    uploadBtn.classList.add('active');
    webcamBtn.classList.remove('active');
    webcamMode.style.display = 'none';
    uploadMode.style.display = 'flex';
  }
  resetResults();
}

// ─── Webcam ─────────────────────────────────────────────────────────────────
async function startWebcam() {
  if (!model) {
    setStatus('error', 'Model not ready yet');
    return;
  }
  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
    });

    const video = document.getElementById('webcam-video');
    video.srcObject = webcamStream;
    video.classList.add('active');
    await video.play();

    // Hide placeholder
    document.getElementById('webcam-placeholder').style.display = 'none';

    // Start scan line
    document.getElementById('scan-line').classList.add('active');

    // Update buttons
    document.getElementById('webcam-start-btn').disabled = true;
    document.getElementById('webcam-stop-btn').disabled = false;

    // Begin classification loop
    classifyInterval = setInterval(classifyWebcamFrame, 700);
  } catch (err) {
    console.error('Webcam error:', err);
    setStatus('error', 'Camera access denied');
    alert('Camera access was denied. Please allow camera permissions and try again.');
  }
}

function stopWebcam() {
  if (classifyInterval) {
    clearInterval(classifyInterval);
    classifyInterval = null;
  }
  if (webcamStream) {
    webcamStream.getTracks().forEach(t => t.stop());
    webcamStream = null;
  }
  const video = document.getElementById('webcam-video');
  video.srcObject = null;
  video.classList.remove('active');
  document.getElementById('webcam-placeholder').style.display = 'flex';
  document.getElementById('scan-line').classList.remove('active');
  document.getElementById('webcam-start-btn').disabled = false;
  document.getElementById('webcam-stop-btn').disabled = true;
}

async function classifyWebcamFrame() {
  if (!model) return;
  const video = document.getElementById('webcam-video');
  if (video.readyState < 2) return;
  try {
    const predictions = await model.predict(video);
    displayResults(predictions);
  } catch (err) {
    console.warn('Classification error:', err);
  }
}

// ─── File Upload ─────────────────────────────────────────────────────────────
function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.add('drag-over');
}
function handleDragLeave(e) {
  document.getElementById('drop-zone').classList.remove('drag-over');
}
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) loadImageFile(file);
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) loadImageFile(file);
}

function loadImageFile(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = document.getElementById('upload-preview-img');
    img.src = ev.target.result;
    img.onload = () => {
      uploadedImageElement = img;
      document.getElementById('upload-preview-frame').style.display = 'block';
      document.getElementById('drop-placeholder').style.display = 'none';
      document.getElementById('classify-upload-btn').disabled = false;
    };
  };
  reader.readAsDataURL(file);
}

async function classifyUpload() {
  if (!model || !uploadedImageElement) return;
  document.getElementById('classify-upload-btn').textContent = 'Analysing…';
  document.getElementById('classify-upload-btn').disabled = true;
  try {
    const predictions = await model.predict(uploadedImageElement);
    displayResults(predictions);
  } catch (err) {
    console.error('Upload classify error:', err);
    setStatus('error', 'Classification failed');
  } finally {
    document.getElementById('classify-upload-btn').innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      Analyse Image`;
    document.getElementById('classify-upload-btn').disabled = false;
  }
}

function clearUpload() {
  uploadedImageElement = null;
  document.getElementById('upload-preview-frame').style.display = 'none';
  document.getElementById('drop-placeholder').style.display = 'flex';
  document.getElementById('classify-upload-btn').disabled = true;
  document.getElementById('file-input').value = '';
  resetResults();
}

// ─── Display Results ─────────────────────────────────────────────────────────
function displayResults(predictions) {
  // predictions: [{className, probability}, ...]
  // Find top prediction
  let top = predictions[0];
  predictions.forEach(p => { if (p.probability > top.probability) top = p; });

  const isID = top.className.trim().toUpperCase() === 'ID' || top.className.trim() === 'ID ';
  const conf = (top.probability * 100).toFixed(1);

  // Verdict
  const verdictCard = document.getElementById('verdict-card');
  const verdictResult = document.getElementById('verdict-result');
  const verdictIdle = document.querySelector('.verdict-idle');
  const verdictIcon = document.getElementById('verdict-icon');
  const verdictLabel = document.getElementById('verdict-label');
  const verdictConf = document.getElementById('verdict-conf');

  verdictIdle.style.display = 'none';
  verdictResult.style.display = 'flex';

  verdictCard.className = 'verdict-card ' + (isID ? 'verdict-id' : 'verdict-noid');
  verdictIcon.textContent = isID ? '✅' : '🚫';
  verdictLabel.textContent = isID ? 'ID Present' : 'No ID / No Entry';
  verdictLabel.style.color = isID ? 'var(--green)' : 'var(--red)';
  verdictConf.textContent = `Confidence: ${conf}%`;

  // Score bars
  predictions.forEach(pred => {
    const isIdClass = pred.className.trim() === 'ID' || pred.className.trim() === 'ID ';
    const pct = (pred.probability * 100).toFixed(1);
    if (isIdClass) {
      document.getElementById('score-id').textContent = pct + '%';
      document.getElementById('bar-id').style.width = pct + '%';
    } else {
      document.getElementById('score-noid').textContent = pct + '%';
      document.getElementById('bar-noid').style.width = pct + '%';
    }
  });

  // History (only add if confidence > 60% or webcam detection)
  if (currentMode === 'upload' || top.probability > 0.65) {
    addToHistory(isID ? 'ID Present' : 'No ID', conf, isID);
  }
}

function resetResults() {
  const verdictCard = document.getElementById('verdict-card');
  verdictCard.className = 'verdict-card';
  document.querySelector('.verdict-idle').style.display = 'flex';
  document.getElementById('verdict-result').style.display = 'none';
  document.getElementById('score-id').textContent = '—';
  document.getElementById('score-noid').textContent = '—';
  document.getElementById('bar-id').style.width = '0%';
  document.getElementById('bar-noid').style.width = '0%';
}

function addToHistory(label, conf, isID) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const entry = { label, conf, isID, time: timeStr };
  detectionHistory.unshift(entry);
  if (detectionHistory.length > 6) detectionHistory.pop();
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById('history-list');
  if (detectionHistory.length === 0) {
    list.innerHTML = '<div class="history-empty">No detections yet</div>';
    return;
  }
  list.innerHTML = detectionHistory.map(item => `
    <div class="history-item">
      <span class="history-badge ${item.isID ? 'id' : 'noid'}">${item.label}</span>
      <span class="history-conf">${item.conf}%</span>
      <span class="history-time">${item.time}</span>
    </div>
  `).join('');
}

// ─── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('webcam-start-btn').disabled = true;
  loadModel();
});
