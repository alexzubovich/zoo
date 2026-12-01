// Кодовое слово, которое показывается после ответа на все вопросы.
// Поменяйте его на своё.
const CODE_WORD = "УЛЫБКА";

const QUESTIONS = [
  {
    text: "Где происходит действие игры?",
    answers: ["В цирке", "В зоопарке", "В парке аттракционов", "В лесу"],
    correct: 1,
  },
  {
    text: "Как зовут самого известного монстра игры, у которого жуткая широкая улыбка?",
    answers: ["Smile Cat", "Happy Dog", "Grin Bear", "Funny Fox"],
    correct: 0,
  },
  {
    text: "Что игрок собирает по всему зоопарку?",
    answers: ["Монеты", "Бананы", "Осколки ключа", "Билеты"],
    correct: 2,
  },
  {
    text: "Какой монстр обычно встречается игроку первым?",
    answers: ["Слон", "Обезьяна", "Коала", "Смотритель (Zookeeper)"],
    correct: 3,
  },
  {
    text: "Какой из этих монстров дружелюбный и не нападает на игрока?",
    answers: ["Монстр-обезьяна", "Лягушка (Friendly Frog)", "Монстр-коала", "Маленький Smile Cat"],
    correct: 1,
  },
];

const LETTERS = ["A", "B", "C", "D"];
const CORRECT_FX_MS = 1900;
const WRONG_FX_MS = 2300;

const $ = (id) => document.getElementById(id);

const state = {
  round: 1,
  queue: [],      // вопросы текущего круга
  nextRound: [],  // вопросы, на которые ответили неверно
  solved: 0,
  mistakes: 0,
  locked: false,
};

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
}

function startGame() {
  state.round = 1;
  state.queue = QUESTIONS.map((_, i) => i);
  state.nextRound = [];
  state.solved = 0;
  state.mistakes = 0;
  state.locked = false;
  showScreen("screen-quiz");
  renderQuestion();
}

function renderQuestion() {
  const q = QUESTIONS[state.queue[0]];
  $("round-label").textContent = `Круг ${state.round}`;
  $("progress-label").textContent = `Отвечено: ${state.solved} / ${QUESTIONS.length}`;
  $("progress-bar").style.width = `${(state.solved / QUESTIONS.length) * 100}%`;
  $("question-text").textContent = q.text;

  const box = $("answers");
  box.innerHTML = "";
  q.answers.forEach((answer, i) => {
    const btn = document.createElement("button");
    btn.className = "answer";
    btn.innerHTML = `<span class="letter">${LETTERS[i]}</span><span></span>`;
    btn.lastChild.textContent = answer;
    btn.addEventListener("click", () => choose(i, btn));
    box.appendChild(btn);
  });

  const screen = $("screen-quiz");
  screen.classList.remove("active");
  void screen.offsetWidth;
  screen.classList.add("active");
}

function choose(index, btn) {
  if (state.locked) return;
  state.locked = true;

  const qIndex = state.queue.shift();
  const isCorrect = QUESTIONS[qIndex].correct === index;
  document.querySelectorAll(".answer").forEach((b) => (b.disabled = true));

  if (isCorrect) {
    btn.classList.add("correct");
    state.solved++;
    playCorrect();
  } else {
    btn.classList.add("wrong");
    state.mistakes++;
    state.nextRound.push(qIndex);
    playWrong();
  }

  setTimeout(next, isCorrect ? CORRECT_FX_MS : WRONG_FX_MS);
}

function next() {
  state.locked = false;

  if (state.queue.length === 0) {
    if (state.nextRound.length === 0) return finish();
    state.queue = state.nextRound;
    state.nextRound = [];
    state.round++;
  }
  renderQuestion();
}

function finish() {
  $("code-word").textContent = CODE_WORD;
  const word = state.mistakes === 1 ? "ошибка" : state.mistakes >= 2 && state.mistakes <= 4 ? "ошибки" : "ошибок";
  $("final-stats").textContent =
    `Кругов: ${state.round}. ${state.mistakes ? `${state.mistakes} ${word}.` : "Без единой ошибки!"}`;
  showScreen("screen-final");
}

