// ─── Estado ───────────────────────────────────────────────────
let isShaking = false;
let shakeFrameId = null;
let shakeStartTime = null;
let currentM = 0;

// Sismógrafo
let seismoOffset = 0;
let seismoData = [];

// ─── Elementos DOM ────────────────────────────────────────────
const slider       = document.getElementById('magnitudeSlider');
const sliderValue  = document.getElementById('sliderValue');
const magnitudeNum = document.getElementById('magnitudeNumber');
const houseWrapper = document.getElementById('houseWrapper');
const groundEl     = document.getElementById('ground');
const groundCracks = document.getElementById('groundCracks');
const startBtn     = document.getElementById('startBtn');
const stopBtn      = document.getElementById('stopBtn');
const seismoCanvas = document.getElementById('seismograph');
const seismoCtx    = seismoCanvas.getContext('2d');

// ─── Dados de intensidade por faixa ──────────────────────────
const INTENSITY_LEVELS = [
  { min: 0,   max: 2.0, label: 'Sem Atividade',  color: '#4CAF50',  badgeBg: 'rgba(76,175,80,0.15)',  badgeBorder: 'rgba(76,175,80,0.4)'  },
  { min: 2.0, max: 4.0, label: 'Menor',           color: '#8BC34A',  badgeBg: 'rgba(139,195,74,0.15)', badgeBorder: 'rgba(139,195,74,0.4)' },
  { min: 4.0, max: 5.0, label: 'Leve',            color: '#FFC107',  badgeBg: 'rgba(255,193,7,0.15)',  badgeBorder: 'rgba(255,193,7,0.4)'  },
  { min: 5.0, max: 6.0, label: 'Moderado',        color: '#FF9800',  badgeBg: 'rgba(255,152,0,0.15)',  badgeBorder: 'rgba(255,152,0,0.4)'  },
  { min: 6.0, max: 7.0, label: 'Forte',           color: '#FF5722',  badgeBg: 'rgba(255,87,34,0.15)',  badgeBorder: 'rgba(255,87,34,0.4)'  },
  { min: 7.0, max: 9.1, label: 'Devastador',      color: '#F44336',  badgeBg: 'rgba(244,67,54,0.15)',  badgeBorder: 'rgba(244,67,54,0.4)'  },
];

// ─── Parâmetros de tremor por magnitude ─────────────────────
function getShakeParams(M) {
  if (M < 2.0) return { amplitude: 0,  frequency: 0  };
  if (M < 3.0) return { amplitude: 1.5, frequency: 3  };
  if (M < 4.0) return { amplitude: 4,  frequency: 5  };
  if (M < 5.0) return { amplitude: 9,  frequency: 8  };
  if (M < 6.0) return { amplitude: 18, frequency: 12 };
  if (M < 7.0) return { amplitude: 34, frequency: 18 };
  if (M < 8.0) return { amplitude: 55, frequency: 25 };
  return               { amplitude: 80, frequency: 35 };
}

// ─── Imagem da casa por magnitude ────────────────────────────
function getHouseImage(M) {
  if (M <= 3.0) return 'images/imagem1.jpeg';
  if (M <= 5.5) return 'images/imagem2.jpeg';
  if (M <= 7.5) return 'images/imagem3.jpeg';
  return               'images/imagem4.jpeg';
}

// ─── Nível de intensidade ─────────────────────────────────────
function getLevel(M) {
  return INTENSITY_LEVELS.find(l => M >= l.min && M < l.max)
      || INTENSITY_LEVELS[INTENSITY_LEVELS.length - 1];
}

// ─── Atualiza UI ──────────────────────────────────────────────
function updateUI(M) {
  currentM = M;

  // Número de magnitude
  magnitudeNum.textContent = M.toFixed(1);

  // Troca background-image da casa conforme a magnitude
  const newSrc = getHouseImage(M);
  const currentBg = houseWrapper.style.backgroundImage;
  if (!currentBg.includes(newSrc.replace('images/', ''))) {
    houseWrapper.style.backgroundImage = `url('${newSrc}')`;
  }

  // Rachaduras no chão
  groundCracks.classList.toggle('visible', M >= 5.5);

  // Efeito de tela
  document.body.classList.remove('shaking-low', 'shaking-medium', 'shaking-high');
  if (isShaking) {
    if (M >= 7) document.body.classList.add('shaking-high');
    else if (M >= 5) document.body.classList.add('shaking-medium');
    else if (M >= 3) document.body.classList.add('shaking-low');
  }
}

// ─── Animação de tremor ───────────────────────────────────────
function shakeLoop(timestamp) {
  if (!shakeStartTime) shakeStartTime = timestamp;
  const t = (timestamp - shakeStartTime) / 1000;

  const { amplitude, frequency } = getShakeParams(currentM);

  if (amplitude === 0) {
    stopShaking();
    return;
  }

  // Onda composta para parecer terremoto real
  const wave1 = Math.sin(t * frequency * Math.PI * 2);
  const wave2 = Math.sin(t * frequency * 1.73 * Math.PI * 2) * 0.4;
  const wave3 = Math.sin(t * frequency * 0.47 * Math.PI * 2) * 0.2;
  const shake = (wave1 + wave2 + wave3) * amplitude;

  // Move a casa apenas na vertical
  houseWrapper.style.transform = `translateY(${shake}px)`;

  // Chão também reage, mas com menor amplitude
  groundEl.style.transform = `translateY(${shake * 0.25}px)`;

  // Alimenta o sismógrafo
  seismoData.push(shake);
  if (seismoData.length > seismoCanvas.width) {
    seismoData.shift();
  }
  drawSeismograph(shake);

  shakeFrameId = requestAnimationFrame(shakeLoop);
}

