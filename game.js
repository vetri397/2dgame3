(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 520;
  const ANCHOR_X = 328;
  const PIXELS_PER_MM = 10;
  const MIN_JAW = 6;
  const MAX_JAW = 29;
  const MAX_MISTAKES = 3;
  const LEVELS = [
    { nominal: 18, tolerance: 0.5, accuracy: 0.32, quota: 6, seconds: 75, hazardInterval: 13 },
    { nominal: 20, tolerance: 0.4, accuracy: 0.27, quota: 7, seconds: 72, hazardInterval: 11.5 },
    { nominal: 22, tolerance: 0.35, accuracy: 0.23, quota: 8, seconds: 68, hazardInterval: 10.5 },
    { nominal: 24, tolerance: 0.3, accuracy: 0.2, quota: 9, seconds: 64, hazardInterval: 9.5 },
    { nominal: 26, tolerance: 0.25, accuracy: 0.17, quota: 10, seconds: 60, hazardInterval: 8.5 }
  ];

  const $ = (selector) => document.querySelector(selector);
  const canvas = $("#gameCanvas");
  const ctx = canvas.getContext("2d");
  const ui = {
    level: $("#levelValue"),
    progress: $("#levelProgress"),
    timer: $("#timerValue"),
    score: $("#scoreValue"),
    parts: $("#partsValue"),
    strikes: $("#strikesValue"),
    range: $("#specRange"),
    nominal: $("#nominalValue"),
    tolerance: $("#toleranceValue"),
    reading: $("#readingValue"),
    readingState: $("#readingState"),
    hint: $("#measurementHint"),
    jaw: $("#jawValue"),
    overlay: $("#gameOverlay"),
    overlayKicker: $("#overlayKicker"),
    overlayTitle: $("#overlayTitle"),
    overlayMessage: $("#overlayMessage"),
    overlayButton: $("#overlayButton"),
    measure: $("#measureButton"),
    accept: $("#acceptButton"),
    reject: $("#rejectButton"),
    wipe: $("#wipeButton"),
    hazard: $("#hazardStatus"),
    hazardIcon: $("#hazardIcon"),
    hazardTitle: $("#hazardTitle"),
    hazardMessage: $("#hazardMessage"),
    hazardCountdown: $("#hazardCountdown")
  };

  const formatMm = (value) => Number(value).toFixed(1);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const roundedTenth = (value) => Math.round(value * 10) / 10;

  class PartFactory {
    static create(level) {
      const isWithinSpec = Math.random() < 0.64;
      const direction = Math.random() < 0.5 ? -1 : 1;
      const offset = isWithinSpec
        ? randomBetween(0.04, level.tolerance * 0.62)
        : randomBetween(level.tolerance + 0.38, level.tolerance + 1.2);
      return {
        width: roundedTenth(level.nominal + direction * offset),
        serial: Math.floor(randomBetween(1042, 9891)),
        withinSpec: isWithinSpec
      };
    }
  }

  class Caliper {
    constructor() {
      this.gap = 18;
      this.measured = false;
      this.reading = null;
    }

    adjust(amount) {
      if (this.measured) return;
      this.gap = roundedTenth(clamp(this.gap + amount, MIN_JAW, MAX_JAW));
    }

    setGap(value) {
      if (this.measured) return;
      this.gap = roundedTenth(clamp(value, MIN_JAW, MAX_JAW));
    }

    measure() {
      if (this.measured) return;
      this.measured = true;
      this.reading = roundedTenth(this.gap);
    }

    release() {
      this.measured = false;
      this.reading = null;
    }
  }

  class ForgeGame {
    constructor() {
      this.caliper = new Caliper();
      this.levelIndex = 0;
      this.level = LEVELS[0];
      this.status = "ready";
      this.score = 0;
      this.goodParts = 0;
      this.mistakes = 0;
      this.combo = 0;
      this.part = PartFactory.create(this.level);
      this.elapsed = 0;
      this.remaining = this.level.seconds;
      this.hazard = null;
      this.nextHazardAt = 8;
      this.hazardNumber = 0;
      this.fogUntil = 0;
      this.draftNudgeAt = 0;
      this.lastFrame = 0;
      this.draggingJaw = false;
      this.flash = null;
      this.particles = Array.from({ length: 42 }, () => this.makeEmber());
      this.resizeCanvas();
      this.bindEvents();
      this.refreshUI();
      requestAnimationFrame((time) => this.frame(time));
    }

    makeEmber() {
      return {
        x: randomBetween(25, WIDTH - 20),
        y: randomBetween(30, 245),
        size: randomBetween(0.7, 2.2),
        speed: randomBetween(5, 19),
        phase: randomBetween(0, Math.PI * 2)
      };
    }

    resizeCanvas() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = WIDTH * ratio;
      canvas.height = HEIGHT * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    bindEvents() {
      window.addEventListener("resize", () => this.resizeCanvas());
      $("#overlayButton").addEventListener("click", () => this.handleOverlay());
      $("#restartButton").addEventListener("click", () => this.restart());
      $("#measureButton").addEventListener("click", () => this.measure());
      $("#acceptButton").addEventListener("click", () => this.sort(true));
      $("#rejectButton").addEventListener("click", () => this.sort(false));
      $("#wipeButton").addEventListener("click", () => this.wipeGlass());

      document.querySelectorAll("[data-adjust]").forEach((button) => {
        button.addEventListener("click", () => {
          this.caliper.adjust(Number(button.dataset.adjust));
          this.refreshUI();
        });
      });

      canvas.addEventListener("pointerdown", (event) => {
        if (this.status !== "playing" || this.caliper.measured) return;
        const point = this.canvasPoint(event);
        const jawX = ANCHOR_X + this.caliper.gap * PIXELS_PER_MM + 5;
        if (Math.abs(point.x - jawX) < 37 && point.y > 156 && point.y < 410) {
          this.draggingJaw = true;
          canvas.setPointerCapture(event.pointerId);
          this.caliper.setGap((point.x - ANCHOR_X - 5) / PIXELS_PER_MM);
          this.refreshUI();
        }
      });
      canvas.addEventListener("pointermove", (event) => {
        if (!this.draggingJaw) return;
        const point = this.canvasPoint(event);
        this.caliper.setGap((point.x - ANCHOR_X - 5) / PIXELS_PER_MM);
        this.refreshUI();
      });
      canvas.addEventListener("pointerup", () => { this.draggingJaw = false; });
      canvas.addEventListener("pointercancel", () => { this.draggingJaw = false; });

      window.addEventListener("keydown", (event) => {
        const target = event.target;
        if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
        const key = event.key.toLowerCase();
        if (["arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (key === "r") this.restart();
        if (key === " " || key === "enter") this.measure();
        if (key === "a") this.sort(true);
        if (key === "d") this.sort(false);
        if (key === "w") this.wipeGlass();
        if (key === "arrowleft") this.caliper.adjust(event.shiftKey ? -0.5 : -0.1);
        if (key === "arrowright") this.caliper.adjust(event.shiftKey ? 0.5 : 0.1);
        this.refreshUI();
      });
    }

    canvasPoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * WIDTH / rect.width,
        y: (event.clientY - rect.top) * HEIGHT / rect.height
      };
    }

    handleOverlay() {
      if (this.status === "ready") {
        this.status = "playing";
        ui.overlay.classList.add("hidden");
        this.refreshUI();
      } else if (this.status === "levelClear") {
        this.startLevel(this.levelIndex + 1);
      } else if (this.status === "gameOver" || this.status === "gameWon") {
        this.restart();
      }
    }

    restart() {
      this.levelIndex = 0;
      this.level = LEVELS[0];
      this.score = 0;
      this.goodParts = 0;
      this.mistakes = 0;
      this.combo = 0;
      this.status = "playing";
      this.resetLevel();
      ui.overlay.classList.add("hidden");
      this.refreshUI();
    }

    resetLevel() {
      this.level = LEVELS[this.levelIndex];
      this.elapsed = 0;
      this.remaining = this.level.seconds;
      this.hazard = null;
      this.nextHazardAt = 8;
      this.hazardNumber = 0;
      this.fogUntil = 0;
      this.draftNudgeAt = 0;
      this.caliper.gap = this.level.nominal;
      this.caliper.release();
      this.part = PartFactory.create(this.level);
      this.flash = null;
    }

    startLevel(index) {
      this.levelIndex = index;
      this.goodParts = 0;
      this.mistakes = 0;
      this.combo = 0;
      this.resetLevel();
      this.status = "playing";
      ui.overlay.classList.add("hidden");
      this.refreshUI();
    }

    measure() {
      if (this.status !== "playing" || this.caliper.measured) return;
      if (this.elapsed < this.fogUntil) {
        this.flash = { text: "WIPE THE GLASS FIRST", color: "#91c5c6", until: this.elapsed + 1.4 };
        return;
      }
      this.caliper.measure();
      const accurate = Math.abs(this.caliper.reading - this.part.width) <= this.level.accuracy;
      const insideSpec = Math.abs(this.caliper.reading - this.level.nominal) <= this.level.tolerance;
      this.caliper.lastAccurate = accurate;
      this.caliper.lastInsideSpec = insideSpec;
      this.refreshUI();
    }

    sort(accept) {
      if (this.status !== "playing" || !this.caliper.measured) return;
      const correctDecision = accept === this.part.withinSpec;
      const accurateMeasurement = this.caliper.lastAccurate;
      if (correctDecision && accurateMeasurement) {
        this.combo += 1;
        const points = 100 + Math.min(this.combo - 1, 10) * 15;
        this.score += points;
        this.goodParts += 1;
        this.flash = { text: `ON SPEC  +${points}`, color: "#b5c486", until: this.elapsed + 1.1 };
        if (this.goodParts >= this.level.quota) {
          this.status = "levelClear";
          this.showOverlay();
        } else {
          this.nextPart();
        }
      } else {
        this.mistakes += 1;
        this.combo = 0;
        this.flash = {
          text: correctDecision ? "RECHECK THE JAW CONTACT" : "MIS-SORT — CHECK THE SPEC",
          color: "#e58365",
          until: this.elapsed + 1.5
        };
        if (this.mistakes >= MAX_MISTAKES) {
          this.status = "gameOver";
          this.showOverlay();
        } else {
          this.nextPart();
        }
      }
      this.refreshUI();
    }

    nextPart() {
      this.part = PartFactory.create(this.level);
      this.caliper.release();
      this.caliper.gap = this.level.nominal;
    }

    wipeGlass() {
      if (this.status !== "playing" || this.elapsed >= this.fogUntil) return;
      this.fogUntil = this.elapsed;
      this.flash = { text: "GLASS CLEARED", color: "#91c5c6", until: this.elapsed + 0.9 };
      this.refreshUI();
    }

    updateHazards(dt) {
      if (!this.hazard && this.elapsed >= this.nextHazardAt - 2.4) {
        this.hazardNumber += 1;
        this.hazard = {
          kind: this.hazardNumber % 2 === 0 ? "water" : "draft",
          startsAt: this.nextHazardAt,
          endsAt: this.nextHazardAt + 2.8,
          fogged: false
        };
      }

      if (!this.hazard) return;
      if (this.hazard.kind === "draft" && this.elapsed >= this.hazard.startsAt && this.elapsed >= this.draftNudgeAt) {
        if (!this.caliper.measured) this.caliper.adjust(randomBetween(-0.2, 0.2));
        this.draftNudgeAt = this.elapsed + 0.42;
      }
      if (this.hazard.kind === "water" && this.elapsed >= this.hazard.startsAt && !this.hazard.fogged) {
        this.fogUntil = Math.max(this.fogUntil, this.hazard.endsAt);
        this.hazard.fogged = true;
      }
      if (this.elapsed >= this.hazard.endsAt) {
        this.hazard = null;
        this.nextHazardAt = this.elapsed + this.level.hazardInterval + randomBetween(0, 2.5);
      }
    }

    frame(timestamp) {
      const dt = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, 0.05) : 0;
      this.lastFrame = timestamp;
      if (this.status === "playing") {
        this.elapsed += dt;
        this.remaining = Math.max(0, this.remaining - dt);
        this.updateHazards(dt);
        if (this.remaining <= 0) {
          this.status = "gameOver";
          this.showOverlay();
        }
        this.refreshUI();
      }
      this.draw(timestamp / 1000);
      requestAnimationFrame((time) => this.frame(time));
    }

    showOverlay() {
      ui.overlay.classList.remove("hidden");
      if (this.status === "levelClear") {
        const finalLevel = this.levelIndex === LEVELS.length - 1;
        if (finalLevel) {
          this.status = "gameWon";
          ui.overlayKicker.textContent = "ALL FIVE SHIFTS COMPLETE";
          ui.overlayTitle.innerHTML = "MASTER OF THE<br><em>HEARTH</em>";
          ui.overlayMessage.textContent = `Every casting cleared the line. Your final score is ${this.score.toLocaleString()}. The caliper rests.`;
          ui.overlayButton.innerHTML = 'RUN IT AGAIN <span aria-hidden="true">↻</span>';
        } else {
          ui.overlayKicker.textContent = `SHIFT ${String(this.levelIndex + 1).padStart(2, "0")} COMPLETE`;
          ui.overlayTitle.innerHTML = "GOOD WORK.<br><em>NEXT SHIFT.</em>";
          ui.overlayMessage.textContent = `${this.goodParts} castings on spec. The next batch is tighter and the hearth is less forgiving.`;
          ui.overlayButton.innerHTML = 'NEXT SHIFT <span aria-hidden="true">→</span>';
        }
      } else if (this.status === "gameOver") {
        ui.overlayKicker.textContent = this.remaining <= 0 ? "SHIFT TIME EXPIRED" : "QUALITY CONTROL FAILED";
        ui.overlayTitle.innerHTML = this.remaining <= 0 ? "THE LINE<br><em>WENT COLD.</em>" : "TOO MUCH<br><em>SCRAP.</em>";
        ui.overlayMessage.textContent = `The foundry has stopped. Final score: ${this.score.toLocaleString()}. Reset and earn your place back on the line.`;
        ui.overlayButton.innerHTML = 'RESTART RUN <span aria-hidden="true">↻</span>';
      }
    }

    refreshUI() {
      const levelNumber = this.levelIndex + 1;
      const low = this.remaining <= 12 && this.status === "playing";
      ui.level.innerHTML = `${String(levelNumber).padStart(2, "0")} <span>/ 05</span>`;
      ui.progress.innerHTML = LEVELS.map((_, index) => `<span class="${index < levelNumber ? "done" : ""}"></span>`).join("");
      ui.timer.textContent = this.formatTime(this.remaining);
      ui.timer.parentElement.classList.toggle("time-low", low);
      ui.score.textContent = String(this.score).padStart(6, "0");
      ui.parts.innerHTML = `${String(this.goodParts).padStart(2, "0")} <span>/ ${String(this.level.quota).padStart(2, "0")}</span>`;
      ui.strikes.textContent = Array.from({ length: MAX_MISTAKES }, (_, index) => index < MAX_MISTAKES - this.mistakes ? "●" : "○").join(" ");
      ui.strikes.setAttribute("aria-label", `${MAX_MISTAKES - this.mistakes} mistakes remaining`);
      ui.range.textContent = `${formatMm(this.level.nominal - this.level.tolerance)} — ${formatMm(this.level.nominal + this.level.tolerance)}`;
      ui.nominal.textContent = `${formatMm(this.level.nominal)} mm`;
      ui.tolerance.textContent = `±${formatMm(this.level.tolerance)} mm`;
      ui.jaw.textContent = `${formatMm(this.caliper.gap)} mm`;
      ui.measure.disabled = this.status !== "playing" || this.caliper.measured;
      ui.accept.disabled = this.status !== "playing" || !this.caliper.measured;
      ui.reject.disabled = this.status !== "playing" || !this.caliper.measured;
      ui.wipe.disabled = this.status !== "playing" || this.elapsed >= this.fogUntil;

      if (this.caliper.measured) {
        ui.reading.innerHTML = `${formatMm(this.caliper.reading)}<small> mm</small>`;
        ui.readingState.textContent = this.caliper.lastInsideSpec ? "IN TOLERANCE" : "OUT OF SPEC";
        ui.readingState.className = `reading-state ${this.caliper.lastInsideSpec ? "in-spec" : "out-spec"}`;
        ui.hint.textContent = this.caliper.lastAccurate
          ? "Reading locked. Sort this casting."
          : "Jaw contact is off. Sort carefully or recheck next time.";
      } else {
        ui.reading.innerHTML = "—<small> mm</small>";
        ui.readingState.textContent = "AWAITING";
        ui.readingState.className = "reading-state";
        ui.hint.textContent = this.elapsed < this.fogUntil
          ? "Glass is wet. Wipe it clear to read the scale."
          : "Set the jaws to touch both edges.";
      }
      this.refreshHazard();
    }

    refreshHazard() {
      ui.hazard.className = "hazard-status";
      if (!this.hazard) {
        ui.hazardIcon.textContent = "⌁";
        ui.hazardTitle.textContent = "CALM AIR";
        ui.hazardMessage.textContent = "Keep an eye on the coals.";
        ui.hazardCountdown.textContent = this.status === "playing" ? `${Math.max(0, Math.ceil(this.nextHazardAt - this.elapsed - 2.4))}s` : "—";
        return;
      }
      const active = this.elapsed >= this.hazard.startsAt;
      const kind = this.hazard.kind;
      ui.hazard.classList.add(active ? "active" : "warning", kind);
      if (kind === "water") {
        ui.hazardIcon.textContent = "≈";
        ui.hazardTitle.textContent = active ? "WATER ON THE GLASS" : "STEAM BUILDING";
        ui.hazardMessage.textContent = active ? "W will clear the blurred scale." : "A splash is about to fog your scale.";
      } else {
        ui.hazardIcon.textContent = "↗";
        ui.hazardTitle.textContent = active ? "CHARCOAL DRAFT" : "DRAFT APPROACHING";
        ui.hazardMessage.textContent = active ? "The moving jaw is being nudged." : "Secure your reading; hot air is shifting.";
      }
      ui.hazardCountdown.textContent = `${Math.max(0, Math.ceil((active ? this.hazard.endsAt : this.hazard.startsAt) - this.elapsed))}s`;
    }

    formatTime(seconds) {
      const wholeSeconds = Math.ceil(seconds);
      return `${String(Math.floor(wholeSeconds / 60)).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
    }

    draw(time) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      this.drawBackground(time);
      this.drawFurnace();
      this.drawSceneLabels();
      this.drawPart(time);
      this.drawCaliper();
      this.drawStatus(time);
      if (this.elapsed < this.fogUntil && this.status === "playing") this.drawWaterFog(time);
    }

    drawBackground(time) {
      const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      gradient.addColorStop(0, "#272a27");
      gradient.addColorStop(0.64, "#1c201e");
      gradient.addColorStop(1, "#171918");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = "#242724";
      ctx.fillRect(0, 0, WIDTH, 73);
      ctx.strokeStyle = "rgba(201, 191, 157, .035)";
      ctx.lineWidth = 1;
      for (let x = 20; x < WIDTH; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 74);
        ctx.lineTo(x, 300);
        ctx.stroke();
      }
      for (let y = 90; y < 300; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }

      this.particles.forEach((ember) => {
        ember.y -= ember.speed * 0.018;
        ember.phase += 0.025;
        if (ember.y < 45) {
          ember.y = randomBetween(220, 360);
          ember.x = randomBetween(25, WIDTH - 20);
        }
        ctx.globalAlpha = 0.2 + (Math.sin(time * 2.5 + ember.phase) + 1) * 0.18;
        ctx.fillStyle = ember.size > 1.5 ? "#ff974d" : "#df7040";
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      const furnaceGlow = ctx.createRadialGradient(800, 170, 2, 800, 170, 300);
      furnaceGlow.addColorStop(0, "rgba(199, 86, 38, .20)");
      furnaceGlow.addColorStop(1, "rgba(199, 86, 38, 0)");
      ctx.fillStyle = furnaceGlow;
      ctx.fillRect(500, 60, 460, 340);
      ctx.fillStyle = "#181b19";
      ctx.fillRect(0, 410, WIDTH, 110);
    }

    drawFurnace() {
      ctx.fillStyle = "#302b25";
      ctx.fillRect(731, 76, 195, 220);
      ctx.fillStyle = "#201f1b";
      ctx.fillRect(745, 90, 167, 193);
      ctx.strokeStyle = "#554335";
      ctx.lineWidth = 4;
      ctx.strokeRect(738, 83, 181, 207);
      const fire = ctx.createRadialGradient(830, 226, 4, 830, 226, 82);
      fire.addColorStop(0, "rgba(255, 164, 71, .8)");
      fire.addColorStop(0.36, "rgba(223, 91, 38, .48)");
      fire.addColorStop(1, "rgba(114, 43, 26, 0)");
      ctx.fillStyle = fire;
      ctx.fillRect(747, 139, 163, 140);
      ctx.fillStyle = "#171816";
      ctx.beginPath();
      ctx.moveTo(765, 257);
      ctx.lineTo(780, 220);
      ctx.lineTo(801, 249);
      ctx.lineTo(818, 208);
      ctx.lineTo(845, 252);
      ctx.lineTo(866, 217);
      ctx.lineTo(898, 260);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#574131";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(765, 286);
      ctx.lineTo(901, 286);
      ctx.stroke();
      ctx.fillStyle = "#797064";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.fillText("CINDER HEARTH", 778, 112);
      ctx.fillStyle = "#bc6741";
      ctx.fillText("1100°", 840, 130);
      ctx.fillStyle = "#353631";
      ctx.fillRect(770, 298, 112, 7);
      ctx.fillStyle = "#b95c34";
      ctx.fillRect(770, 298, 69, 7);
    }

    drawSceneLabels() {
      ctx.fillStyle = "#929187";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.fillText("MEASURE & SORT", 31, 33);
      ctx.fillStyle = "#5f625b";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(`BATCH 0${this.levelIndex + 1}  /  ${String(this.part.serial).padStart(4, "0")}`, 31, 51);
      ctx.fillStyle = "#8c8d80";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.fillText("SPEC", 34, 111);
      ctx.fillStyle = "#e7d6ba";
      ctx.font = "16px 'DM Mono', monospace";
      ctx.fillText(`${formatMm(this.level.nominal)} ± ${formatMm(this.level.tolerance)} mm`, 34, 137);
      ctx.fillStyle = "#62665d";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText("NOMINAL     TOLERANCE", 34, 153);

      ctx.strokeStyle = "rgba(217, 201, 158, .17)";
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(ANCHOR_X, 188);
      ctx.lineTo(ANCHOR_X, 371);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#6e7167";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText("ACCEPT", 34, 343);
      ctx.fillStyle = "#a3ad80";
      ctx.fillRect(80, 337, 82, 2);
      ctx.fillStyle = "#6e7167";
      ctx.fillText("REJECT", 34, 358);
      ctx.fillStyle = "#bf6a53";
      ctx.fillRect(80, 352, 82, 2);
    }

    drawPart(time) {
      const actualWidth = this.part.width * PIXELS_PER_MM;
      const x = ANCHOR_X;
      const y = 299;
      const breath = Math.sin(time * 4) * 0.025 + 0.975;
      const metal = ctx.createLinearGradient(x, y, x + actualWidth, y + 66);
      metal.addColorStop(0, "#737871");
      metal.addColorStop(0.12, "#abb0a8");
      metal.addColorStop(0.37, "#5e6561");
      metal.addColorStop(0.63, "#858984");
      metal.addColorStop(1, "#464d4b");
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 1);
      ctx.lineTo(x + actualWidth - 8, y + 1);
      ctx.lineTo(x + actualWidth, y + 9);
      ctx.lineTo(x + actualWidth - 3, y + 59);
      ctx.lineTo(x + actualWidth - 10, y + 67);
      ctx.lineTo(x + 5, y + 67);
      ctx.lineTo(x, y + 59);
      ctx.lineTo(x, y + 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(224, 225, 214, .42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 3);
      ctx.lineTo(x + actualWidth - 10, y + 3);
      ctx.stroke();
      ctx.strokeStyle = "rgba(25, 28, 27, .7)";
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 11);
      ctx.lineTo(x + 9, y + 56);
      ctx.moveTo(x + actualWidth - 10, y + 11);
      ctx.lineTo(x + actualWidth - 10, y + 55);
      ctx.stroke();
      ctx.fillStyle = "rgba(30, 34, 32, .55)";
      ctx.font = "9px 'DM Mono', monospace";
      const stamp = `CH-${this.part.serial}`;
      ctx.fillText(stamp, x + Math.max(18, actualWidth / 2 - 24), y + 39);
      ctx.fillStyle = `rgba(255, 153, 74, ${breath * 0.65})`;
      ctx.fillRect(x + 15, y + 61, Math.max(0, actualWidth - 30), 2);

      ctx.strokeStyle = "rgba(228, 219, 188, .48)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 277);
      ctx.lineTo(x + actualWidth, 277);
      ctx.moveTo(x, 273);
      ctx.lineTo(x, 282);
      ctx.moveTo(x + actualWidth, 273);
      ctx.lineTo(x + actualWidth, 282);
      ctx.stroke();
      ctx.fillStyle = "#aaa895";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("CASTING", x + actualWidth / 2, 268);
      ctx.textAlign = "left";
    }

    drawCaliper() {
      const movingX = ANCHOR_X + this.caliper.gap * PIXELS_PER_MM;
      const jawY = 218;
      const baseY = 384;
      const endX = ANCHOR_X + MAX_JAW * PIXELS_PER_MM + 55;
      ctx.fillStyle = "#292d2c";
      ctx.fillRect(ANCHOR_X - 20, baseY, endX - ANCHOR_X + 40, 13);
      const rail = ctx.createLinearGradient(0, baseY, 0, baseY + 13);
      rail.addColorStop(0, "#858981");
      rail.addColorStop(0.3, "#4e5552");
      rail.addColorStop(1, "#252927");
      ctx.fillStyle = rail;
      ctx.fillRect(ANCHOR_X - 16, baseY, endX - ANCHOR_X + 32, 9);
      ctx.fillStyle = "#282c2a";
      ctx.fillRect(ANCHOR_X - 4, 370, movingX - ANCHOR_X + 22, 16);
      ctx.fillStyle = "#a9ada3";
      ctx.fillRect(ANCHOR_X - 1, 382, movingX - ANCHOR_X + 19, 3);

      ctx.strokeStyle = "#bab9a9";
      ctx.lineWidth = 1;
      for (let mm = 0; mm <= MAX_JAW; mm += 1) {
        const x = ANCHOR_X + mm * PIXELS_PER_MM;
        ctx.beginPath();
        ctx.moveTo(x, 384);
        ctx.lineTo(x, mm % 5 === 0 ? 371 : 377);
        ctx.stroke();
        if (mm % 5 === 0) {
          ctx.fillStyle = "#c5c0ae";
          ctx.font = "8px 'DM Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(String(mm), x, 367);
        }
      }
      ctx.textAlign = "left";

      this.drawJaw(ANCHOR_X, jawY, false, "FIXED");
      this.drawJaw(movingX, jawY, true, "MOVE");
      const jawGap = this.caliper.gap - this.part.width;
      const contact = Math.abs(jawGap) <= this.level.accuracy;
      ctx.fillStyle = contact ? "#a4b67b" : "#d5885e";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.caliper.measured ? "LOCKED" : contact ? "CONTACT" : jawGap > 0 ? "GAP" : "PINCH", movingX, 205);
      ctx.textAlign = "left";

      const displayX = 695;
      ctx.fillStyle = "#303330";
      ctx.fillRect(displayX, 330, 116, 52);
      ctx.strokeStyle = "#5a5e54";
      ctx.strokeRect(displayX, 330, 116, 52);
      ctx.fillStyle = "#181d1b";
      ctx.fillRect(displayX + 6, 337, 104, 35);
      ctx.fillStyle = "#a5c59b";
      ctx.font = "17px 'DM Mono', monospace";
      ctx.textAlign = "right";
      ctx.fillText(this.elapsed < this.fogUntil ? "----" : `${formatMm(this.caliper.reading ?? this.caliper.gap)}`, displayX + 101, 361);
      ctx.textAlign = "left";
      ctx.fillStyle = "#99a497";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.fillText("mm", displayX + 101, 369);
      ctx.fillStyle = "#6d7368";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.fillText("VERNIER / Mk. IV", displayX + 7, 326);
    }

    drawJaw(x, y, moving, label) {
      const color = moving ? "#c27b4f" : "#9ca197";
      const shadow = moving ? "#704d38" : "#59605a";
      const jawLeft = moving ? x : x - 10;
      ctx.fillStyle = shadow;
      ctx.fillRect(jawLeft + 2, y + 12, 12, 155);
      ctx.fillStyle = color;
      ctx.fillRect(jawLeft, y, 10, 161);
      ctx.fillStyle = moving ? "#e1a071" : "#c3c6b8";
      ctx.fillRect(jawLeft, y, 10, 5);
      ctx.fillStyle = "#464b47";
      ctx.fillRect(jawLeft - 3, y + 157, 21, 12);
      ctx.fillStyle = "#b7b8ab";
      ctx.fillRect(jawLeft - 3, y + 157, 21, 3);
      ctx.strokeStyle = "#e0d6bf";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.lineTo(x, y + 18);
      ctx.stroke();
      ctx.fillStyle = "#777b72";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(label, moving ? x + 5 : x - 5, 410);
      ctx.textAlign = "left";
      if (moving) {
        ctx.fillStyle = "#d28a5d";
        ctx.beginPath();
        ctx.moveTo(x - 9, y - 5);
        ctx.lineTo(x + 19, y - 5);
        ctx.lineTo(x + 15, y + 3);
        ctx.lineTo(x - 5, y + 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawStatus(time) {
      if (this.hazard) {
        const warning = this.elapsed < this.hazard.startsAt;
        const color = this.hazard.kind === "water" ? "#8dc1c1" : "#e58a54";
        ctx.fillStyle = warning ? "rgba(25, 27, 24, .84)" : "rgba(25, 27, 24, .92)";
        ctx.fillRect(522, 91, 183, 41);
        ctx.strokeStyle = color;
        ctx.strokeRect(522, 91, 183, 41);
        ctx.fillStyle = color;
        ctx.font = "8px 'DM Mono', monospace";
        ctx.fillText(warning ? "HAZARD INCOMING" : this.hazard.kind === "water" ? "WATER ON GLASS" : "CHARCOAL DRAFT", 534, 106);
        ctx.fillStyle = "#aaa99d";
        ctx.fillText(warning ? "PREPARE YOUR MEASURE" : this.hazard.kind === "water" ? "[W] WIPE SCALE" : "HOLD THE MOVING JAW", 534, 121);
      }
      if (this.flash && this.elapsed < this.flash.until) {
        const alpha = clamp((this.flash.until - this.elapsed) * 2, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(20, 23, 21, .9)";
        ctx.fillRect(314, 444, 332, 42);
        ctx.strokeStyle = this.flash.color;
        ctx.strokeRect(314, 444, 332, 42);
        ctx.fillStyle = this.flash.color;
        ctx.font = "11px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(this.flash.text, 480, 470);
        ctx.textAlign = "left";
        ctx.globalAlpha = 1;
      }
      if (this.draggingJaw) {
        ctx.fillStyle = "rgba(234, 224, 203, .67)";
        ctx.font = "8px 'DM Mono', monospace";
        ctx.fillText("DRAG TO SET WIDTH", 36, 468);
      }
    }

    drawWaterFog(time) {
      const alpha = 0.13 + (Math.sin(time * 5) + 1) * 0.035;
      ctx.fillStyle = `rgba(142, 194, 194, ${alpha})`;
      ctx.fillRect(675, 322, 158, 66);
      ctx.fillStyle = "rgba(222, 241, 238, .62)";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("WIPE GLASS  [W]", 754, 400);
      ctx.textAlign = "left";
    }
  }

  new ForgeGame();
})();