/* ---------- эффекты ---------- */

function restartFx(el) {
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}

function playCorrect() {
  const fx = $("fx-correct");
  const shards = fx.querySelector(".shards");
  const sparks = fx.querySelector(".sparks");
  shards.innerHTML = "";
  sparks.innerHTML = "";

  for (let i = 0; i < 22; i++) {
    const s = document.createElement("div");
    s.className = "shard";
    const angle = Math.random() * Math.PI * 2;
    const dist = 140 + Math.random() * 260;
    s.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
    s.style.setProperty("--y", `${Math.sin(angle) * dist + 80}px`);
    s.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    s.style.scale = (0.5 + Math.random()).toFixed(2);
    shards.appendChild(s);
  }
  for (let i = 0; i < 30; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 200;
    s.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
    s.style.setProperty("--y", `${Math.sin(angle) * dist}px`);
    s.style.setProperty("--r", "0deg");
    sparks.appendChild(s);
  }

  restartFx(fx);
  sound.buzz();
  setTimeout(sound.pop, 680);
  setTimeout(() => fx.classList.remove("show"), CORRECT_FX_MS);
}

function playWrong() {
  const fx = $("fx-wrong");
  restartFx(fx);
  document.body.classList.remove("shake");
  void document.body.offsetWidth;
  document.body.classList.add("shake");
  sound.laugh();
  setTimeout(() => fx.classList.remove("show"), WRONG_FX_MS);
}

/* ---------- звук (синтезируется в браузере) ---------- */

const sound = (() => {
  let ctx;
  const ac = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  };

  function noiseBuffer(c, seconds) {
    const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  return {
    buzz() {
      try {
        const c = ac();
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sawtooth";
        o.frequency.value = 110;
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.08, c.currentTime + 0.1);
        g.gain.setValueAtTime(0.02, c.currentTime + 0.3);
        g.gain.setValueAtTime(0.09, c.currentTime + 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.68);
        o.connect(g).connect(c.destination);
        o.start();
        o.stop(c.currentTime + 0.7);
      } catch (_) {}
    },
    pop() {
      try {
        const c = ac();
        const src = c.createBufferSource();
        src.buffer = noiseBuffer(c, 0.6);
        const f = c.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 1200;
        const g = c.createGain();
        g.gain.setValueAtTime(0.5, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
        src.connect(f).connect(g).connect(c.destination);
        src.start();
      } catch (_) {}
    },
    laugh() {
      try {
        const c = ac();
        const t0 = c.currentTime;
        for (let i = 0; i < 7; i++) {
          const t = t0 + 0.1 + i * 0.22;
          const o = c.createOscillator();
          const o2 = c.createOscillator();
          const g = c.createGain();
          o.type = "sawtooth";
          o2.type = "square";
          const base = 180 - i * 10;
          o.frequency.setValueAtTime(base * 1.4, t);
          o.frequency.exponentialRampToValueAtTime(base, t + 0.16);
          o2.frequency.setValueAtTime(base * 0.5, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          o.connect(g);
          o2.connect(g);
          g.connect(c.destination);
          o.start(t);
          o2.start(t);
          o.stop(t + 0.2);
          o2.stop(t + 0.2);
        }
      } catch (_) {}
    },
  };
})();

/* ---------- забор внизу экрана ---------- */

(function drawFence() {
  const g = $("bars");
  const ns = "http://www.w3.org/2000/svg";
  for (let x = 6; x < 1200; x += 26) {
    const h = 110 + Math.random() * 20;
    const tilt = (Math.random() - 0.5) * 4;
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", `M${x} 160 L${x} ${160 - h} L${x + 4} ${150 - h} L${x + 8} ${160 - h} L${x + 8} 160 Z`);
    p.setAttribute("transform", `rotate(${tilt} ${x + 4} 160)`);
    g.appendChild(p);
  }
})();

$("btn-start").addEventListener("click", startGame);
$("btn-restart").addEventListener("click", startGame);
