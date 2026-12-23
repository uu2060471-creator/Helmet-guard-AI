const $ = id => document.getElementById(id);
const video = $('video'), preview = $('preview'), canvas = $('canvas');
let stream = null;

// ---------- Navigation ----------
function showScreen() {
  let name = location.hash.slice(1);
  if (!['home', 'detect', 'result', 'about'].includes(name)) name = 'home';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('active', s.id === name));
  if (name !== 'detect') stopCamera();
  scrollTo(0, 0);
}
addEventListener('hashchange', showScreen);

// ---------- Camera ----------
async function openCamera() {
  stopCamera();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    if (location.hash !== '#detect') return stopCamera();
    video.srcObject = stream;
    await video.play();
    video.hidden = false;
    preview.hidden = $('empty').hidden = true;
    $('captureBtn').disabled = false;
    $('checkBtn').disabled = true;
    $('message').textContent = 'Camera is on. Tap Capture Image.';
  } catch (e) {
    $('message').textContent = 'Live camera is blocked or unavailable here. Tap Use Phone Camera instead.';
  }
}

function stopCamera() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
  video.hidden = true;
  $('captureBtn').disabled = true;
  $('empty').hidden = !preview.hidden;
}

// ---------- Image handling ----------
function saveToCanvas(source, w, h) {
  const scale = Math.min(1, 1024 / Math.max(w, h));
  canvas.width = w * scale;
  canvas.height = h * scale;
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  preview.src = canvas.toDataURL('image/jpeg', 0.9);
  preview.hidden = canvas.hidden = false;
  $('empty').hidden = true;
  $('checkBtn').disabled = false;
  $('message').textContent = 'Photo ready. Tap Check Helmet.';
}

function loadFile(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  stopCamera();
  const fail = () => $('message').textContent = 'That image could not be opened. Try a JPG or PNG.';
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => saveToCanvas(img, img.width, img.height);
    img.onerror = fail;
    img.src = reader.result;
  };
  reader.onerror = fail;
  reader.readAsDataURL(file);
}

// ---------- Result ----------
const RESULTS = {
  helmet:      ['safe', 'Helmet Detected', 'The rider is wearing a helmet.'],
  no_helmet:   ['danger', 'No Helmet Detected', 'A head without a helmet was found.'],
  none:        ['', 'No rider recognised', 'Try a clearer photo showing the rider’s head.'],
  unavailable: ['', 'Detection not yet available', 'The AI model is not connected yet, so this photo was not analysed.'],
  error:       ['', 'Check failed', 'The model could not read this photo. Try again.']
};

async function checkHelmet() {
  $('checkBtn').disabled = true;
  let result;
  try { result = await HelmetDetector.detect(canvas); }
  catch (e) { result = { status: 'error' }; }
  const [style, title, text] = RESULTS[result.status];
  $('verdict').className = 'verdict ' + style;
  $('verdictTitle').textContent = title;
  $('verdictText').textContent = text;
  $('score').textContent = result.score ? Math.round(result.score * 100) + '%' : 'Not available';
  $('checkBtn').disabled = false;
  location.hash = 'result';
}

function tryAgain() {
  preview.hidden = canvas.hidden = true;
  $('empty').hidden = false;
  $('checkBtn').disabled = true;
  $('message').textContent = '';
  $('verdict').className = 'verdict';
  $('verdictTitle').textContent = 'No photo checked';
  $('verdictText').textContent = 'Go to Detection and choose a photo.';
  $('score').textContent = 'Not available';
  location.hash = 'detect';
}

// ---------- Buttons ----------
$('openBtn').onclick = openCamera;
$('captureBtn').onclick = () => {
  if (!video.videoWidth) return;
  saveToCanvas(video, video.videoWidth, video.videoHeight);
  stopCamera();
};
$('nativeBtn').onclick = () => $('cameraInput').click();
$('uploadBtn').onclick = () => $('uploadInput').click();
$('cameraInput').onchange = e => loadFile(e.target);
$('uploadInput').onchange = e => loadFile(e.target);
$('checkBtn').onclick = checkHelmet;
$('retryBtn').onclick = tryAgain;

HelmetDetector.loadModel().catch(console.error);
showScreen();