// ─── Inicia tremor ────────────────────────────────────────────
function startShaking() {
  if (isShaking) return;
  const M = parseFloat(slider.value);
  if (M < 2.0) {
    alert('Magnitude muito baixa para causar tremor visível. Use M ≥ 2.0');
    return;
  }

  isShaking = true;
  shakeStartTime = null;

  startBtn.disabled = true;
  stopBtn.disabled  = false;
  slider.disabled   = false; // permite ajuste durante o tremor

  updateUI(M);
  shakeFrameId = requestAnimationFrame(shakeLoop);
}

// ─── Para tremor ─────────────────────────────────────────────
function stopShaking() {
  isShaking = false;
  shakeStartTime = null;

  if (shakeFrameId) {
    cancelAnimationFrame(shakeFrameId);
    shakeFrameId = null;
  }

  // Retorna casa e chão à posição original suavemente
  houseWrapper.style.transition = 'transform 0.4s ease-out';
  groundEl.style.transition     = 'transform 0.4s ease-out';
  houseWrapper.style.transform  = 'translateY(0)';
  groundEl.style.transform      = 'translateY(0)';

  setTimeout(() => {
    houseWrapper.style.transition = '';
    groundEl.style.transition     = '';
  }, 400);

  document.body.classList.remove('shaking-low', 'shaking-medium', 'shaking-high');

  startBtn.disabled = false;
  stopBtn.disabled  = true;
}

// ─── Sismógrafo ───────────────────────────────────────────────
function drawSeismograph(currentShake) {
  const W = seismoCanvas.width;
  const H = seismoCanvas.height;
  const midY = H / 2;

  seismoCtx.clearRect(0, 0, W, H);

  // Fundo
  seismoCtx.fillStyle = 'rgba(0, 20, 10, 0.8)';
  seismoCtx.fillRect(0, 0, W, H);

  // Linhas de grade
  seismoCtx.strokeStyle = 'rgba(0, 180, 80, 0.1)';
  seismoCtx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = (H / 4) * i;
    seismoCtx.beginPath();
    seismoCtx.moveTo(0, y);
    seismoCtx.lineTo(W, y);
    seismoCtx.stroke();
  }

  // Linha central
  seismoCtx.strokeStyle = 'rgba(0, 180, 80, 0.25)';
  seismoCtx.lineWidth = 1;
  seismoCtx.beginPath();
  seismoCtx.moveTo(0, midY);
  seismoCtx.lineTo(W, midY);
  seismoCtx.stroke();

  if (seismoData.length < 2) return;

  // Gráfico da onda
  const maxAmplitude = Math.max(...seismoData.map(Math.abs), 1);
  const scaleY = (midY - 4) / maxAmplitude;

  seismoCtx.strokeStyle = '#00E676';
  seismoCtx.lineWidth = 1.5;
  seismoCtx.shadowBlur = 4;
  seismoCtx.shadowColor = '#00E676';
  seismoCtx.beginPath();

  seismoData.forEach((val, i) => {
    const x = (i / (W - 1)) * W;
    const y = midY - val * scaleY;
    i === 0 ? seismoCtx.moveTo(x, y) : seismoCtx.lineTo(x, y);
  });

  seismoCtx.stroke();
  seismoCtx.shadowBlur = 0;
}

function drawSeismographIdle() {
  const W = seismoCanvas.width;
  const H = seismoCanvas.height;
  const midY = H / 2;

  seismoCtx.clearRect(0, 0, W, H);
  seismoCtx.fillStyle = 'rgba(0, 20, 10, 0.8)';
  seismoCtx.fillRect(0, 0, W, H);

  // Grade
  seismoCtx.strokeStyle = 'rgba(0, 180, 80, 0.1)';
  seismoCtx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = (H / 4) * i;
    seismoCtx.beginPath();
    seismoCtx.moveTo(0, y);
    seismoCtx.lineTo(W, y);
    seismoCtx.stroke();
  }

  // Linha central estável
  seismoCtx.strokeStyle = 'rgba(0, 230, 118, 0.4)';
  seismoCtx.lineWidth = 1.5;
  seismoCtx.beginPath();
  seismoCtx.moveTo(0, midY);
  seismoCtx.lineTo(W, midY);
  seismoCtx.stroke();
}


// ─── Event Listeners ──────────────────────────────────────────
slider.addEventListener('input', () => {
  const M = parseFloat(slider.value);
  sliderValue.textContent = M.toFixed(1);
  updateUI(M);
});

startBtn.addEventListener('click', startShaking);
stopBtn.addEventListener('click', stopShaking);

// ─── Init ─────────────────────────────────────────────────────
drawSeismographIdle();
updateUI(0);
