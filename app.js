/* ==========================================================================
   BIOMARKER FREQUENCY S.L. — Interactive Logic
   1. Recovery Track Kinetic Curve Simulator (CK & Cortisol)
   2. Club Service Budget Estimator
   3. Mobile Navigation & Pilot Request Form
   ========================================================================== */

(function () {
  "use strict";

  // ------------------------------------------------------------------------
  // 1. Recovery Track Simulator Data (Pre, +2h, +24h, +48h, +72h)
  // ------------------------------------------------------------------------
  const TIMEPOINTS = ["Pre-partido", "+2 h", "+24 h", "+48 h", "+72 h"];

  const PROFILES = {
    optimo: {
      standard: {
        ck: [175, 420, 610, 340, 205],       // U/L (baseline ~150-220)
        cortisol: [12.5, 22.8, 15.2, 13.4, 12.8], // ug/dL
        statusClass: "status-ok",
        statusText: "Recuperación óptima",
        title: "Aclaramiento fisiológico completo en 72 h",
        summary:
          "El futbolista alcanza su pico de creatina quinasa a las 24 h (610 U/L) y retorna a valores basales antes de las 72 h. El cortisol normaliza en 48 h.",
        peakCk: "610 U/L",
        ck72: "205 U/L",
        cortisol72: "12,8 µg/dL",
        rec: "Apto para carga completa en la sesión de +48 h y disponibilidad total para titularidad sin restricción de minutos."
      },
      congested: {
        ck: [260, 580, 820, 540, 390],
        cortisol: [14.8, 25.4, 18.6, 16.9, 15.8],
        statusClass: "status-warn",
        statusText: "Vigilancia preventiva",
        title: "Residuo leve de daño muscular en doble jornada",
        summary:
          "Al encadenar dos encuentros en 72 h, la CK parte elevada (260 U/L) y mantiene un valor de 390 U/L a las 72 h, con ligera elevación del eje cortisol.",
        peakCk: "820 U/L",
        ck72: "390 U/L",
        cortisol72: "15,8 µg/dL",
        rec: "Reducir volumen de alta velocidad (HSR) un 20 % entre partidos y priorizar protocolo de sueño y reposición glucogénica."
      }
    },
    fatiga_ck: {
      standard: {
        ck: [210, 560, 1080, 790, 510],
        cortisol: [13.2, 24.1, 17.5, 15.1, 14.2],
        statusClass: "status-warn",
        statusText: "Alerta CK · Daño muscular",
        title: "Aclaramiento lento de creatina quinasa",
        summary:
          "Respuesta muscular intensa con pico de 1.080 U/L a las 24 h y persistencia de 510 U/L a las 72 h. Indica microdaño fibrilar aún en fase de reparación.",
        peakCk: "1.080 U/L",
        ck72: "510 U/L",
        cortisol72: "14,2 µg/dL",
        rec: "Evitar trabajo excéntrico máximo hasta +72 h; mantener trabajo regenerativo individualizado y reevaluar CK antes del partido."
      },
      congested: {
        ck: [380, 790, 1420, 1140, 870],
        cortisol: [15.5, 27.6, 21.8, 19.4, 18.2],
        statusClass: "status-alert",
        statusText: "Riesgo alto · Sobrecarga muscular",
        title: "Acumulación crítica de CK en microciclo congestionado",
        summary:
          "Pico severo de 1.420 U/L sin retorno basal en 72 h (870 U/L). Alta probabilidad de lesión isquiotibial o sobrecarga si disputa 90 minutos consecutivos.",
        peakCk: "1.420 U/L",
        ck72: "870 U/L",
        cortisol72: "18,2 µg/dL",
        rec: "Recomendación al cuerpo técnico: rotación en el segundo partido o limitación a ≤ 45 minutos, más seguimiento bioquímico a +24 h."
      }
    },
    estres_cortisol: {
      standard: {
        ck: [190, 470, 690, 410, 260],
        cortisol: [17.4, 28.9, 24.6, 22.8, 21.2],
        statusClass: "status-warn",
        statusText: "Alerta endocrina · Cortisol",
        title: "Elevación sostenida de cortisol post-competición",
        summary:
          "Aunque la recuperación muscular (CK) evoluciona adecuadamente, el cortisol permanece elevado (> 21 µg/dL a las 72 h), reflejando estrés psicofisiológico acumulado.",
        peakCk: "690 U/L",
        ck72: "260 U/L",
        cortisol72: "21,2 µg/dL",
        rec: "Coordinar intervención con servicios médicos y preparación física: descarga de estrés competitivo, control de descanso nocturno y cuestionario wellness."
      },
      congested: {
        ck: [280, 620, 910, 670, 495],
        cortisol: [19.8, 31.4, 27.9, 26.2, 24.8],
        statusClass: "status-alert",
        statusText: "Riesgo alto · Fatiga endocrina",
        title: "Desregulación endocrina y fatiga sistémica",
        summary:
          "El cortisol supera los 24 µg/dL de forma persistente junto a una CK de 495 U/L. Escenario de fatiga crónica incipiente y descenso de rendimiento reactivo.",
        peakCk: "910 U/L",
        ck72: "495 U/L",
        cortisol72: "24,8 µg/dL",
        rec: "Priorizar recuperación activa 48 h, reducir carga táctica intensa y activar revisión médica antes de convocar para la siguiente jornada."
      }
    }
  };

  let activeProfile = "optimo";
  let activeCycle = "standard";

  function renderRecoveryChart() {
    const data = PROFILES[activeProfile][activeCycle];
    const svg = document.getElementById("recovery-svg");
    if (!svg) return;

    const W = 560;
    const H = 270;
    const padL = 52;
    const padR = 52;
    const padT = 24;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxCk = 1600;
    const maxCort = 36;

    const xAt = (i) => padL + (i / (TIMEPOINTS.length - 1)) * plotW;
    const yCk = (v) => padT + plotH - (v / maxCk) * plotH;
    const yCort = (v) => padT + plotH - (v / maxCort) * plotH;

    let html = "";

    // Horizontal gridlines & left/right axis ticks
    const steps = 4;
    for (let s = 0; s <= steps; s++) {
      const y = padT + (s / steps) * plotH;
      const ckVal = Math.round(maxCk - (s / steps) * maxCk);
      const cortVal = Math.round(maxCort - (s / steps) * maxCort);

      html += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5dfd8" stroke-dasharray="3,4" stroke-width="1"/>`;
      html += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#8b1e2e" font-weight="600">${ckVal}</text>`;
      html += `<text x="${W - padR + 8}" y="${y + 4}" text-anchor="start" font-size="11" fill="#c95b4e" font-weight="600">${cortVal}</text>`;
    }

    // Axis titles
    html += `<text x="${padL - 8}" y="14" text-anchor="end" font-size="10.5" fill="#8b1e2e" font-weight="700">CK (U/L)</text>`;
    html += `<text x="${W - padR + 8}" y="14" text-anchor="start" font-size="10.5" fill="#c95b4e" font-weight="700">Cortisol (µg/dL)</text>`;

    // Reference threshold band for elevated CK (> 800 U/L)
    const yThresh = yCk(800);
    html += `<rect x="${padL}" y="${padT}" width="${plotW}" height="${yThresh - padT}" fill="rgba(139,30,46,0.045)"/>`;
    html += `<line x1="${padL}" y1="${yThresh}" x2="${W - padR}" y2="${yThresh}" stroke="rgba(139,30,46,0.28)" stroke-dasharray="5,4" stroke-width="1"/>`;
    html += `<text x="${padL + 6}" y="${yThresh - 5}" font-size="10" fill="#8b1e2e" opacity="0.75">Umbral fatiga muscular (800 U/L)</text>`;

    // X-axis labels
    TIMEPOINTS.forEach((lbl, i) => {
      const x = xAt(i);
      html += `<text x="${x}" y="${H - 14}" text-anchor="middle" font-size="11.5" fill="#3a3f4a" font-weight="600">${lbl}</text>`;
    });

    // CK area + polyline
    const ckPts = data.ck.map((v, i) => `${xAt(i)},${yCk(v)}`).join(" ");
    const ckArea = `${padL},${padT + plotH} ${ckPts} ${W - padR},${padT + plotH}`;
    html += `<polygon points="${ckArea}" fill="rgba(139,30,46,0.08)"/>`;
    html += `<polyline points="${ckPts}" fill="none" stroke="#8b1e2e" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`;

    // Cortisol polyline
    const cortPts = data.cortisol.map((v, i) => `${xAt(i)},${yCort(v)}`).join(" ");
    html += `<polyline points="${cortPts}" fill="none" stroke="#c95b4e" stroke-width="2.5" stroke-dasharray="6,4" stroke-linejoin="round" stroke-linecap="round"/>`;

    // Data points & callout labels
    data.ck.forEach((v, i) => {
      const x = xAt(i);
      const y = yCk(v);
      html += `<circle cx="${x}" cy="${y}" r="4.8" fill="#ffffff" stroke="#8b1e2e" stroke-width="2.5"/>`;
      html += `<text x="${x}" y="${y - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8b1e2e">${v}</text>`;
    });

    data.cortisol.forEach((v, i) => {
      const x = xAt(i);
      const y = yCort(v);
      html += `<rect x="${x - 3.8}" y="${y - 3.8}" width="7.6" height="7.6" rx="1.5" fill="#ffffff" stroke="#c95b4e" stroke-width="2.2"/>`;
      html += `<text x="${x}" y="${y + 16}" text-anchor="middle" font-size="10" font-weight="600" fill="#c95b4e">${v.toFixed(1).replace(".", ",")}</text>`;
    });

    svg.innerHTML = html;

    // Update diagnosis sidebar
    const badge = document.getElementById("diag-badge");
    badge.className = "status-badge " + data.statusClass;
    badge.textContent = data.statusText;
    document.getElementById("diag-title").textContent = data.title;
    document.getElementById("diag-summary").textContent = data.summary;
    document.getElementById("kpi-peak-ck").textContent = data.peakCk;
    document.getElementById("kpi-ck72").textContent = data.ck72;
    document.getElementById("kpi-cort72").textContent = data.cortisol72;
    document.getElementById("diag-rec-text").textContent = data.rec;
  }

  document.querySelectorAll(".tab-btn[data-profile]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn[data-profile]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeProfile = btn.dataset.profile;
      renderRecoveryChart();
    });
  });

  const cycleSelect = document.getElementById("cycle-select");
  if (cycleSelect) {
    cycleSelect.addEventListener("change", (e) => {
      activeCycle = e.target.value;
      renderRecoveryChart();
    });
  }

  // ------------------------------------------------------------------------
  // 2. Club Budget Calculator (exact prices from Plan Económico-Financiero)
  // ------------------------------------------------------------------------
  const playersInput = document.getElementById("calc-players");
  const matchesInput = document.getElementById("calc-matches");
  const reportsCheck = document.getElementById("calc-reports");
  const advisoryCheck = document.getElementById("calc-advisory");

  function fmtEur(n) {
    return n.toLocaleString("es-ES", { maximumFractionDigits: 0 }) + " €";
  }

  function updateCalc() {
    if (!playersInput || !matchesInput) return;
    const players = Number(playersInput.value);
    const matches = Number(matchesInput.value);
    const withReports = reportsCheck.checked;
    const withAdvisory = advisoryCheck.checked;

    document.getElementById("out-players").textContent = `${players} jugadores`;
    document.getElementById("out-matches").textContent = `${matches} partidos/mes`;

    // Pricing: Seguimiento post-partido 160 €/jugador/partido, Informes 100 €/jugador/mes, Asesoramiento 2 sesiones x 150 €
    const postMatchCost = players * matches * 160;
    const reportsCost = withReports ? players * 100 : 0;
    const advisoryCost = withAdvisory ? 2 * 150 : 0;

    const subtotal = postMatchCost + reportsCost + advisoryCost;
    const iva = Math.round(subtotal * 0.21);
    const total = subtotal + iva;

    document.getElementById("calc-sub").textContent = fmtEur(subtotal);
    document.getElementById("calc-iva").textContent = fmtEur(iva);
    document.getElementById("calc-total").textContent = fmtEur(total);
  }

  [playersInput, matchesInput, reportsCheck, advisoryCheck].forEach((el) => {
    if (el) el.addEventListener("input", updateCalc);
  });

  // ------------------------------------------------------------------------
  // 3. Mobile Nav & Contact Form
  // ------------------------------------------------------------------------
  const menuBtn = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  const pilotForm = document.getElementById("pilot-form");
  const formSuccess = document.getElementById("form-success");
  if (pilotForm && formSuccess) {
    pilotForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const club = document.getElementById("f-club").value.trim() || "tu club";
      const name = document.getElementById("f-name").value.trim() || "gracias";
      formSuccess.textContent = `Solicitud recibida para ${club}. ${name}, Marina Martínez (Dirección Comercial) se pondrá en contacto en menos de 24 h laborables desde info@biomarkerfrequency.es.`;
      formSuccess.classList.add("visible");
      pilotForm.reset();
    });
  }

  // Initial render
  renderRecoveryChart();
  updateCalc();
})();
