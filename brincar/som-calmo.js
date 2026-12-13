/* Sintetizador calmo para /brincar/ — sem arquivos externos, baixa estimulação
   Usa Web Audio API apenas após gesto do usuário. Respeita ?calmo e mute local. */
(function () {
  var ctx = null;
  var mestre = null;
  var mudo = false;
  var inicializado = false;
  // Escala pentatônica suave de Fá maior (F4, G4, A4, C5, D5, F5)
  var PENTATONICA = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46];

  try {
    mudo = localStorage.getItem("kikico-brincar-mudo") === "1";
  } catch (e) {}

  function garantirCtx() {
    if (mudo) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      mestre = ctx.createGain();
      mestre.gain.value = 0.48;
      mestre.connect(ctx.destination);
    }
    return ctx;
  }

  function agendarNota(c, freq, dur, ganho, atraso) {
    if (!c || !mestre || mudo) return;
    var t0 = c.currentTime + (atraso || 0);
    var d = dur || 0.7;
    var g0 = ganho || 0.36;

    var osc = c.createOscillator();
    var osc2 = c.createOscillator();
    var env = c.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, t0);

    var g2 = c.createGain();
    g2.gain.value = 0.16;

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(g0, t0 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);

    osc.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(mestre);

    osc.start(t0);
    osc2.start(t0);
    osc.stop(t0 + d + 0.05);
    osc2.stop(t0 + d + 0.05);
  }

  function tocarNota(freq, dur, ganho, atraso) {
    var c = garantirCtx();
    if (!c || !mestre) return;
    if (c.state === "suspended") {
      c.resume().then(function () {
        agendarNota(c, freq, dur, ganho, atraso);
      }).catch(function () {});
    } else {
      agendarNota(c, freq, dur, ganho, atraso);
    }
  }

  function notaIndice(i) {
    var idx = Math.max(0, Math.min(PENTATONICA.length - 1, i));
    tocarNota(PENTATONICA[idx], 0.85, 0.38, 0);
  }

  function sinoSuave() {
    tocarNota(523.25, 0.9, 0.32, 0);
    tocarNota(659.25, 1.0, 0.3, 0.16);
    tocarNota(783.99, 1.2, 0.32, 0.32);
  }

  function cliqueSuave() {
    tocarNota(440.0, 0.25, 0.24, 0);
  }

  function estaMudo() {
    return mudo;
  }

  function alternarMudo() {
    mudo = !mudo;
    try {
      localStorage.setItem("kikico-brincar-mudo", mudo ? "1" : "0");
    } catch (e) {}
    return mudo;
  }

  function inicializarModoCalmo() {
    if (inicializado) return;
    inicializado = true;
    var mq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    var urlCalmo = /[?&]calmo(=|&|$)/.test(location.search);
    if ((mq && mq.matches) || urlCalmo) {
      document.documentElement.classList.add("reduz");
    }
    var btnCalmo = document.getElementById("btn-calmo");
    if (btnCalmo) {
      var ativo = document.documentElement.classList.contains("reduz");
      btnCalmo.setAttribute("aria-pressed", ativo ? "true" : "false");
      btnCalmo.addEventListener("click", function () {
        var agora = document.documentElement.classList.toggle("reduz");
        btnCalmo.setAttribute("aria-pressed", agora ? "true" : "false");
      });
    }
    var btnSom = document.getElementById("btn-som");
    if (btnSom) {
      function atualizarSomBtn() {
        btnSom.setAttribute("aria-pressed", mudo ? "true" : "false");
        btnSom.textContent = mudo ? "Som desligado" : "Som suave ligado";
      }
      atualizarSomBtn();
      btnSom.addEventListener("click", function () {
        alternarMudo();
        atualizarSomBtn();
        if (!mudo) cliqueSuave();
      });
    }
  }

  window.SomCalmo = {
    PENTATONICA: PENTATONICA,
    tocarNota: tocarNota,
    notaIndice: notaIndice,
    sinoSuave: sinoSuave,
    cliqueSuave: cliqueSuave,
    estaMudo: estaMudo,
    alternarMudo: alternarMudo,
    inicializar: inicializarModoCalmo
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializarModoCalmo);
  } else {
    inicializarModoCalmo();
  }
})();
