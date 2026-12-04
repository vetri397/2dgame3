(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 520;
  const ANCHOR_X = 328;
  const PIXELS_PER_MM = 11;
  const MIN_JAW = 6;
  const MAX_JAW = 29;
  const MAX_SCALE_MM = MAX_JAW + 9;
  const PART_START_MM = 7;
  const MAX_MISTAKES = 3;
  const SORTING_DURATION = 0.65;
  const RATING_THRESHOLDS = [
    { silver: 0.52, gold: 0.72, perfect: 0.94 },
    { silver: 0.57, gold: 0.77, perfect: 0.96 },
    { silver: 0.62, gold: 0.82, perfect: 0.98 },
    { silver: 0.67, gold: 0.87, perfect: 0.99 },
    { silver: 0.72, gold: 0.92, perfect: 1 }
  ];
  const SORTING_ZONES = {
    accepted: { x: 24, y: 402, width: 164, height: 48, label: "ACCEPTED PARTS", color: "#939589" },
    rejected: { x: 772, y: 402, width: 164, height: 48, label: "REJECTED PARTS", color: "#939589" }
  };
  const SORTING_ZONE_IDS = ["accepted", "rejected"];
  const CALIPER_NODES = ["a", "b", "c", "d"];
  const UNLOCK_STORAGE_KEY = "cinderHearthUnlockedLevel";
  const LEVEL_RECORDS_STORAGE_KEY = "cinderHearthLevelRecords";
  const PART_CONVEYOR = { x: 192, y: 420, width: 576, height: 34 };
  const PART_PALETTES = {
    rod: ["#666c68", "#c3c4b8", "#68706c", "#93968b", "#4b514f"],
    plate: ["#737871", "#abb0a8", "#5e6561", "#858984", "#464d4b"],
    bar: ["#644d3f", "#c38b5e", "#6a5a4c", "#9d7657", "#443e38"],
    strip: ["#53696a", "#b3c2b9", "#5d7777", "#9eafa7", "#3f5557"],
    irregular: ["#675f53", "#c0aa82", "#68675d", "#a18a69", "#49483f"]
  };
  const LEVELS = [
    {
      name: "THE BLACKSMITH APPRENTICE",
      difficulty: "EASY",
      tolerance: 0.5,
      accuracy: 0.4,
      quota: 4,
      seconds: 120,
      hazards: false,
      staticWorkshop: true,
      partTypes: ["rod", "strip"],
      waterBase: 18
    },
    {
      name: "QUENCHED FOUNDRY",
      difficulty: "HARD",
      tolerance: 0.22,
      accuracy: 0.12,
      quota: 8,
      seconds: 82,
      firstHazardAt: 6.5,
      hazardInterval: 7.5,
      waterBase: 48,
      waterSurge: 34,
      draftNudge: 0.32,
      draftInterval: 0.3,
      partEntryDuration: 0.42,
      multiNode: true,
      partTypes: ["plate", "bar", "irregular"]
    },
    {
      name: "HAMMER GALLERY",
      difficulty: "DEMANDING",
      tolerance: 0.35,
      accuracy: 0.23,
      quota: 8,
      seconds: 68,
      hazards: false,
      waterSurges: true,
      firstWaterSurgeAt: 10,
      waterInterval: 10,
      waterDuration: 4,
      waterBase: 39,
      waterSurge: 34
    },
    {
      name: "CHARCOAL DANGER",
      difficulty: "HARD",
      tolerance: 0.16,
      accuracy: 0.08,
      quota: 10,
      seconds: 54,
      firstHazardAt: 5.2,
      hazardInterval: 6.2,
      waterBase: 24,
      draftNudge: 0.38,
      draftInterval: 0.3,
      draftDuration: 3.2,
      charcoalDrafts: true,
      multiNode: true,
      partEntryDuration: 0.28,
      partTypes: ["plate", "bar", "irregular"]
    },
    {
      name: "FLOODED FOUNDRY",
      difficulty: "VERY HARD",
      tolerance: 0.04,
      accuracy: 0.035,
      quota: 2,
      seconds: 46,
      firstHazardAt: 7,
      hazardInterval: 4.8,
      draftNudge: 0.42,
      draftInterval: 0.25,
      draftDuration: 4.8,
      charcoalDrafts: true,
      multiNode: true,
      partEntryDuration: 0.2,
      partTypes: ["rod", "plate", "bar", "strip", "irregular"],
      objectives: [
        { type: "plate", tolerance: 0.06 },
        { type: "bar", tolerance: 0.04 }
      ],
      waterSurges: true,
      firstWaterSurgeAt: 10,
      waterInterval: 10,
      waterDuration: 4.5,
      waterBase: 62,
      waterSurge: 36
    }
  ];
  const TUTORIAL_INSTRUCTIONS = {
    nodeA: {
      step: "STEP 1 / 4",
      message: "This vernier caliper measures exact width with two independent jaws. Node A sets the left edge; move it right to the part by dragging, or press A then →."
    },
    nodeB: {
      step: "STEP 2 / 4",
      message: "Node B sets the right jaw. Move it left to the far edge by dragging, or press B then ←."
    },
    measure: {
      step: "STEP 3 / 4",
      message: "The span between A and B is the measured width. Align both tips, then press SPACE / MEASURE and compare the reading with the acceptable range."
    },
    sort: {
      step: "STEP 4 / 4",
      message: "ACCEPT a measured width inside the range; REJECT one outside it. Correctly sort all {quota} parts to complete this Easy shift."
    }
  };
  const INTERACTIVE_TUTORIAL_STEPS = [
    {
      title: "What is a vernier caliper?",
      instruction: "A vernier caliper measures a part's exact width. Its two jaws touch opposite edges; the sliding scale shows the distance between them."
    },
    {
      title: "What do Nodes A and B control?",
      instruction: "Node A positions the left jaw. Node B positions the right jaw. Select both handles below to see that they move independently."
    },
    {
      title: "Adjust the jaws",
      instruction: "Drag either handle, use its slider, or select A/B and press the arrow keys. Move both jaws to the sample part's edges."
    },
    {
      title: "Read the measurement",
      instruction: "The live span is the distance from Node A to Node B. Lock a reading to see the width in millimeters."
    },
    {
      title: "Understand tolerance",
      instruction: "Tolerance is the allowed range around a target. For 20.0 mm ±0.5 mm, widths from 19.5 to 20.5 mm are in range."
    },
    {
      title: "Accept an in-range part",
      instruction: "This sample is 20.3 mm, inside the 19.5–20.5 mm band. Choose ACCEPT to route it to the good-parts bin."
    },
    {
      title: "Reject an out-of-range part",
      instruction: "This sample is 20.8 mm, outside the allowed band. Choose REJECT. Finish this action to complete the tutorial."
    }
  ];
  const PART_TYPES = [
    { id: "rod", name: "SMALL IRON ROD", minimumTarget: 9, maximumTarget: 13 },
    { id: "plate", name: "METAL PLATE", minimumTarget: 14, maximumTarget: 20 },
    { id: "bar", name: "THICK STEEL BAR", minimumTarget: 21, maximumTarget: 26 },
    { id: "strip", name: "NARROW METAL STRIP", minimumTarget: 8, maximumTarget: 12 },
    { id: "irregular", name: "IRREGULAR COMPONENT", minimumTarget: 15, maximumTarget: 23 }
  ];
  const WORKSHOP_LAYOUTS = [
    {
      name: "OLD CINDERHALL",
      forge: { x: 745, y: 76, width: 184, height: 222 },
      bellows: { x: 71, y: 197, scale: 1 },
      anvil: { x: 163, y: 373, scale: 0.92 },
      rack: { x: 286, y: 177, width: 165 },
      console: { x: 600, y: 145 },
      gantry: { x: 458, y: 67, width: 250 },
      platformY: 416,
      channelY: 472,
      channels: [{ x: 0, width: 346 }, { x: 443, width: 517 }],
      feature: "hammer",
      featureX: 528
    },
    {
      name: "QUENCHED FOUNDRY",
      forge: { x: 727, y: 67, width: 202, height: 234 },
      bellows: { x: 74, y: 191, scale: 1.02 },
      anvil: { x: 158, y: 375, scale: 0.98 },
      rack: { x: 292, y: 183, width: 151 },
      console: { x: 591, y: 146 },
      gantry: { x: 426, y: 56, width: 276 },
      platformY: 411,
      channelY: 448,
      channels: [{ x: 0, width: 302 }, { x: 476, width: 484 }],
      feature: "pipes",
      featureX: 397
    },
    {
      name: "HAMMER GALLERY",
      forge: { x: 772, y: 79, width: 155, height: 213 },
      bellows: { x: 74, y: 211, scale: 0.93 },
      anvil: { x: 140, y: 378, scale: 1.08 },
      rack: { x: 280, y: 169, width: 211 },
      console: { x: 595, y: 148 },
      gantry: { x: 500, y: 59, width: 250 },
      platformY: 421,
      channelY: 482,
      channels: [{ x: 0, width: 960 }],
      feature: "press",
      featureX: 560
    },
    {
      name: "CHARCOAL DANGER",
      forge: { x: 704, y: 69, width: 211, height: 233 },
      bellows: { x: 83, y: 190, scale: 0.9 },
      anvil: { x: 174, y: 377, scale: 0.9 },
      rack: { x: 280, y: 190, width: 145 },
      console: { x: 570, y: 142 },
      gantry: { x: 425, y: 58, width: 250 },
      platformY: 410,
      channelY: 447,
      channels: [{ x: 0, width: 330 }, { x: 644, width: 316 }],
      feature: "draftGate",
      featureX: 483
    },
    {
      name: "FLOODED FOUNDRY",
      forge: { x: 743, y: 61, width: 187, height: 246 },
      bellows: { x: 59, y: 184, scale: 1.08 },
      anvil: { x: 189, y: 371, scale: 1.02 },
      rack: { x: 300, y: 185, width: 160 },
      console: { x: 584, y: 144 },
      gantry: { x: 465, y: 51, width: 260 },
      platformY: 402,
      channelY: 466,
      channels: [{ x: 0, width: 960 }],
      feature: "championshipControls",
      featureX: 486
    }
  ];

  const $ = (selector) => document.querySelector(selector);
  const canvas = $("#gameCanvas");
  const ctx = canvas.getContext("2d");
  const ui = {
    level: $("#levelValue"),
    levelName: $("#levelName"),
    progress: $("#levelProgress"),
    levelProgressBar: $("#levelProgressBar"),
    levelProgressLabel: $("#levelProgressLabel"),
    timer: $("#timerValue"),
    score: $("#scoreValue"),
    parts: $("#partsValue"),
    strikes: $("#strikesValue"),
    correctParts: $("#correctPartsValue"),
    incorrectParts: $("#incorrectPartsValue"),
    measurementAccuracy: $("#measurementAccuracyValue"),
    measurementAccuracyTrack: $("#measurementAccuracyTrack"),
    measurementAccuracyBar: $("#measurementAccuracyBar"),
    performanceRating: $("#performanceRatingValue"),
    currentLevelProgressTrack: $("#currentLevelProgressTrack"),
    partType: $("#partTypeValue"),
    partsRemaining: $("#partsRemainingCount"),
    partsRemainingBar: $("#partsRemainingBar"),
    partsCompletedBar: $("#partsCompletedBar"),
    timerBar: $("#timerBar"),
    levelProgress: $("#levelProgress"),
    range: $("#specRange"),
    targetWidth: $("#targetWidthValue"),
    minimumWidth: $("#minimumWidthValue"),
    maximumWidth: $("#maximumWidthValue"),
    tolerance: $("#toleranceValue"),
    secondarySpec: $("#secondarySpec"),
    secondaryRange: $("#secondaryRange"),
    secondaryTargetWidth: $("#secondaryTargetWidth"),
    secondaryTolerance: $("#secondaryTolerance"),
    toleranceTrack: $("#toleranceTrack"),
    toleranceSafeZone: $("#toleranceSafeZone"),
    toleranceMarker: $("#toleranceMarker"),
    caliperSpecStatus: $("#caliperSpecStatus"),
    reading: $("#readingValue"),
    readingState: $("#readingState"),
    measurementDifference: $("#measurementDifference"),
    hint: $("#measurementHint"),
    jaw: $("#jawValue"),
    nodeAButton: $("#nodeAButton"),
    nodeBButton: $("#nodeBButton"),
    nodeSelectors: $("#nodeSelectors"),
    nodeCButton: $("#nodeCButton"),
    nodeDButton: $("#nodeDButton"),
    nodeAValue: $("#nodeAValue"),
    nodeBValue: $("#nodeBValue"),
    nodeCValue: $("#nodeCValue"),
    nodeDValue: $("#nodeDValue"),
    caliperHeading: $("#caliperHeading"),
    accuracyValue: $("#accuracyValue"),
    accuracyTrack: $("#accuracyTrack"),
    accuracyBar: $("#accuracyBar"),
    accuracyDetail: $("#accuracyDetail"),
    caliperStatusIndicator: $("#caliperStatusIndicator"),
    caliperStatusValue: $("#caliperStatusValue"),
    caliperStatusDetail: $("#caliperStatusDetail"),
    waterLevelValue: $("#waterLevelValue"),
    waterLevelLabel: $(".water-gauge-heading span"),
    waterLevelTrack: $("#waterLevelTrack"),
    waterLevelBar: $("#waterLevelBar"),
    waterLevelStatus: $("#waterLevelStatus"),
    waterSurgeStatus: $("#waterSurgeStatus"),
    waterSurgeIcon: $("#waterSurgeIcon"),
    waterSurgeTitle: $("#waterSurgeTitle"),
    waterSurgeMessage: $("#waterSurgeMessage"),
    waterSurgeCountdown: $("#waterSurgeCountdown"),
    championshipObjectives: $("#championshipObjectives"),
    championshipObjectiveOne: $("#championshipObjectiveOne"),
    championshipObjectiveOneName: $("#championshipObjectiveOneName"),
    championshipObjectiveOneRange: $("#championshipObjectiveOneRange"),
    championshipObjectiveOneStatus: $("#championshipObjectiveOneStatus"),
    championshipObjectiveTwo: $("#championshipObjectiveTwo"),
    championshipObjectiveTwoName: $("#championshipObjectiveTwoName"),
    championshipObjectiveTwoRange: $("#championshipObjectiveTwoRange"),
    championshipObjectiveTwoStatus: $("#championshipObjectiveTwoStatus"),
    overlay: $("#gameOverlay"),
    overlayKicker: $("#overlayKicker"),
    overlayTitle: $("#overlayTitle"),
    overlayMessage: $("#overlayMessage"),
    overlayButton: $("#overlayButton"),
    retryLevelButton: $("#retryLevelButton"),
    overlayMenuButton: $("#overlayMenuButton"),
    overlayResults: $("#overlayResults"),
    finalScore: $("#finalScoreValue"),
    finalAccuracy: $("#finalAccuracyValue"),
    finalCorrectParts: $("#finalCorrectPartsValue"),
    finalIncorrectParts: $("#finalIncorrectPartsValue"),
    finalRating: $("#finalRatingValue"),
    measure: $("#measureButton"),
    accept: $("#acceptButton"),
    reject: $("#rejectButton"),
    wipe: $("#wipeButton"),
    hazard: $("#hazardStatus"),
    hazardIcon: $("#hazardIcon"),
    hazardTitle: $("#hazardTitle"),
    hazardMessage: $("#hazardMessage"),
    hazardCountdown: $("#hazardCountdown"),
    secondaryMeasurement: $("#secondaryMeasurement"),
    secondaryReading: $("#secondaryReading"),
    secondaryReadingState: $("#secondaryReadingState"),
    secondaryDifference: $("#secondaryDifference"),
    controlsHint: $("#controlsHint"),
    mainMenu: $("#mainMenu"),
    playButton: $("#playGameButton"),
    levelSelectButton: $("#levelSelectButton"),
    howToPlayButton: $("#howToPlayButton"),
    settingsButton: $("#settingsButton"),
    menuSoundButton: $("#menuSoundButton"),
    gameSoundButton: $("#gameSoundButton"),
    levelDialog: $("#levelDialog"),
    howToPlayDialog: $("#howToPlayDialog"),
    settingsDialog: $("#settingsDialog"),
    volume: $("#volumeSetting"),
    volumeValue: $("#volumeValue"),
    motion: $("#motionSetting"),
    contrast: $("#contrastSetting"),
    tutorialPanel: $("#tutorialPanel"),
    tutorialHeading: $("#tutorialHeading"),
    tutorialStep: $("#tutorialStep"),
    tutorialInstruction: $("#tutorialInstruction"),
    tutorialStepCounter: $("#tutorialStepCounter"),
    tutorialProgressBar: $("#tutorialProgressBar"),
    tutorialTitle: $("#tutorialTitle"),
    interactiveTutorialInstruction: $("#interactiveTutorialInstruction"),
    tutorialDemo: $("#tutorialDemo"),
    tutorialTrack: $("#tutorialTrack"),
    tutorialPart: $("#tutorialPart"),
    tutorialNodeA: $("#tutorialNodeA"),
    tutorialNodeB: $("#tutorialNodeB"),
    tutorialReadoutLabel: $("#tutorialReadoutLabel"),
    tutorialReadout: $("#tutorialReadout"),
    tutorialSortZones: $("#tutorialSortZones"),
    tutorialAcceptedZone: $("#tutorialAcceptedZone"),
    tutorialRejectedZone: $("#tutorialRejectedZone"),
    tutorialControls: $("#tutorialControls"),
    tutorialFeedback: $("#tutorialFeedback"),
    tutorialSuccess: $("#tutorialSuccess"),
    tutorialPrevious: $("#tutorialPrevious"),
    tutorialReplay: $("#tutorialReplay"),
    tutorialSkip: $("#tutorialSkip"),
    tutorialNext: $("#tutorialNext")
  };

  const formatMm = (value) => Number(value).toFixed(1);
  const formatPreciseMm = (value) => Number(value).toFixed(2);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const roundedTenth = (value) => Math.round(value * 10) / 10;
  const updateProgressBar = (bar, value, max) => {
    const percent = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;
    bar.style.width = `${percent}%`;
    bar.parentElement.setAttribute("aria-valuenow", String(Math.round(value * 100) / 100));
    bar.parentElement.setAttribute("aria-valuemax", String(max));
  };

  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.volume = 0.45;
      this.context = null;
      this.noiseBuffer = null;
      this.lastPlayed = new Map();
      this.sounds = null;
    }

    setVolume(value) {
      this.volume = clamp(value, 0, 1);
    }

    play(kind = "click") {
      if (!this.enabled || this.volume === 0) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.context) this.context = new AudioContext();

      const sounds = this.sounds || (this.sounds = {
        click: { cooldown: 0.045, tones: [{ frequency: 560, duration: 0.045, waveform: "triangle", level: 0.12 }] },
        menu: { cooldown: 0.08, tones: [{ frequency: 740, duration: 0.12, waveform: "sine", level: 0.14 }] },
        start: { cooldown: 0.15, tones: [{ frequency: 440, duration: 0.2, waveform: "triangle", level: 0.16 }] },
        measure: { cooldown: 0.08, tones: [{ frequency: 880, duration: 0.09, waveform: "sine", level: 0.13 }] },
        measureCorrect: {
          cooldown: 0.12,
          tones: [
            { frequency: 880, duration: 0.16, waveform: "sine", level: 0.16 },
            { frequency: 1175, duration: 0.18, waveform: "sine", level: 0.11, delay: 0.035 }
          ]
        },
        measureIncorrect: {
          cooldown: 0.16,
          tones: [
            { frequency: 220, duration: 0.22, waveform: "triangle", level: 0.2, slideTo: 165 },
            { frequency: 175, duration: 0.18, waveform: "sine", level: 0.11, delay: 0.035 }
          ]
        },
        caliper: {
          cooldown: 0.1,
          tones: [{ frequency: 1450, duration: 0.035, waveform: "square", level: 0.075, slideTo: 920 }]
        },
        clank: {
          cooldown: 0.12,
          noise: { duration: 0.16, frequency: 1500, filter: "highpass", level: 0.22 },
          tones: [{ frequency: 390, duration: 0.13, waveform: "triangle", level: 0.13, slideTo: 190 }]
        },
        furnace: {
          cooldown: 4,
          noise: { duration: 0.42, frequency: 360, filter: "lowpass", level: 0.12 },
          tones: [{ frequency: 92, duration: 0.34, waveform: "sine", level: 0.06, slideTo: 78 }]
        },
        bellows: {
          cooldown: 1.8,
          noise: { duration: 0.42, frequency: 680, filter: "lowpass", level: 0.17 },
          tones: [{ frequency: 115, duration: 0.3, waveform: "sine", level: 0.07, slideTo: 145 }]
        },
        water: {
          cooldown: 1.5,
          noise: { duration: 0.44, frequency: 520, filter: "lowpass", level: 0.2 },
          tones: [{ frequency: 205, duration: 0.28, waveform: "sine", level: 0.09, slideTo: 115 }]
        },
        alarm: {
          cooldown: 1.8,
          tones: [
            { frequency: 880, duration: 0.1, waveform: "square", level: 0.12 },
            { frequency: 1175, duration: 0.11, waveform: "square", level: 0.1, delay: 0.13 }
          ]
        },
        draft: {
          cooldown: 1.5,
          noise: { duration: 0.42, frequency: 760, filter: "bandpass", level: 0.19 },
          tones: [{ frequency: 165, duration: 0.3, waveform: "sine", level: 0.07, slideTo: 100 }]
        },
        success: {
          cooldown: 0.12,
          tones: [
            { frequency: 740, duration: 0.15, waveform: "sine", level: 0.14 },
            { frequency: 990, duration: 0.2, waveform: "sine", level: 0.13, delay: 0.045 }
          ]
        },
        mistake: {
          cooldown: 0.15,
          tones: [{ frequency: 175, duration: 0.2, waveform: "triangle", level: 0.18, slideTo: 135 }]
        },
        victory: {
          cooldown: 0.5,
          tones: [
            { frequency: 523, duration: 0.23, waveform: "sine", level: 0.14 },
            { frequency: 659, duration: 0.23, waveform: "sine", level: 0.14, delay: 0.17 },
            { frequency: 784, duration: 0.35, waveform: "sine", level: 0.16, delay: 0.34 }
          ]
        },
        defeat: {
          cooldown: 0.5,
          tones: [
            { frequency: 330, duration: 0.25, waveform: "triangle", level: 0.14 },
            { frequency: 220, duration: 0.36, waveform: "triangle", level: 0.16, delay: 0.2, slideTo: 165 }
          ]
        }
      });

      const sound = sounds[kind] || sounds.click;
      const now = this.context.currentTime;
      const lastPlayed = this.lastPlayed.get(kind) ?? -Infinity;
      if (now - lastPlayed < sound.cooldown) return;
      this.lastPlayed.set(kind, now);
      const playSound = () => {
        if (!this.enabled || this.volume === 0) return;
        const startAt = this.context.currentTime;
        if (sound.noise) this.playNoise(sound.noise, startAt);
        sound.tones.forEach((tone) => this.playTone(tone, startAt));
      };

      if (this.context.state === "suspended") {
        this.context.resume().then(playSound).catch((error) => {
          console.error("Could not resume forge audio.", error);
        });
      } else {
        playSound();
      }
    }

    playTone(tone, startAt) {
      const now = startAt + (tone.delay ?? 0);
      const endAt = now + tone.duration;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = tone.waveform;
      oscillator.frequency.setValueAtTime(tone.frequency, now);
      if (tone.slideTo) oscillator.frequency.exponentialRampToValueAtTime(tone.slideTo, endAt);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, this.volume * 0.25 * tone.level), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(now);
      oscillator.stop(endAt + 0.01);
    }

    playNoise(noise, startAt) {
      if (!this.noiseBuffer) {
        const bufferLength = Math.floor(this.context.sampleRate * 0.5);
        this.noiseBuffer = this.context.createBuffer(1, bufferLength, this.context.sampleRate);
        const samples = this.noiseBuffer.getChannelData(0);
        for (let index = 0; index < samples.length; index += 1) {
          samples[index] = Math.random() * 2 - 1;
        }
      }
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      const endAt = startAt + noise.duration;
      source.buffer = this.noiseBuffer;
      filter.type = noise.filter;
      filter.frequency.setValueAtTime(noise.frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, this.volume * 0.25 * noise.level), startAt + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.context.destination);
      source.start(startAt);
      source.stop(endAt + 0.01);
    }
  }

  class PartFactory {
    static create(level) {
      const availableTypes = level.partTypes
        ? PART_TYPES.filter((partType) => level.partTypes.includes(partType.id))
        : PART_TYPES;
      const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
      const targetWidth = roundedTenth(randomBetween(type.minimumTarget, type.maximumTarget));
      const tolerance = level.tolerance;
      const primary = this.generateDimension(targetWidth, tolerance);
      const part = {
        type: type.id,
        typeName: level.multiNode ? `TWIN-WIDTH ${type.name}` : type.name,
        exactWidth: primary.exactWidth,
        targetWidth,
        tolerance,
        minimumWidth: targetWidth - tolerance,
        maximumWidth: targetWidth + tolerance,
        primaryWithinSpec: primary.withinSpec,
        withinSpec: primary.withinSpec,
        serial: Math.floor(randomBetween(1042, 9891))
      };

      if (level.multiNode) {
        const secondaryTargetWidth = roundedTenth(targetWidth - randomBetween(2.5, 4));
        const secondary = this.generateDimension(secondaryTargetWidth, tolerance);
        part.secondaryExactWidth = secondary.exactWidth;
        part.secondaryTargetWidth = secondaryTargetWidth;
        part.secondaryTolerance = tolerance;
        part.secondaryMinimumWidth = secondaryTargetWidth - tolerance;
        part.secondaryMaximumWidth = secondaryTargetWidth + tolerance;
        part.secondaryWithinSpec = secondary.withinSpec;
        part.withinSpec = primary.withinSpec && secondary.withinSpec;
      }

      return part;
    }

    static generateDimension(targetWidth, tolerance) {
      const minimumWidth = targetWidth - tolerance;
      const maximumWidth = targetWidth + tolerance;
      const generateInSpec = Math.random() < 0.64;
      const direction = Math.random() < 0.5 ? -1 : 1;
      const offset = generateInSpec
        ? randomBetween(0.04, tolerance * 0.62)
        : randomBetween(tolerance + 0.38, tolerance + 1.2);
      const exactWidth = roundedTenth(targetWidth + direction * offset);
      return {
        exactWidth,
        targetWidth,
        tolerance,
        minimumWidth,
        maximumWidth,
        withinSpec: exactWidth >= minimumWidth && exactWidth <= maximumWidth
      };
    }
  }

  class Caliper {
    constructor() {
      this.nodeA = PART_START_MM;
      this.nodeB = PART_START_MM + 18;
      this.nodeC = PART_START_MM;
      this.nodeD = PART_START_MM + 12;
      this.selectedNode = "B";
      this.measured = false;
      this.reading = null;
      this.secondaryReading = null;
    }

    get gap() {
      return roundedTenth(this.nodeB - this.nodeA);
    }

    get secondaryGap() {
      return roundedTenth(this.nodeD - this.nodeC);
    }

    getNode(node) {
      return this[`node${node}`];
    }

    selectNode(node) {
      this.selectedNode = node;
    }

    setNode(node, position) {
      if (this.measured) return;
      if (node === "A" || node === "C") {
        const opposingNode = node === "A" ? "B" : "D";
        const min = Math.max(0, this.getNode(opposingNode) - MAX_JAW);
        const max = this.getNode(opposingNode) - MIN_JAW;
        this[`node${node}`] = roundedTenth(clamp(position, min, max));
        return;
      }
      const opposingNode = node === "B" ? "A" : "C";
      const min = this.getNode(opposingNode) + MIN_JAW;
      const max = Math.min(this.getNode(opposingNode) + MAX_JAW, MAX_SCALE_MM);
      this[`node${node}`] = roundedTenth(clamp(position, min, max));
    }

    adjust(amount) {
      if (this.measured) return;
      const position = this.getNode(this.selectedNode);
      this.setNode(this.selectedNode, position + amount);
    }

    reset(nominal, secondaryNominal = null) {
      this.nodeA = PART_START_MM;
      this.nodeB = PART_START_MM + nominal;
      this.nodeC = secondaryNominal === null
        ? PART_START_MM
        : PART_START_MM + (nominal - secondaryNominal) / 2;
      this.nodeD = this.nodeC + (secondaryNominal ?? 12);
      this.selectedNode = "B";
      this.release();
    }

    measure() {
      if (this.measured) return;
      this.measured = true;
      this.reading = roundedTenth(this.gap);
      this.secondaryReading = roundedTenth(this.secondaryGap);
    }

    release() {
      this.measured = false;
      this.reading = null;
      this.secondaryReading = null;
    }
  }

  class ForgeGame {
    constructor() {
      this.caliper = new Caliper();
      this.levelIndex = 0;
      this.level = LEVELS[0];
      this.highestUnlockedLevel = this.loadHighestUnlockedLevel();
      this.levelRecords = this.loadLevelRecords();
      this.status = "menu";
      this.score = 0;
      this.goodParts = 0;
      this.incorrectParts = 0;
      this.incorrectMeasurements = 0;
      this.mistakes = 0;
      this.gameOverReason = null;
      this.combo = 0;
      this.measurementStreak = 0;
      this.measurementsAttempted = 0;
      this.accurateMeasurements = 0;
      this.partAccuracyAwarded = false;
      this.partMeasurementPenaltyApplied = false;
      this.partStreakCounted = false;
      this.measurementAt = null;
      this.levelScoreStart = 0;
      this.levelScorePotential = this.getLevelScorePotential();
      this.levelRating = null;
      this.levelRatings = Array(LEVELS.length).fill(null);
      this.acceptedParts = 0;
      this.rejectedParts = 0;
      this.sorting = null;
      this.sortingObjectives = [];
      this.partArrival = null;
      this.impactEffects = [];
      this.waterSplashEffects = [];
      this.shakeUntil = 0;
      this.shakeIntensity = 0;
      this.tutorial = null;
      this.interactiveTutorial = this.createInteractiveTutorialState();
      this.partDelivered = false;
      this.zonePulse = null;
      this.part = PartFactory.create(this.level);
      this.caliper.reset(this.part.targetWidth, this.part.secondaryTargetWidth ?? null);
      this.jawVisual = {
        a: this.caliper.nodeA,
        b: this.caliper.nodeB,
        c: this.caliper.nodeC,
        d: this.caliper.nodeD
      };
      this.elapsed = 0;
      this.remaining = this.level.seconds;
      this.waterLevel = this.level.waterBase;
      this.hazard = null;
      this.waterHazard = null;
      this.nextHazardAt = this.level.firstHazardAt ?? 8;
      this.nextWaterAt = this.level.firstWaterSurgeAt ?? null;
      this.hazardNumber = 0;
      this.fogUntil = 0;
      this.draftNudgeAt = 0;
      this.lastFrame = 0;
      this.draggingNode = null;
      this.dragOffsetX = 0;
      this.flash = null;
      this.sound = new SoundEngine();
      this.ambientMotion = true;
      this.highContrast = false;
      this.particles = [];
      this.smoke = [];
      this.seedAtmosphere();
      this.resizeCanvas();
      ui.overlay.classList.add("hidden");
      ui.overlay.setAttribute("aria-hidden", "true");
      document.body.classList.add("menu-open");
      this.bindEvents();
      this.refreshLevelSelection();
      this.syncSoundButtons();
      this.refreshUI();
      requestAnimationFrame((time) => this.frame(time));
    }

    loadHighestUnlockedLevel() {
      try {
        const saved = Number(window.localStorage.getItem(UNLOCK_STORAGE_KEY));
        return Number.isInteger(saved) && saved >= 1
          ? clamp(saved, 1, LEVELS.length)
          : 1;
      } catch (error) {
        console.error("Could not load unlocked forge levels.", error);
        return 1;
      }
    }

    loadLevelRecords() {
      const emptyRecords = {
        highScores: Array(LEVELS.length).fill(null),
        bestAccuracy: Array(LEVELS.length).fill(null)
      };
      let serialized;
      try {
        serialized = window.localStorage.getItem(LEVEL_RECORDS_STORAGE_KEY);
      } catch (error) {
        console.error("Could not load saved level records.", error);
        return emptyRecords;
      }
      if (!serialized) return emptyRecords;

      try {
        const records = JSON.parse(serialized);
        if (!records || !Array.isArray(records.highScores) || !Array.isArray(records.bestAccuracy)) {
          throw new Error("Saved level records have an invalid format.");
        }
        return {
          highScores: LEVELS.map((_, index) =>
            Number.isFinite(records.highScores[index]) ? records.highScores[index] : null
          ),
          bestAccuracy: LEVELS.map((_, index) => {
            const accuracy = records.bestAccuracy[index];
            return Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 100
              ? accuracy
              : null;
          })
        };
      } catch (error) {
        console.error("Could not parse saved level records.", error);
        return emptyRecords;
      }
    }

    saveLevelRecords() {
      const accuracy = this.measurementsAttempted
        ? Math.round(this.accurateMeasurements / this.measurementsAttempted * 1000) / 10
        : null;
      const levelScore = this.score - this.levelScoreStart;
      const previousHighScore = this.levelRecords.highScores[this.levelIndex];
      const previousBestAccuracy = this.levelRecords.bestAccuracy[this.levelIndex];
      if (previousHighScore !== null && levelScore <= previousHighScore
        && (accuracy === null || (previousBestAccuracy !== null && accuracy <= previousBestAccuracy))) {
        return;
      }
      if (previousHighScore === null || levelScore > previousHighScore) {
        this.levelRecords.highScores[this.levelIndex] = levelScore;
      }
      if (accuracy !== null && (previousBestAccuracy === null || accuracy > previousBestAccuracy)) {
        this.levelRecords.bestAccuracy[this.levelIndex] = accuracy;
      }
      try {
        window.localStorage.setItem(LEVEL_RECORDS_STORAGE_KEY, JSON.stringify(this.levelRecords));
      } catch (error) {
        console.error("Could not save level records.", error);
      }
      this.refreshLevelSelection();
    }

    getScoringValues() {
      const scale = 1 + this.levelIndex * 0.15;
      return {
        measurement: Math.round(30 * scale),
        measurementPenalty: Math.round(25 * scale),
        measurementCombo: Math.round(10 * scale),
        correctSort: Math.round(100 * scale),
        incorrectSort: Math.round(50 * scale),
        sortCombo: Math.round(15 * scale),
        speed: Math.round(40 * scale),
        speedWindow: Math.max(1, 3.2 - this.levelIndex * 0.45),
        objective: Math.round(60 * scale),
        hazardAvoid: Math.round(25 * scale),
        hazardPenalty: Math.round(45 * scale)
      };
    }

    getLevelScorePotential() {
      const scoring = this.getScoringValues();
      const quota = this.level.quota;
      let comboPotential = 0;
      for (let index = 0; index < quota; index += 1) {
        const streakLength = Math.min(index, 10);
        comboPotential += streakLength * (scoring.measurementCombo + scoring.sortCombo);
      }
      return quota * (scoring.measurement + scoring.correctSort + scoring.speed)
        + comboPotential + scoring.objective;
    }

    getPerformanceRating() {
      const ratio = clamp(
        (this.score - this.levelScoreStart) / Math.max(this.levelScorePotential, 1),
        0,
        1
      );
      const threshold = RATING_THRESHOLDS[this.levelIndex];
      if (ratio >= threshold.perfect) return "Perfect";
      if (ratio >= threshold.gold) return "Gold";
      if (ratio >= threshold.silver) return "Silver";
      return "Bronze";
    }

    refreshLevelSelection() {
      document.querySelectorAll("[data-level]").forEach((button) => {
        const levelNumber = Number(button.dataset.level) + 1;
        const locked = levelNumber > this.highestUnlockedLevel;
        button.disabled = locked;
        button.setAttribute("aria-disabled", String(locked));
        button.classList.toggle("is-locked", locked);
        const status = button.querySelector(".level-status-note");
        if (status) {
          status.textContent = locked
            ? `LOCKED · CLEAR ${levelNumber === 2 ? "THE APPRENTICE SHIFT" : `LEVEL 0${levelNumber - 1}`}`
            : "UNLOCKED";
        }
        const record = button.querySelector(".level-record");
        if (record) {
          const highScore = this.levelRecords.highScores[levelNumber - 1];
          const bestAccuracy = this.levelRecords.bestAccuracy[levelNumber - 1];
          record.textContent = `BEST ${highScore === null ? "—" : highScore.toLocaleString()} · ACC ${bestAccuracy === null ? "—" : `${bestAccuracy}%`}`;
        }
      });
    }

    unlockLevel(levelNumber) {
      if (levelNumber <= this.highestUnlockedLevel) return;
      this.highestUnlockedLevel = Math.min(levelNumber, LEVELS.length);
      try {
        window.localStorage.setItem(UNLOCK_STORAGE_KEY, String(this.highestUnlockedLevel));
      } catch (error) {
        console.error("Could not save unlocked forge levels.", error);
      }
      this.refreshLevelSelection();
    }

    makeEmber() {
      const { forge } = this.getWorkshopLayout();
      return {
        x: randomBetween(forge.x + forge.width * 0.28, forge.x + forge.width * 0.72),
        y: forge.y + forge.height * 0.76,
        size: randomBetween(0.8, 2.3),
        speed: randomBetween(22, 52),
        phase: randomBetween(0, 1)
      };
    }

    makeSmoke() {
      const { forge } = this.getWorkshopLayout();
      return {
        x: forge.x + forge.width * randomBetween(0.38, 0.62),
        y: 38,
        size: randomBetween(9, 17),
        speed: randomBetween(8, 17),
        phase: randomBetween(0, 1),
        sway: randomBetween(7, 20)
      };
    }

    getWorkshopLayout() {
      return WORKSHOP_LAYOUTS[this.levelIndex];
    }

    seedAtmosphere() {
      this.particles = Array.from({ length: 38 }, () => this.makeEmber());
      this.smoke = Array.from({ length: 10 }, () => this.makeSmoke());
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
      ui.retryLevelButton.addEventListener("click", () => this.retryLevel());
      ui.overlayMenuButton.addEventListener("click", () => this.openMainMenu());
      $("#restartButton").addEventListener("click", () => this.restart());
      $("#homeButton").addEventListener("click", () => this.openMainMenu());
      $(".menu-brand").addEventListener("click", (event) => {
        event.preventDefault();
        this.openMainMenu();
      });
      $("#measureButton").addEventListener("click", () => this.measure());
      $("#acceptButton").addEventListener("click", () => this.sort(true));
      $("#rejectButton").addEventListener("click", () => this.sort(false));
      $("#wipeButton").addEventListener("click", () => this.wipeGlass());
      ui.playButton.addEventListener("click", () => {
        this.sound.play("start");
        this.beginRun(0);
      });
      ui.levelSelectButton.addEventListener("click", () => {
        this.sound.play("menu");
        this.openDialog(ui.levelDialog);
      });
      ui.howToPlayButton.addEventListener("click", () => {
        this.sound.play("menu");
        this.openTutorial();
      });
      ui.settingsButton.addEventListener("click", () => {
        this.sound.play("menu");
        this.openDialog(ui.settingsDialog);
      });
      ui.menuSoundButton.addEventListener("click", () => this.toggleSound());
      ui.gameSoundButton.addEventListener("click", () => this.toggleSound());
      document.querySelectorAll("[data-level]").forEach((button) => {
        button.addEventListener("click", () => {
          this.sound.play("start");
          this.beginRun(Number(button.dataset.level));
        });
      });
      document.querySelectorAll("[data-close-dialog]").forEach((button) => {
        button.addEventListener("click", () => {
          const dialog = button.closest("dialog");
          if (dialog && dialog.open) dialog.close();
          this.sound.play("click");
        });
      });
      [ui.levelDialog, ui.howToPlayDialog, ui.settingsDialog].forEach((dialog) => {
        dialog.addEventListener("click", (event) => {
          if (event.target === dialog) dialog.close();
        });
      });
      ui.howToPlayDialog.addEventListener("close", () => {
        this.interactiveTutorial.isOpen = false;
        this.interactiveTutorial.draggingNode = null;
      });
      ui.howToPlayDialog.addEventListener("keydown", (event) => this.handleTutorialKeydown(event));
      ui.tutorialPrevious.addEventListener("click", () => this.moveTutorial(-1));
      ui.tutorialNext.addEventListener("click", () => this.moveTutorial(1));
      ui.tutorialReplay.addEventListener("click", () => this.replayTutorial());
      ui.tutorialSkip.addEventListener("click", () => this.skipTutorial());
      ui.tutorialNodeA.addEventListener("click", () => this.selectTutorialNode("A"));
      ui.tutorialNodeB.addEventListener("click", () => this.selectTutorialNode("B"));
      ui.tutorialTrack.addEventListener("pointerdown", (event) => {
        if (this.interactiveTutorial.step !== 2) return;
        const node = event.target.closest("[data-demo-node]");
        if (!node) return;
        this.interactiveTutorial.draggingNode = node.dataset.demoNode;
        this.interactiveTutorial.activeNode = this.interactiveTutorial.draggingNode;
        ui.tutorialTrack.setPointerCapture(event.pointerId);
        this.moveTutorialNode(this.interactiveTutorial.draggingNode, this.tutorialNodePosition(event.clientX));
      });
      ui.tutorialTrack.addEventListener("pointermove", (event) => {
        const node = this.interactiveTutorial.draggingNode;
        if (this.interactiveTutorial.step !== 2 || !node) return;
        this.moveTutorialNode(node, this.tutorialNodePosition(event.clientX));
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
        ui.tutorialTrack.addEventListener(eventName, () => {
          this.interactiveTutorial.draggingNode = null;
        });
      });
      ui.tutorialControls.addEventListener("input", (event) => this.handleTutorialControlInput(event));
      ui.tutorialControls.addEventListener("click", (event) => this.handleTutorialControlClick(event));
      $("#volumeSetting").addEventListener("input", (event) => {
        this.sound.setVolume(Number(event.target.value) / 100);
        ui.volumeValue.textContent = `${event.target.value}%`;
      });
      $("#motionSetting").addEventListener("change", (event) => {
        this.ambientMotion = event.target.checked;
        document.body.classList.toggle("ambient-off", !this.ambientMotion);
      });
      $("#contrastSetting").addEventListener("change", (event) => {
        this.highContrast = event.target.checked;
        document.body.classList.toggle("high-contrast", this.highContrast);
      });
      $("#resetSettingsButton").addEventListener("click", () => this.resetSettings());

      document.querySelectorAll("[data-adjust]").forEach((button) => {
        button.addEventListener("click", () => {
          this.adjustSelectedNode(Number(button.dataset.adjust));
          this.refreshUI();
        });
      });
      [["A", ui.nodeAButton], ["B", ui.nodeBButton], ["C", ui.nodeCButton], ["D", ui.nodeDButton]].forEach(([node, button]) => {
        button.addEventListener("click", () => {
          if ((node === "C" || node === "D") && !this.level.multiNode) return;
          this.caliper.selectNode(node);
          this.refreshUI();
        });
      });

      canvas.addEventListener("pointerdown", (event) => {
        if (this.status !== "playing" || this.caliper.measured) return;
        const point = this.canvasPoint(event);
        if (point.y <= 180 || point.y >= 444) return;
        const activeNodes = this.level.multiNode ? CALIPER_NODES : CALIPER_NODES.slice(0, 2);
        const nodes = activeNodes.map((node) => ({
          id: node.toUpperCase(),
          x: ANCHOR_X + this.caliper.getNode(node.toUpperCase()) * PIXELS_PER_MM + 5
        }));
        const node = nodes
          .filter((candidate) => Math.abs(point.x - candidate.x) < 37)
          .sort((left, right) => Math.abs(point.x - left.x) - Math.abs(point.x - right.x))[0];
        if (!node) return;
        this.draggingNode = node.id;
        this.caliper.selectNode(node.id);
        this.dragOffsetX = point.x - node.x;
        canvas.setPointerCapture(event.pointerId);
        const previousPosition = this.caliper.getNode(node.id);
        this.caliper.setNode(node.id, (point.x - this.dragOffsetX - ANCHOR_X - 5) / PIXELS_PER_MM);
        if (Math.abs(this.caliper.getNode(node.id) - previousPosition) > 0.001) {
          this.sound.play("caliper");
        }
        this.noteTutorialAdjustment(node.id, previousPosition);
        this.refreshUI();
      });
      canvas.addEventListener("pointermove", (event) => {
        if (!this.draggingNode) return;
        const point = this.canvasPoint(event);
        const previousPosition = this.caliper.getNode(this.draggingNode);
        this.caliper.setNode(this.draggingNode, (point.x - this.dragOffsetX - ANCHOR_X - 5) / PIXELS_PER_MM);
        if (Math.abs(this.caliper.getNode(this.draggingNode) - previousPosition) > 0.001) {
          this.sound.play("caliper");
        }
        this.noteTutorialAdjustment(this.draggingNode, previousPosition);
        this.refreshUI();
      });
      const releaseNodeDrag = () => {
        this.draggingNode = null;
        this.dragOffsetX = 0;
      };
      canvas.addEventListener("pointerup", releaseNodeDrag);
      canvas.addEventListener("pointercancel", releaseNodeDrag);
      canvas.addEventListener("lostpointercapture", releaseNodeDrag);

      window.addEventListener("keydown", (event) => {
        if (this.status === "menu") return;
        const target = event.target;
        if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
        const key = event.key.toLowerCase();
        if ([" ", "enter"].includes(key) && target instanceof HTMLElement) {
          const activationTarget = target.closest("button, a, [role='button'], summary");
          if (activationTarget) {
            if (key === "enter" && this.caliper.measured && activationTarget.id === "measureButton") this.sort(true);
            return;
          }
        }
        if (["arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (key === "r") this.resetMeasurement();
        if (["a", "b"].includes(key)) this.caliper.selectNode(key.toUpperCase());
        if (this.level.multiNode && ["c", "d"].includes(key)) this.caliper.selectNode(key.toUpperCase());
        if (key === " " || (key === "enter" && !this.caliper.measured)) this.measure();
        if (key === "enter" && this.caliper.measured) this.sort(true);
        if (key === "d") this.sort(false);
        if (key === "w") this.wipeGlass();
        if (key === "arrowleft") this.adjustSelectedNode(event.shiftKey ? -0.5 : -0.1);
        if (key === "arrowright") this.adjustSelectedNode(event.shiftKey ? 0.5 : 0.1);
        this.refreshUI();
      });
    }

    createInteractiveTutorialState() {
      return {
        step: 0,
        isOpen: false,
        completed: false,
        selectedNodes: { A: false, B: false },
        movedNodes: { A: false, B: false },
        activeNode: "A",
        nodeA: 4,
        nodeB: 24,
        reading: null,
        readingTaken: false,
        toleranceCorrect: false,
        acceptCorrect: false,
        rejectCorrect: false,
        feedback: "",
        draggingNode: null
      };
    }

    openTutorial() {
      this.interactiveTutorial = this.createInteractiveTutorialState();
      this.interactiveTutorial.isOpen = true;
      this.renderInteractiveTutorial();
      this.openDialog(ui.howToPlayDialog);
    }

    skipTutorial() {
      if (ui.howToPlayDialog.open) ui.howToPlayDialog.close();
    }

    replayTutorial() {
      this.interactiveTutorial = this.createInteractiveTutorialState();
      this.interactiveTutorial.isOpen = ui.howToPlayDialog.open;
      this.renderInteractiveTutorial();
      this.sound.play("menu");
    }

    canAdvanceTutorial() {
      const state = this.interactiveTutorial;
      if (state.completed) return true;
      if (state.step === 0) return true;
      if (state.step === 1) return state.selectedNodes.A && state.selectedNodes.B;
      if (state.step === 2) return state.movedNodes.A && state.movedNodes.B;
      if (state.step === 3) return state.readingTaken;
      if (state.step === 4) return state.toleranceCorrect;
      if (state.step === 5) return state.acceptCorrect;
      return state.step === 6
        && state.selectedNodes.A
        && state.selectedNodes.B
        && state.movedNodes.A
        && state.movedNodes.B
        && state.readingTaken
        && state.toleranceCorrect
        && state.acceptCorrect
        && state.rejectCorrect;
    }

    moveTutorial(direction) {
      const state = this.interactiveTutorial;
      if (state.completed) {
        if (direction > 0) ui.howToPlayDialog.close();
        return;
      }
      if (direction < 0) {
        state.step = Math.max(0, state.step - 1);
        state.feedback = "";
      } else {
        if (!this.canAdvanceTutorial()) return;
        if (state.step === INTERACTIVE_TUTORIAL_STEPS.length - 1) {
          this.completeInteractiveTutorial();
          return;
        }
        state.step += 1;
        state.feedback = "";
      }
      this.renderInteractiveTutorial();
    }

    completeInteractiveTutorial() {
      const state = this.interactiveTutorial;
      if (state.step !== 6 || !this.canAdvanceTutorial()) return;
      state.completed = true;
      ui.tutorialStepCounter.textContent = "ALL 7 LESSONS COMPLETE";
      ui.tutorialProgressBar.style.width = "100%";
      ui.tutorialProgressBar.parentElement.setAttribute("aria-valuenow", "7");
      ui.tutorialTitle.textContent = "Tutorial complete";
      ui.interactiveTutorialInstruction.textContent = "You completed every practice action. You are ready to measure and sort real castings.";
      ui.tutorialDemo.hidden = true;
      ui.tutorialSuccess.hidden = false;
      ui.tutorialPrevious.disabled = true;
      ui.tutorialNext.disabled = false;
      ui.tutorialNext.textContent = "CLOSE TUTORIAL";
      ui.tutorialSkip.hidden = true;
      this.sound.play("success");
    }

    renderInteractiveTutorial() {
      const state = this.interactiveTutorial;
      if (state.completed) return;
      const lesson = INTERACTIVE_TUTORIAL_STEPS[state.step];
      ui.tutorialStepCounter.textContent = `LESSON ${state.step + 1} / ${INTERACTIVE_TUTORIAL_STEPS.length}`;
      ui.tutorialProgressBar.style.width = `${((state.step + 1) / INTERACTIVE_TUTORIAL_STEPS.length) * 100}%`;
      ui.tutorialProgressBar.parentElement.setAttribute("aria-valuenow", String(state.step + 1));
      ui.tutorialTitle.textContent = lesson.title;
      ui.interactiveTutorialInstruction.textContent = lesson.instruction;
      ui.tutorialDemo.dataset.step = String(state.step);
      ui.tutorialDemo.hidden = false;
      ui.tutorialSuccess.hidden = true;
      ui.tutorialSortZones.hidden = state.step < 4;
      ui.tutorialAcceptedZone.classList.toggle("is-correct", state.step === 5 && state.acceptCorrect);
      ui.tutorialRejectedZone.classList.toggle("is-correct", state.step === 6 && state.rejectCorrect);
      if (state.step === 5 && state.acceptCorrect) {
        ui.tutorialDemo.dataset.outcome = "accepted";
      } else if (state.step === 6 && state.rejectCorrect) {
        ui.tutorialDemo.dataset.outcome = "rejected";
      } else {
        delete ui.tutorialDemo.dataset.outcome;
      }
      this.renderTutorialControls();
      this.updateTutorialDemo();
      ui.tutorialFeedback.textContent = state.feedback || this.defaultTutorialFeedback();
      ui.tutorialPrevious.disabled = state.step === 0;
      ui.tutorialNext.disabled = !this.canAdvanceTutorial();
      ui.tutorialNext.textContent = state.step === 6 ? "FINISH TUTORIAL" : "NEXT →";
      ui.tutorialSkip.hidden = false;
      ui.tutorialSkip.disabled = false;
    }

    defaultTutorialFeedback() {
      const prompts = [
        "",
        "Select both handles to continue.",
        "Move each jaw at least once; drag the handles or use the controls.",
        "Practice the read button to continue.",
        "Choose the sample width's correct in/out-of-range result.",
        "Choose ACCEPT for the in-range sample.",
        "Choose REJECT for the out-of-range sample."
      ];
      return prompts[this.interactiveTutorial.step];
    }

    renderTutorialControls() {
      const state = this.interactiveTutorial;
      const controls = {
        0: "",
        1: '<span class="tutorial-control-hint">Click Node A and Node B; each moves one jaw independently.</span>',
        2: `<label>NODE A · <output id="tutorialNodeAValue">${state.nodeA.toFixed(1)} mm</output><input class="tutorial-highlight" type="range" min="0" max="${state.nodeB - 6}" step="0.1" value="${state.nodeA}" data-node-range="A" aria-label="Move tutorial Node A"></label><label>NODE B · <output id="tutorialNodeBValue">${state.nodeB.toFixed(1)} mm</output><input class="tutorial-highlight" type="range" min="${state.nodeA + 6}" max="30" step="0.1" value="${state.nodeB}" data-node-range="B" aria-label="Move tutorial Node B"></label>`,
        3: '<button class="tutorial-action tutorial-highlight" type="button" data-tutorial-action="read">LOCK READING</button>',
        4: '<button class="tutorial-choice tutorial-highlight" type="button" data-tutorial-action="tolerance" data-width="20.3" data-answer="inside">20.3 mm · IN RANGE</button><button class="tutorial-choice" type="button" data-tutorial-action="tolerance" data-width="20.8" data-answer="outside">20.8 mm · OUT OF RANGE</button>',
        5: '<button class="tutorial-choice tutorial-highlight" type="button" data-tutorial-action="sort" data-choice="accept">✓ ACCEPT 20.3 mm</button><button class="tutorial-choice" type="button" data-tutorial-action="sort" data-choice="reject">× REJECT</button>',
        6: '<button class="tutorial-choice" type="button" data-tutorial-action="sort" data-choice="accept">✓ ACCEPT</button><button class="tutorial-choice tutorial-highlight" type="button" data-tutorial-action="sort" data-choice="reject">× REJECT 20.8 mm</button>'
      };
      ui.tutorialControls.innerHTML = controls[state.step];
    }

    updateTutorialDemo() {
      const state = this.interactiveTutorial;
      ui.tutorialNodeA.style.left = `${state.nodeA / 30 * 100}%`;
      ui.tutorialNodeB.style.left = `${state.nodeB / 30 * 100}%`;
      const selectedA = state.selectedNodes.A || (state.step === 2 && state.activeNode === "A");
      const selectedB = state.selectedNodes.B || (state.step === 2 && state.activeNode === "B");
      ui.tutorialNodeA.classList.toggle("is-selected", selectedA);
      ui.tutorialNodeB.classList.toggle("is-selected", selectedB);
      ui.tutorialNodeA.setAttribute("aria-pressed", String(selectedA));
      ui.tutorialNodeB.setAttribute("aria-pressed", String(selectedB));

      const liveWidth = Math.round((state.nodeB - state.nodeA) * 10) / 10;
      if (state.step === 3 && state.readingTaken) {
        ui.tutorialReadoutLabel.textContent = "LOCKED MEASUREMENT";
        ui.tutorialReadout.textContent = `${state.reading.toFixed(1)} mm`;
      } else if (state.step === 4) {
        ui.tutorialReadoutLabel.textContent = "TARGET ± TOLERANCE";
        ui.tutorialReadout.textContent = "19.5–20.5 mm";
      } else if (state.step === 5 || state.step === 6) {
        const sampleWidth = state.step === 5 ? 20.3 : 20.8;
        ui.tutorialReadoutLabel.textContent = "SAMPLE PART WIDTH";
        ui.tutorialReadout.textContent = `${sampleWidth.toFixed(1)} mm`;
      } else {
        ui.tutorialReadoutLabel.textContent = "LIVE CALIPER SPAN";
        ui.tutorialReadout.textContent = `${liveWidth.toFixed(1)} mm`;
      }

      const nodeAInput = ui.tutorialControls.querySelector('[data-node-range="A"]');
      const nodeBInput = ui.tutorialControls.querySelector('[data-node-range="B"]');
      if (nodeAInput && nodeBInput) {
        nodeAInput.max = String(state.nodeB - 6);
        nodeAInput.value = String(state.nodeA);
        nodeBInput.min = String(state.nodeA + 6);
        nodeBInput.value = String(state.nodeB);
        ui.tutorialControls.querySelector("#tutorialNodeAValue").textContent = `${state.nodeA.toFixed(1)} mm`;
        ui.tutorialControls.querySelector("#tutorialNodeBValue").textContent = `${state.nodeB.toFixed(1)} mm`;
      }
    }

    updateTutorialNavigation() {
      ui.tutorialFeedback.textContent = this.interactiveTutorial.feedback || this.defaultTutorialFeedback();
      ui.tutorialNext.disabled = !this.canAdvanceTutorial();
    }

    selectTutorialNode(node) {
      const state = this.interactiveTutorial;
      if (state.step === 1) {
        state.selectedNodes[node] = true;
        state.activeNode = node;
        state.feedback = state.selectedNodes.A && state.selectedNodes.B
          ? "Both nodes are independent; continue to adjust their positions."
          : `Node ${node} selected. Select the other node too.`;
      } else if (state.step === 2) {
        state.activeNode = node;
        state.feedback = `Node ${node} selected. Drag it or use the arrow keys to adjust it.`;
      } else {
        return;
      }
      this.updateTutorialDemo();
      this.updateTutorialNavigation();
    }

    moveTutorialNode(node, value) {
      const state = this.interactiveTutorial;
      if (state.step !== 2) return;
      const previousPosition = node === "A" ? state.nodeA : state.nodeB;
      const nextPosition = Math.round(value * 10) / 10;
      if (node === "A") {
        state.nodeA = clamp(nextPosition, 0, state.nodeB - 6);
      } else {
        state.nodeB = clamp(nextPosition, state.nodeA + 6, 30);
      }
      state.activeNode = node;
      if (Math.abs(state[node === "A" ? "nodeA" : "nodeB"] - previousPosition) > 0.001) {
        const initialPosition = node === "A" ? 4 : 24;
        if (Math.abs(state[node === "A" ? "nodeA" : "nodeB"] - initialPosition) > 0.05) {
          state.movedNodes[node] = true;
        }
      }
      if (state.movedNodes.A && state.movedNodes.B) {
        state.feedback = "Both jaws moved independently. Your live span is shown above.";
      }
      this.updateTutorialDemo();
      this.updateTutorialNavigation();
    }

    tutorialNodePosition(clientX) {
      const bounds = ui.tutorialTrack.getBoundingClientRect();
      return clamp((clientX - bounds.left) / bounds.width * 30, 0, 30);
    }

    handleTutorialControlInput(event) {
      const input = event.target.closest("[data-node-range]");
      if (!input || this.interactiveTutorial.step !== 2) return;
      this.moveTutorialNode(input.dataset.nodeRange, Number(input.value));
    }

    handleTutorialControlClick(event) {
      const button = event.target.closest("[data-tutorial-action]");
      if (!button) return;
      const state = this.interactiveTutorial;
      const action = button.dataset.tutorialAction;
      if (action === "read" && state.step === 3) {
        state.reading = Math.round((state.nodeB - state.nodeA) * 10) / 10;
        state.readingTaken = true;
        state.feedback = `Reading locked at ${state.reading.toFixed(1)} mm. Compare it with the target width and tolerance.`;
      } else if (action === "tolerance" && state.step === 4) {
        const width = Number(button.dataset.width);
        const insideTolerance = width >= 19.5 && width <= 20.5;
        const selectedInside = button.dataset.answer === "inside";
        if (insideTolerance === selectedInside) {
          state.toleranceCorrect = true;
          state.feedback = `${width.toFixed(1)} mm is correctly classified ${insideTolerance ? "inside" : "outside"} the tolerance band.`;
        } else {
          state.feedback = `Not quite. The allowed range is 19.5–20.5 mm; ${width.toFixed(1)} mm is ${insideTolerance ? "inside" : "outside"}.`;
        }
      } else if (action === "sort" && (state.step === 5 || state.step === 6)) {
        const expected = state.step === 5 ? "accept" : "reject";
        if (button.dataset.choice === expected) {
          if (state.step === 5) state.acceptCorrect = true;
          else state.rejectCorrect = true;
          state.feedback = state.step === 5
            ? "Correct. The in-range sample belongs in ACCEPTED PARTS."
            : "Correct. The out-of-range sample belongs in REJECTED PARTS.";
        } else {
          state.feedback = state.step === 5
            ? "This width is inside tolerance. Choose ACCEPT."
            : "This width is outside tolerance. Choose REJECT.";
        }
      } else {
        return;
      }
      this.renderInteractiveTutorial();
    }

    handleTutorialKeydown(event) {
      const state = this.interactiveTutorial;
      if (!state.isOpen || state.completed || event.target.matches("input, textarea, select")) return;
      const key = event.key.toLowerCase();
      if (state.step === 1 && (key === "a" || key === "b")) {
        event.preventDefault();
        this.selectTutorialNode(key.toUpperCase());
      } else if (state.step === 2 && (key === "a" || key === "b")) {
        event.preventDefault();
        this.selectTutorialNode(key.toUpperCase());
      } else if (state.step === 2 && (key === "arrowleft" || key === "arrowright")) {
        event.preventDefault();
        const amount = event.shiftKey ? 0.5 : 0.1;
        this.moveTutorialNode(state.activeNode, (state.activeNode === "A" ? state.nodeA : state.nodeB) + (key === "arrowleft" ? -amount : amount));
      }
    }

    openDialog(dialog) {
      if (!dialog.open) dialog.showModal();
    }

    beginRun(levelIndex) {
      if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= LEVELS.length) {
        console.error(`Cannot start invalid forge level: ${levelIndex}.`);
        return;
      }
      if (levelIndex + 1 > this.highestUnlockedLevel) {
        this.openDialog(ui.levelDialog);
        return;
      }
      [ui.levelDialog, ui.howToPlayDialog, ui.settingsDialog].forEach((dialog) => {
        if (dialog.open) dialog.close();
      });
      this.score = 0;
      this.combo = 0;
      this.mistakes = 0;
      this.goodParts = 0;
      this.incorrectParts = 0;
      this.levelRatings = Array(LEVELS.length).fill(null);
      this.startLevel(levelIndex);
      ui.mainMenu.classList.add("hidden");
      ui.mainMenu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("menu-open");
      ui.measure.focus();
    }

    openMainMenu() {
      [ui.levelDialog, ui.howToPlayDialog, ui.settingsDialog].forEach((dialog) => {
        if (dialog.open) dialog.close();
      });
      this.status = "menu";
      ui.overlay.classList.add("hidden");
      ui.overlay.setAttribute("aria-hidden", "true");
      ui.mainMenu.classList.remove("hidden");
      ui.mainMenu.setAttribute("aria-hidden", "false");
      document.body.classList.add("menu-open");
      ui.playButton.focus();
      this.sound.play("menu");
    }

    toggleSound() {
      this.sound.enabled = !this.sound.enabled;
      this.syncSoundButtons();
      if (this.sound.enabled) this.sound.play("menu");
    }

    syncSoundButtons() {
      const state = this.sound.enabled;
      ui.menuSoundButton.setAttribute("aria-pressed", String(state));
      ui.gameSoundButton.setAttribute("aria-pressed", String(state));
      ui.menuSoundButton.title = state ? "Turn sound off" : "Turn sound on";
      ui.menuSoundButton.setAttribute("aria-label", state ? "Turn sound off" : "Turn sound on");
      ui.gameSoundButton.title = state ? "Sound on" : "Sound off";
      ui.gameSoundButton.setAttribute("aria-label", state ? "Turn sound off" : "Turn sound on");
      $("#menuSoundLabel").textContent = state ? "ON" : "OFF";
      ui.gameSoundButton.textContent = state ? "♫" : "♪";
    }

    resetSettings() {
      this.ambientMotion = true;
      this.highContrast = false;
      this.sound.setVolume(0.45);
      this.sound.enabled = true;
      ui.volume.value = "45";
      ui.volumeValue.textContent = "45%";
      ui.motion.checked = true;
      ui.contrast.checked = false;
      document.body.classList.remove("ambient-off", "high-contrast");
      this.syncSoundButtons();
      this.sound.play("click");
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
        ui.measure.focus();
      } else if (this.status === "gameOver" || this.status === "gameWon") {
        this.retryLevel();
      }
    }

    retryLevel() {
      if (!["levelClear", "gameOver", "gameWon"].includes(this.status)) return;
      this.score = this.levelScoreStart;
      this.levelRatings[this.levelIndex] = null;
      this.startLevel(this.levelIndex);
      ui.mainMenu.classList.add("hidden");
      ui.mainMenu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("menu-open");
      ui.measure.focus();
    }

    restart() {
      this.levelIndex = 0;
      this.level = LEVELS[0];
      this.score = 0;
      this.goodParts = 0;
      this.incorrectParts = 0;
      this.mistakes = 0;
      this.combo = 0;
      this.levelRatings = Array(LEVELS.length).fill(null);
      this.status = "playing";
      this.resetLevel();
      ui.overlay.classList.add("hidden");
      ui.overlay.setAttribute("aria-hidden", "true");
      ui.mainMenu.classList.add("hidden");
      ui.mainMenu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("menu-open");
      this.refreshUI();
    }

    resetMeasurement() {
      if (this.status !== "playing" || this.sorting) return;
      this.caliper.reset(this.part.targetWidth, this.part.secondaryTargetWidth ?? null);
      this.draggingNode = null;
      this.dragOffsetX = 0;
      this.sound.play("click");
      this.flash = { text: "MEASUREMENT RESET", color: "#b9c9b0", until: this.elapsed + 1 };
      this.refreshUI();
    }

    resetLevel() {
      this.level = LEVELS[this.levelIndex];
      this.seedAtmosphere();
      this.draggingNode = null;
      this.dragOffsetX = 0;
      this.elapsed = 0;
      this.remaining = this.level.seconds;
      this.acceptedParts = 0;
      this.rejectedParts = 0;
      this.incorrectParts = 0;
      this.incorrectMeasurements = 0;
      this.gameOverReason = null;
      this.measurementStreak = 0;
      this.measurementsAttempted = 0;
      this.accurateMeasurements = 0;
      this.partAccuracyAwarded = false;
      this.partMeasurementPenaltyApplied = false;
      this.partStreakCounted = false;
      this.measurementAt = null;
      this.levelScoreStart = this.score;
      this.levelScorePotential = this.getLevelScorePotential();
      this.levelRating = null;
      this.sorting = null;
      this.partArrival = null;
      this.impactEffects = [];
      this.waterSplashEffects = [];
      this.shakeUntil = 0;
      this.shakeIntensity = 0;
      this.tutorial = this.levelIndex === 0
        ? { stage: "nodeA", nodesMoved: { A: false, B: false } }
        : null;
      this.partDelivered = false;
      this.zonePulse = null;
      this.waterLevel = this.level.waterBase;
      this.hazard = null;
      this.waterHazard = null;
      this.nextHazardAt = this.level.firstHazardAt ?? 8;
      this.nextWaterAt = this.level.firstWaterSurgeAt ?? null;
      this.hazardNumber = 0;
      this.fogUntil = 0;
      this.draftNudgeAt = 0;
      this.sortingObjectives = (this.level.objectives ?? []).map((objective) => ({
        ...objective,
        part: PartFactory.create({
          ...this.level,
          tolerance: objective.tolerance,
          partTypes: [objective.type]
        }),
        completed: false
      }));
      this.part = this.sortingObjectives.length
        ? this.sortingObjectives[0].part
        : PartFactory.create(this.level);
      this.caliper.reset(this.part.targetWidth, this.part.secondaryTargetWidth ?? null);
      if (this.tutorial) {
        this.caliper.nodeA = PART_START_MM - 1;
        this.caliper.nodeB = PART_START_MM + this.part.targetWidth + 1;
        this.caliper.selectNode("A");
      }
      this.beginPartEntry();
      this.flash = null;
    }

    noteTutorialAdjustment(node, previousPosition) {
      if (!this.tutorial || this.tutorial.stage === "sort") return;
      const currentPosition = this.caliper.getNode(node);
      if (Math.abs(currentPosition - previousPosition) < 0.001) return;
      this.tutorial.nodesMoved[node] = true;
      if (this.tutorial.stage === "nodeA" && node === "A") {
        this.tutorial.stage = "nodeB";
      }
      if (this.tutorial.nodesMoved.A && this.tutorial.nodesMoved.B) {
        this.tutorial.stage = "measure";
      }
    }

    adjustSelectedNode(amount) {
      const node = this.caliper.selectedNode;
      const previousPosition = this.caliper.getNode(node);
      this.caliper.adjust(amount);
      if (Math.abs(this.caliper.getNode(node) - previousPosition) > 0.001) {
        this.sound.play("caliper");
      }
      this.noteTutorialAdjustment(node, previousPosition);
    }

    refreshTutorial() {
      if (!this.tutorial) {
        if (this.level.multiNode) {
          ui.tutorialPanel.hidden = false;
          ui.tutorialHeading.textContent = this.level.objectives
            ? "FOUNDRY CHAMPIONSHIP"
            : this.level.charcoalDrafts ? "CHARCOAL DANGER · ADVANCED"
            : "FOUR-POINT MEASUREMENT";
          ui.tutorialStep.textContent = this.level.objectives
            ? "TWO SORTING ORDERS"
            : this.level.charcoalDrafts ? "DRAFT ZONES" : "DUAL WIDTH";
          ui.tutorialInstruction.textContent = this.level.objectives
            ? "Measure and sort the plate and steel-bar orders using each displayed range. Keep all four nodes clear of charcoal hot zones, and wipe the caliper when the 10-second flood surge hits."
            : this.level.charcoalDrafts
              ? "Align A/B to the outer width and C/D to the shoulder. When a hot zone appears, move its named node clear before the gust; safe readings remain possible outside the zone."
            : "Align A/B to the outer casting and C/D to its inset shoulder. Both measured spans must be accurate and correctly classified; select C/D or press C and D to switch jaws.";
        } else if (!ui.tutorialPanel.hidden) {
          ui.tutorialPanel.hidden = true;
        }
        return;
      }
      const instructions = TUTORIAL_INSTRUCTIONS[this.tutorial.stage];
      const message = instructions.message.replace("{quota}", String(this.level.quota));
      if (ui.tutorialPanel.hidden) ui.tutorialPanel.hidden = false;
      ui.tutorialHeading.textContent = "THE BLACKSMITH APPRENTICE";
      if (ui.tutorialStep.textContent !== instructions.step) ui.tutorialStep.textContent = instructions.step;
      if (ui.tutorialInstruction.textContent !== message) ui.tutorialInstruction.textContent = message;
    }

    startLevel(index) {
      this.levelIndex = index;
      this.goodParts = 0;
      this.mistakes = 0;
      this.combo = 0;
      this.resetLevel();
      this.status = "playing";
      ui.overlay.classList.add("hidden");
      ui.overlay.setAttribute("aria-hidden", "true");
      this.sound.play("furnace");
      this.refreshUI();
    }

    measure() {
      if (this.status !== "playing" || this.caliper.measured || this.partArrival) return;
      if (this.tutorial && !["measure", "sort"].includes(this.tutorial.stage)) return;
      if (this.isCaliperInDraftZone()) {
        this.flash = { text: "HOT ZONE · REPOSITION THE CALIPER", color: "#f08a4d", until: this.elapsed + 1.2 };
        this.refreshUI();
        return;
      }
      if (this.elapsed < this.fogUntil) {
        this.sound.play("click");
        this.flash = { text: "WIPE THE GLASS FIRST", color: "#91c5c6", until: this.elapsed + 1.4 };
        return;
      }
      this.caliper.measure();
      if (this.tutorial && this.tutorial.stage === "measure") {
        this.tutorial.stage = "sort";
      }
      const metrics = this.getMeasurementMetrics();
      this.caliper.lastInsideSpec = this.isWithinTolerance(metrics.measuredWidth);
      this.caliper.lastSecondaryInsideSpec = this.level.multiNode
        && this.isWithinTolerance(metrics.secondaryWidth, true);
      this.caliper.lastAccurate = metrics.error <= this.level.accuracy;
      this.caliper.lastClassificationMatches = this.measurementMatchesPart(metrics.measuredWidth, metrics.secondaryWidth);
      this.sound.play(
        this.caliper.lastAccurate && this.caliper.lastClassificationMatches
          ? "measureCorrect"
          : "measureIncorrect"
      );
      this.measurementsAttempted += 1;
      this.measurementAt = this.elapsed;
      const scoring = this.getScoringValues();
      let measurementPoints = 0;
      let measurementPenalty = 0;
      if (this.caliper.lastAccurate) {
        this.accurateMeasurements += 1;
        if (!this.partAccuracyAwarded) {
          measurementPoints += scoring.measurement;
          this.partAccuracyAwarded = true;
        }
      }
      if (this.caliper.lastAccurate && this.caliper.lastClassificationMatches) {
        if (!this.partStreakCounted) {
          this.measurementStreak += 1;
          const streakBonus = Math.min(this.measurementStreak - 1, 10) * scoring.measurementCombo;
          measurementPoints += streakBonus;
          this.partStreakCounted = true;
        }
      } else {
        this.measurementStreak = 0;
        this.combo = 0;
        this.incorrectMeasurements += 1;
        this.mistakes += 1;
        if (!this.partMeasurementPenaltyApplied) {
          measurementPenalty = scoring.measurementPenalty;
          this.partMeasurementPenaltyApplied = true;
        }
        if (this.mistakes >= MAX_MISTAKES) this.endGame("measurement");
      }
      this.score += measurementPoints - measurementPenalty;
      if (!this.caliper.lastAccurate || !this.caliper.lastClassificationMatches) {
        const accuracyAward = measurementPoints ? ` +${measurementPoints}` : "";
        const penalty = measurementPenalty ? ` -${measurementPenalty} PTS` : "";
        this.flash = {
          text: this.caliper.lastAccurate
            ? this.level.multiNode ? "CHECK BOTH TOLERANCE BANDS" : "CHECK TOLERANCE EDGE"
            : "MEASUREMENT WARNING - REALIGN",
          color: "#e5c565",
          until: this.elapsed + 1.5
        };
        this.flash.text += `${accuracyAward}${penalty}`;
      } else if (measurementPoints) {
        this.flash = {
          text: `ACCURATE MEASUREMENT  +${measurementPoints} PTS`,
          color: "#b5c486",
          until: this.elapsed + 1.1
        };
      }
      this.refreshUI();
    }

    getContactErrors() {
      const errors = {
        a: this.caliper.nodeA - PART_START_MM,
        b: this.caliper.nodeB - (PART_START_MM + this.part.exactWidth)
      };
      if (this.level.multiNode) {
        const secondaryStart = PART_START_MM + (this.part.exactWidth - this.part.secondaryExactWidth) / 2;
        errors.c = this.caliper.nodeC - secondaryStart;
        errors.d = this.caliper.nodeD - (secondaryStart + this.part.secondaryExactWidth);
      }
      return errors;
    }

    getMeasurementMetrics() {
      const measuredWidth = this.caliper.reading ?? this.caliper.gap;
      const difference = measuredWidth - this.part.exactWidth;
      const contactErrors = this.getContactErrors();
      const secondaryWidth = this.caliper.secondaryReading ?? this.caliper.secondaryGap;
      const secondaryDifference = this.level.multiNode
        ? secondaryWidth - this.part.secondaryExactWidth
        : 0;
      const errors = [Math.abs(difference), Math.abs(contactErrors.a), Math.abs(contactErrors.b)];
      if (this.level.multiNode) {
        errors.push(
          Math.abs(secondaryDifference),
          Math.abs(contactErrors.c),
          Math.abs(contactErrors.d)
        );
      }
      const error = Math.max(...errors);
      const accuracyWidth = this.level.multiNode
        ? Math.max(this.part.exactWidth, this.part.secondaryExactWidth)
        : this.part.exactWidth;
      const accuracyPercent = Math.round(clamp((1 - error / accuracyWidth) * 100, 0, 100) * 10) / 10;
      return { measuredWidth, difference, secondaryWidth, secondaryDifference, contactErrors, error, accuracyPercent };
    }

    isWithinTolerance(width, secondary = false) {
      const minimum = secondary ? this.part.secondaryMinimumWidth : this.part.minimumWidth;
      const maximum = secondary ? this.part.secondaryMaximumWidth : this.part.maximumWidth;
      return width >= minimum && width <= maximum;
    }

    measurementMatchesPart(measuredWidth, secondaryWidth) {
      const primaryMatches = this.isWithinTolerance(measuredWidth) === this.part.primaryWithinSpec;
      return !this.level.multiNode
        ? primaryMatches
        : primaryMatches && this.isWithinTolerance(secondaryWidth, true) === this.part.secondaryWithinSpec;
    }

    sort(accept) {
      if (this.status !== "playing" || !this.caliper.measured || this.sorting || this.partArrival) return;
      const measuredWithinTolerance = this.isWithinTolerance(this.caliper.reading)
        && (!this.level.multiNode || this.isWithinTolerance(this.caliper.secondaryReading, true));
      const measurementClassificationMatches = this.measurementMatchesPart(
        this.caliper.reading,
        this.caliper.secondaryReading
      );
      const correctDecision = this.caliper.lastAccurate
        && measurementClassificationMatches
        && accept === measuredWithinTolerance;
      const zoneId = accept ? "accepted" : "rejected";
      const zone = SORTING_ZONES[zoneId];
      const part = this.part;
      const timeToSort = this.measurementAt === null
        ? this.getScoringValues().speedWindow
        : Math.max(0, this.elapsed - this.measurementAt);
      const measurementWarning = !this.caliper.lastAccurate
        || !measurementClassificationMatches;
      const width = part.exactWidth * PIXELS_PER_MM;
      const shape = this.getPartShape(part);
      const targetScale = Math.min(0.46, (zone.width - 12) / width, (zone.height - 12) / shape.height);
      const startCenterX = ANCHOR_X + PART_START_MM * PIXELS_PER_MM + width / 2;
      const startCenterY = 299 + shape.top + shape.height / 2;
      const targetCenterX = zone.x + zone.width / 2;
      const targetCenterY = zone.y + zone.height / 2;
      const targetBounds = this.getPartCollisionBounds(part, targetCenterX, targetCenterY, targetScale);
      if (!this.isAabbInside(targetBounds, zone)) {
        console.error(`The ${part.typeName} does not fit in the ${zone.label.toLowerCase()} zone.`);
        this.flash = { text: "SORT ZONE SIZE ERROR", color: "#e5c565", until: this.elapsed + 1.5 };
        return;
      }

      this.sound.play("click");
      this.sorting = {
        part,
        zoneId,
        accept,
        correctDecision,
        measurementWarning,
        measurementAccurate: this.caliper.lastAccurate,
        measurementClassificationMatches,
        measuredWithinTolerance,
        progress: 0,
        centerX: startCenterX,
        centerY: startCenterY,
        startCenterX,
        startCenterY,
        targetCenterX,
        targetCenterY,
        scale: 1,
        targetScale,
        timeToSort
      };
      this.flash = {
        text: correctDecision
          ? `ROUTING TO ${zone.label}`
          : measurementWarning
            ? "CHECK MEASUREMENT - ROUTING"
            : "SORTING DECISION INCORRECT",
        color: correctDecision ? "#a9bd7d" : measurementWarning ? "#e5c565" : "#df7c65",
        until: this.elapsed + SORTING_DURATION
      };
      this.refreshUI();
    }

    getPartShape(part) {
      if (part.type === "rod") return { top: 21, height: 26 };
      if (part.type === "strip") return { top: 24, height: 25 };
      if (part.type === "irregular") return { top: 4, height: 60 };
      return { top: 1, height: 66 };
    }

    getPartCollisionBounds(part, centerX, centerY, scale) {
      const shape = this.getPartShape(part);
      const width = part.exactWidth * PIXELS_PER_MM * scale;
      const height = shape.height * scale;
      return {
        left: centerX - width / 2,
        top: centerY - height / 2,
        width,
        height
      };
    }

    isAabbInside(bounds, zone) {
      return bounds.left >= zone.x
        && bounds.top >= zone.y
        && bounds.left + bounds.width <= zone.x + zone.width
        && bounds.top + bounds.height <= zone.y + zone.height;
    }

    intersectsAabb(bounds, zone) {
      return bounds.left < zone.x + zone.width
        && bounds.left + bounds.width > zone.x
        && bounds.top < zone.y + zone.height
        && bounds.top + bounds.height > zone.y;
    }

    beginPartEntry() {
      const width = this.part.exactWidth * PIXELS_PER_MM;
      const shape = this.getPartShape(this.part);
      const targetCenterX = ANCHOR_X + PART_START_MM * PIXELS_PER_MM + width / 2;
      const targetCenterY = 299 + shape.top + shape.height / 2;
      const scale = 0.42;
      const startCenterX = PART_CONVEYOR.x + width * scale / 2 + 10;
      const startCenterY = PART_CONVEYOR.y + PART_CONVEYOR.height / 2;
      this.partArrival = {
        part: this.part,
        progress: 0,
        startCenterX,
        startCenterY,
        targetCenterX,
        targetCenterY,
        centerX: startCenterX,
        centerY: startCenterY,
        startScale: scale,
        scale,
        opacity: 0.45
      };
    }

    updateMechanicalAnimations(dt) {
      const jawBlend = 1 - Math.exp(-dt * 22);
      for (const node of CALIPER_NODES) {
        const target = this.caliper.getNode(node.toUpperCase());
        const difference = target - this.jawVisual[node];
        this.jawVisual[node] = Math.abs(difference) < 0.005
          ? target
          : this.jawVisual[node] + difference * jawBlend;
      }

      if (this.partArrival) {
        const arrival = this.partArrival;
        arrival.progress = clamp(arrival.progress + dt / (this.level.partEntryDuration ?? 0.72), 0, 1);
        const eased = 1 - (1 - arrival.progress) ** 3;
        arrival.centerX = arrival.startCenterX + (arrival.targetCenterX - arrival.startCenterX) * eased;
        arrival.centerY = arrival.startCenterY + (arrival.targetCenterY - arrival.startCenterY) * eased;
        arrival.scale = arrival.startScale + (1 - arrival.startScale) * eased;
        arrival.opacity = 0.45 + eased * 0.55;
        if (arrival.progress >= 1) this.partArrival = null;
      }

      if (!this.ambientMotion || this.level.staticWorkshop) {
        this.impactEffects.length = 0;
        this.waterSplashEffects.length = 0;
        return;
      }
      for (const effect of this.impactEffects) {
        effect.age += dt;
        for (const spark of effect.sparks) {
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
          spark.vy += 125 * dt;
        }
      }
      this.impactEffects = this.impactEffects.filter((effect) => effect.age < effect.duration);
      for (const effect of this.waterSplashEffects) {
        effect.age += dt;
        for (const drop of effect.drops) {
          drop.x += drop.vx * dt;
          drop.y += drop.vy * dt;
          drop.vy += 180 * dt;
        }
      }
      this.waterSplashEffects = this.waterSplashEffects.filter((effect) => effect.age < effect.duration);
    }

    startScreenShake(intensity = 3, duration = 0.28) {
      const reducedMotion = window.matchMedia
        && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!this.ambientMotion || reducedMotion) return;
      this.shakeStartedAt = this.elapsed;
      this.shakeUntil = Math.max(this.shakeUntil, this.elapsed + duration);
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    createWaterSplash() {
      if (!this.ambientMotion || this.level.staticWorkshop) return;
      const layout = this.getWorkshopLayout();
      const channel = layout.channels[0];
      const originX = channel.x + channel.width / 2;
      const originY = layout.channelY + 25;
      this.waterSplashEffects.push({
        x: originX,
        y: originY,
        age: 0,
        duration: 0.72,
        drops: Array.from({ length: 14 }, () => ({
          x: originX,
          y: originY,
          vx: randomBetween(-100, 100),
          vy: randomBetween(-125, -55),
          size: randomBetween(1, 3)
        }))
      });
    }

    createMetalImpact(zone, correct) {
      const centerX = zone.x + zone.width / 2;
      const centerY = zone.y + zone.height / 2;
      const sparks = [];
      for (let index = 0; index < 9; index += 1) {
        const angle = Math.PI + index / 8 * Math.PI;
        const speed = randomBetween(48, 96);
        sparks.push({
          x: centerX,
          y: centerY - 5,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: randomBetween(1.2, 2.4)
        });
      }
      this.impactEffects.push({
        x: centerX,
        y: centerY,
        age: 0,
        duration: 0.48,
        color: correct ? "#b8ca8a" : "#df876d",
        sparks
      });
    }

    updateSorting(dt) {
      if (!this.sorting) return;
      const sorting = this.sorting;
      sorting.progress = clamp(sorting.progress + dt / SORTING_DURATION, 0, 1);
      const eased = 1 - (1 - sorting.progress) ** 3;
      sorting.centerX = sorting.startCenterX + (sorting.targetCenterX - sorting.startCenterX) * eased;
      sorting.centerY = sorting.startCenterY + (sorting.targetCenterY - sorting.startCenterY) * eased;
      sorting.scale = 1 + (sorting.targetScale - 1) * eased;
      const bounds = this.getPartCollisionBounds(sorting.part, sorting.centerX, sorting.centerY, sorting.scale);
      const zone = SORTING_ZONES[sorting.zoneId];
      const colliding = this.intersectsAabb(bounds, zone);
      const deposited = colliding && this.isAabbInside(bounds, zone);
      if (deposited) {
        this.completeSorting();
      } else if (sorting.progress >= 1) {
        console.error(`The ${sorting.part.typeName} missed the ${zone.label.toLowerCase()} zone.`);
        this.sorting = null;
        this.flash = { text: "SORT ZONE MISS - TRY AGAIN", color: "#e5c565", until: this.elapsed + 1.5 };
        this.refreshUI();
      }
    }

    completeSorting() {
      const sorting = this.sorting;
      if (!sorting) return;
      this.sorting = null;
      this.createMetalImpact(SORTING_ZONES[sorting.zoneId], sorting.correctDecision);
      this.partDelivered = true;
      this.zonePulse = {
        zoneId: sorting.zoneId,
        correct: sorting.correctDecision,
        until: this.elapsed + 1.2
      };
      if (sorting.accept) this.acceptedParts += 1;
      else this.rejectedParts += 1;

      this.sound.play("clank");
      if (sorting.correctDecision) {
        this.sound.play("success");
        this.combo += 1;
        const scoring = this.getScoringValues();
        const comboBonus = Math.min(this.combo - 1, 10) * scoring.sortCombo;
        const sortPoints = scoring.correctSort + comboBonus;
        const fullSpeedTime = scoring.speedWindow * 0.2;
        const speedRatio = clamp(
          (scoring.speedWindow - sorting.timeToSort) / (scoring.speedWindow - fullSpeedTime),
          0,
          1
        );
        const speedBonus = Math.round(scoring.speed * speedRatio);
        this.score += sortPoints + speedBonus;
        this.goodParts += 1;
        const completedObjective = this.sortingObjectives.find((objective) => objective.part === sorting.part);
        if (completedObjective) completedObjective.completed = true;
        this.flash = {
          text: `SORTED  +${sortPoints} · SPEED +${speedBonus}`,
          color: "#b5c486",
          until: this.elapsed + 1.1
        };
        if (this.goodParts >= this.level.quota) {
          this.score += scoring.objective;
          this.levelRating = this.getPerformanceRating();
          this.levelRatings[this.levelIndex] = this.levelRating;
          this.flash = {
            text: `OBJECTIVES COMPLETE  +${scoring.objective} · ${this.levelRating.toUpperCase()}`,
            color: "#b5c486",
            until: this.elapsed + 1.8
          };
          if (this.levelIndex < LEVELS.length - 1) this.unlockLevel(this.levelIndex + 2);
          this.status = "levelClear";
          this.saveLevelRecords();
          this.sound.play("victory");
          this.showOverlay();
        } else {
          this.nextPart();
        }
      } else {
        this.sound.play("mistake");
        this.mistakes += 1;
        this.incorrectParts += 1;
        this.combo = 0;
        this.measurementStreak = 0;
        const penalty = this.getScoringValues().incorrectSort;
        this.score -= penalty;
        const feedback = !sorting.measurementAccurate
          ? "INACCURATE - REALIGN"
          : !sorting.measurementClassificationMatches
            ? (this.level.multiNode ? "CHECK BOTH WIDTHS - REALIGN" : "TOLERANCE EDGE - REALIGN")
            : sorting.measuredWithinTolerance
              ? "IN BAND: ACCEPT"
              : "OUT OF BAND: REJECT";
        this.flash = {
          text: `${feedback}  -${penalty} PTS`,
          color: "#e58365",
          until: this.elapsed + 1.5
        };
        if (this.mistakes >= MAX_MISTAKES) {
          this.endGame("sorting");
        } else {
          this.nextPart();
        }
      }
      this.refreshUI();
    }

    nextPart() {
      const nextObjective = this.sortingObjectives.find((objective) => !objective.completed);
      this.part = nextObjective ? nextObjective.part : PartFactory.create(this.level);
      this.partAccuracyAwarded = false;
      this.partMeasurementPenaltyApplied = false;
      this.partStreakCounted = false;
      this.measurementAt = null;
      this.caliper.reset(this.part.targetWidth, this.part.secondaryTargetWidth ?? null);
      this.partDelivered = false;
      this.beginPartEntry();
    }

    wipeGlass() {
      if (this.status !== "playing" || this.elapsed >= this.fogUntil) return;
      this.fogUntil = this.elapsed;
      [this.hazard, this.waterHazard]
        .filter((hazard) => hazard && hazard.kind === "water" && this.elapsed >= hazard.startsAt)
        .forEach((hazard) => this.awardHazardAvoidance(hazard));
      this.flash = { text: "GLASS CLEARED", color: "#91c5c6", until: this.elapsed + 0.9 };
      this.refreshUI();
    }

    updateHazards(dt) {
      if (this.level.hazards === false && !this.level.waterSurges) {
        this.hazard = null;
        this.waterHazard = null;
        this.fogUntil = 0;
        return;
      }
      if (this.level.waterSurges) {
        this.updateWaterHazard();
        if (this.status !== "playing") return;
      }
      if (this.level.hazards === false) {
        this.hazard = null;
        return;
      }
      const warningLead = this.level.charcoalDrafts ? 2.6 : 2.4;
      if (!this.hazard && this.elapsed >= this.nextHazardAt - warningLead) {
        this.hazardNumber += 1;
        this.hazard = {
          kind: this.level.charcoalDrafts || this.hazardNumber % 2 !== 0 ? "draft" : "water",
          startsAt: this.nextHazardAt,
          endsAt: this.nextHazardAt + (this.level.draftDuration ?? 2.8),
          activated: false,
          fogged: false,
          exposure: 0,
          penalized: false,
          avoided: false
        };
        if (this.level.charcoalDrafts) {
          const candidates = CALIPER_NODES.flatMap((node) => [-1, 1].map((direction) => ({
            node: node.toUpperCase(),
            direction,
            position: this.caliper.getNode(node.toUpperCase()) + direction * 2.2
          }))).filter((candidate) =>
            candidate.position >= 1 && candidate.position <= MAX_SCALE_MM - 1
            && CALIPER_NODES.every((node) =>
              Math.abs(this.caliper.getNode(node.toUpperCase()) - candidate.position) > 1.1
            )
          );
          const candidate = candidates.length
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : {
              node: "A",
              direction: 1,
              position: clamp(this.caliper.getNode("A") + 2.2, 1, MAX_SCALE_MM - 1)
            };
          this.hazard.affectedNode = candidate.node;
          this.hazard.controlPosition = candidate.position;
          this.hazard.driftDirection = candidate.direction;
          this.hazard.zoneRadius = 0.85;
          this.draftNudgeAt = this.hazard.startsAt;
        }
        this.sound.play("alarm");
        if (this.hazard.kind === "draft") this.sound.play("bellows");
      }

      if (!this.hazard) return;
      const hazardActive = this.elapsed >= this.hazard.startsAt;
      if (hazardActive && !this.hazard.activated) {
        this.hazard.activated = true;
        if (this.hazard.kind === "water") {
          this.sound.play("water");
          this.createWaterSplash();
        } else {
          this.sound.play("draft");
        }
        this.startScreenShake(this.hazard.kind === "water" ? 3.2 : 2.4);
      }
      const draftActive = this.hazard.kind === "draft" && hazardActive;
      if (draftActive && this.level.charcoalDrafts) {
        if (!this.hazard.penalized && this.isCaliperInDraftZone()) {
          this.hazard.exposure += dt;
          if (this.hazard.exposure >= 0.45) this.penalizeCharcoalExposure();
        } else {
          this.hazard.exposure = 0;
        }
        if (this.status === "playing" && !this.caliper.measured && this.elapsed >= this.draftNudgeAt) {
          const currentPosition = this.caliper.getNode(this.hazard.affectedNode);
          const remainingDistance = this.hazard.controlPosition - currentPosition;
          if (Math.abs(remainingDistance) > 0.15) {
            const nudge = Math.min(this.level.draftNudge, Math.abs(remainingDistance));
            this.caliper.setNode(
              this.hazard.affectedNode,
              currentPosition + Math.sign(remainingDistance) * nudge
            );
          }
          this.draftNudgeAt = this.elapsed + this.level.draftInterval;
        }
      } else if (draftActive && this.elapsed >= this.draftNudgeAt) {
        if (!this.caliper.measured) {
          const nudge = this.level.draftNudge ?? 0.2;
          this.caliper.adjust(randomBetween(-nudge, nudge));
        }
        this.draftNudgeAt = this.elapsed + (this.level.draftInterval ?? 0.42);
      }
      if (this.hazard.kind === "water" && hazardActive && !this.hazard.fogged) {
        this.fogUntil = Math.max(this.fogUntil, this.hazard.endsAt);
        this.hazard.fogged = true;
      }
      if (this.elapsed >= this.hazard.endsAt) {
        if (this.hazard.kind === "water" && !this.hazard.avoided) {
          this.penalizeHazard(this.hazard, "FLOOD FOOL");
        } else if (!this.hazard.penalized) {
          this.awardHazardAvoidance(this.hazard);
        }
        this.hazard = null;
        this.nextHazardAt = this.elapsed + this.level.hazardInterval + randomBetween(0, 2.5);
        if (this.status !== "playing") return;
      }
    }

    updateWaterHazard() {
      if (!this.waterHazard && this.nextWaterAt !== null && this.elapsed >= this.nextWaterAt - 2.4) {
        this.waterHazard = {
          startsAt: this.nextWaterAt,
          endsAt: this.nextWaterAt + this.level.waterDuration,
          activated: false,
          fogged: false,
          kind: "water",
          penalized: false,
          avoided: false
        };
        this.sound.play("alarm");
      }
      if (!this.waterHazard) return;
      if (this.elapsed >= this.waterHazard.startsAt && !this.waterHazard.fogged) {
        this.fogUntil = Math.max(this.fogUntil, this.waterHazard.endsAt);
        this.waterHazard.fogged = true;
        this.waterHazard.activated = true;
        this.sound.play("water");
        this.createWaterSplash();
        this.startScreenShake(3.2);
      }
      if (this.elapsed >= this.waterHazard.endsAt) {
        if (!this.waterHazard.avoided) {
          this.penalizeHazard(this.waterHazard, "FLOOD FOOL");
        }
        this.waterHazard = null;
        this.nextWaterAt += this.level.waterInterval;
      }
    }

    isCaliperInDraftZone() {
      const hazard = this.hazard;
      if (!this.level.charcoalDrafts || !hazard || hazard.controlPosition === undefined
        || this.elapsed < hazard.startsAt) return false;
      const activeNodes = this.level.multiNode ? CALIPER_NODES : CALIPER_NODES.slice(0, 2);
      return activeNodes.some((node) =>
        Math.abs(this.caliper.getNode(node.toUpperCase()) - hazard.controlPosition) <= hazard.zoneRadius
      );
    }

    penalizeCharcoalExposure() {
      this.penalizeHazard(this.hazard, "DRAFT BURN");
    }

    penalizeHazard(hazard, reason) {
      if (!hazard || hazard.penalized || hazard.avoided) return;
      hazard.penalized = true;
      this.mistakes += 1;
      this.combo = 0;
      this.measurementStreak = 0;
      const penalty = this.getScoringValues().hazardPenalty;
      this.score -= penalty;
      this.sound.play("mistake");
      this.flash = {
        text: `${reason} · -${penalty} PTS · ${MAX_MISTAKES - this.mistakes} MISTAKES LEFT`,
        color: "#f08a4d",
        until: this.elapsed + 1.6
      };
      if (this.mistakes >= MAX_MISTAKES) {
        this.endGame("hazard");
      }
    }

    awardHazardAvoidance(hazard) {
      if (!hazard || hazard.avoided || hazard.penalized || this.elapsed < hazard.startsAt) return;
      hazard.avoided = true;
      const bonus = this.getScoringValues().hazardAvoid;
      this.score += bonus;
      this.flash = {
        text: `HAZARD AVOIDED  +${bonus} PTS`,
        color: "#b5c486",
        until: this.elapsed + 1.2
      };
    }

    updateWaterLevel(dt) {
      const surgeActive = Boolean(
        (this.waterHazard && this.elapsed >= this.waterHazard.startsAt)
        || (this.hazard && this.hazard.kind === "water" && this.elapsed >= this.hazard.startsAt)
      );
      const target = clamp(this.level.waterBase + (surgeActive ? (this.level.waterSurge ?? 26) : 0), 0, 100);
      this.waterLevel += (target - this.waterLevel) * Math.min(1, dt * 1.8);
    }

    frame(timestamp) {
      const dt = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, 0.05) : 0;
      this.lastFrame = timestamp;
      if (this.status === "playing") {
        this.elapsed += dt;
        this.updateHazards(dt);
        this.updateWaterLevel(dt);
        if (this.status === "playing") {
          if (this.sorting) {
            this.updateSorting(dt);
          } else {
            this.remaining = Math.max(0, this.remaining - dt);
          }
        }
        if (this.status === "playing" && !this.sorting && this.remaining <= 0) {
          this.endGame(this.goodParts >= this.level.quota ? "timer" : "objectives");
        }
        this.refreshUI();
      }
      if (this.status !== "menu") {
        this.updateMechanicalAnimations(dt);
        const environmentTime = this.level.staticWorkshop || !this.ambientMotion ? 0 : timestamp / 1000;
        this.draw(environmentTime);
      }
      requestAnimationFrame((time) => this.frame(time));
    }

    endGame(reason) {
      if (this.status !== "playing") return;
      this.status = "gameOver";
      this.gameOverReason = reason;
      this.levelRating = this.getPerformanceRating();
      this.saveLevelRecords();
      this.sound.play("defeat");
      this.showOverlay();
      this.refreshUI();
    }

    refreshResultSummary() {
      const accuracy = this.measurementsAttempted
        ? Math.round(this.accurateMeasurements / this.measurementsAttempted * 100)
        : 0;
      const rating = this.levelRating ?? this.getPerformanceRating();
      ui.finalScore.textContent = this.score.toLocaleString();
      ui.finalAccuracy.textContent = `${accuracy}%`;
      ui.finalCorrectParts.textContent = String(this.goodParts);
      ui.finalIncorrectParts.textContent = String(this.incorrectParts);
      ui.finalRating.textContent = rating.toUpperCase();
      ui.finalRating.className = `rating-${rating.toLowerCase()}`;
    }

    showOverlay() {
      ui.overlay.classList.remove("hidden");
      ui.overlay.setAttribute("aria-hidden", "false");
      if (this.status === "levelClear") {
        const finalLevel = this.levelIndex === LEVELS.length - 1;
        if (finalLevel) {
          this.status = "gameWon";
          ui.overlayKicker.textContent = "FOUNDRY CHAMPIONSHIP · VICTORY";
          ui.overlayTitle.innerHTML = "CHAMPION OF THE<br><em>FOUNDRY</em>";
          ui.overlayMessage.textContent = `Both precision orders cleared the flooded line. You survived rising water and charcoal drafts with a ${this.levelRating} rating.`;
        } else {
          const victories = [
            {
              kicker: "INTRODUCTORY MEASUREMENTS COMPLETE",
              title: "APPRENTICE<br><em>APPROVED.</em>",
              message: `All ${this.level.quota} introductory measurement and sorting tasks are complete.`
            },
            {
              kicker: "QUENCHED FOUNDRY · LINE CLEARED",
              title: "METAL PARTS<br><em>ON SPEC.</em>",
              message: `All ${this.level.quota} required metal parts were sorted correctly.`
            },
            {
              kicker: "HAMMER GALLERY · SHIFT SURVIVED",
              title: "WATER RISING.<br><em>LINE CLEAR.</em>",
              message: `The sorting quota is complete and the rising-water hazards were survived.`
            },
            {
              kicker: "CHARCOAL DANGER · SHIFT SURVIVED",
              title: "DRAFTS SURVIVED.<br><em>LINE CLEAR.</em>",
              message: `The sorting quota is complete and the charcoal-draft limit was not exceeded.`
            }
          ][this.levelIndex];
          ui.overlayKicker.textContent = victories.kicker;
          ui.overlayTitle.innerHTML = victories.title;
          ui.overlayMessage.textContent = `${victories.message} ${this.levelRating} rating · ${this.score.toLocaleString()} total points.`;
        }
        ui.overlayButton.innerHTML = 'NEXT LEVEL <span aria-hidden="true">→</span>';
      } else if (this.status === "gameOver") {
        const failures = {
          measurement: {
            kicker: "MEASUREMENT LIMIT EXCEEDED",
            title: "PRECISION<br><em>LOST.</em>",
            message: `A measurement error exhausted the shared ${MAX_MISTAKES}-mistake limit (${this.incorrectMeasurements} inaccurate readings recorded this shift).`
          },
          hazard: {
            kicker: "CRITICAL HAZARD LIMIT EXCEEDED",
            title: "THE HEARTH<br><em>WON.</em>",
            message: `A critical hazard incident exhausted the shared ${MAX_MISTAKES}-mistake limit.`
          },
          sorting: {
            kicker: "SORTING QUALITY FAILED",
            title: "TOO MUCH<br><em>SCRAP.</em>",
            message: `A sorting error exhausted the shared ${MAX_MISTAKES}-mistake quality limit.`
          },
          objectives: {
            kicker: "SHIFT TIME EXPIRED · OBJECTIVES OPEN",
            title: "THE LINE<br><em>WENT COLD.</em>",
            message: `Time ran out with ${Math.max(0, this.level.quota - this.goodParts)} required sorting objectives unfinished.`
          },
          timer: {
            kicker: "SHIFT TIME EXPIRED",
            title: "THE LINE<br><em>WENT COLD.</em>",
            message: "The shift timer expired before the foundry could close the line."
          }
        }[this.gameOverReason] ?? {
          kicker: "QUALITY CONTROL FAILED",
          title: "THE LINE<br><em>STOPPED.</em>",
          message: "The foundry stopped before the shift was complete."
        };
        ui.overlayKicker.textContent = failures.kicker;
        ui.overlayTitle.innerHTML = failures.title;
        ui.overlayMessage.textContent = `${failures.message} Current rating: ${this.levelRating}.`;
      }

      const hasResults = ["levelClear", "gameOver", "gameWon"].includes(this.status);
      const hasNextLevel = this.status === "levelClear" && this.levelIndex < LEVELS.length - 1;
      ui.overlay.classList.toggle("is-victory", this.status === "levelClear" || this.status === "gameWon");
      ui.overlay.classList.toggle("is-defeat", this.status === "gameOver");
      ui.overlayResults.hidden = !hasResults;
      ui.overlayButton.hidden = !hasNextLevel;
      ui.retryLevelButton.hidden = !hasResults;
      ui.overlayMenuButton.hidden = !hasResults;
      if (hasResults) this.refreshResultSummary();
    }

    refreshUI() {
      const levelNumber = this.levelIndex + 1;
      const low = this.remaining <= 12 && this.status === "playing";
      const partsRemaining = this.level.quota - this.goodParts;
      const { measuredWidth, difference, secondaryWidth, secondaryDifference, contactErrors, error, accuracyPercent } = this.getMeasurementMetrics();
      const readingObscured = !this.caliper.measured && this.elapsed < this.fogUntil;
      const classificationMatches = this.measurementMatchesPart(measuredWidth, secondaryWidth);
      const accurateMeasurement = error <= this.level.accuracy;
      const inTargetBand = this.isWithinTolerance(this.caliper.gap);
      const secondaryInTargetBand = this.level.multiNode && this.isWithinTolerance(this.caliper.secondaryGap, true);
      ui.level.innerHTML = `${String(levelNumber).padStart(2, "0")} <span>/ 05</span>`;
      ui.levelName.textContent = this.level.name;
      ui.championshipObjectives.hidden = this.sortingObjectives.length === 0;
      if (this.sortingObjectives.length > 0) {
        [
          {
            objective: this.sortingObjectives[0],
            card: ui.championshipObjectiveOne,
            name: ui.championshipObjectiveOneName,
            range: ui.championshipObjectiveOneRange,
            status: ui.championshipObjectiveOneStatus
          },
          {
            objective: this.sortingObjectives[1],
            card: ui.championshipObjectiveTwo,
            name: ui.championshipObjectiveTwoName,
            range: ui.championshipObjectiveTwoRange,
            status: ui.championshipObjectiveTwoStatus
          }
        ].forEach(({ objective, card, name, range, status }) => {
          const current = objective.part === this.part;
          name.textContent = objective.part.typeName.replace("TWIN-WIDTH ", "");
          range.textContent = `${formatPreciseMm(objective.part.minimumWidth)}–${formatPreciseMm(objective.part.maximumWidth)} mm`;
          status.textContent = objective.completed ? "SORTED" : current ? "ACTIVE" : "WAITING";
          card.classList.toggle("is-complete", objective.completed);
          card.classList.toggle("is-active", current && !objective.completed);
        });
      }
      ui.progress.innerHTML = LEVELS.map((_, index) => `<span class="${index < this.levelIndex ? "done" : index === this.levelIndex ? "current" : ""}"></span>`).join("");
      ui.progress.setAttribute("aria-valuenow", String(this.levelIndex));
      ui.timer.textContent = this.formatTime(this.remaining);
      ui.timer.parentElement.classList.toggle("time-low", low);
      ui.timerBar.parentElement.setAttribute("aria-valuenow", String(Math.ceil(this.remaining)));
      ui.score.textContent = this.score < 0
        ? `-${String(Math.abs(this.score)).padStart(5, "0")}`
        : String(this.score).padStart(6, "0");
      const completedParts = this.acceptedParts + this.rejectedParts;
      const measurementAccuracy = this.measurementsAttempted
        ? Math.round(this.accurateMeasurements / this.measurementsAttempted * 100)
        : 0;
      ui.parts.textContent = String(completedParts).padStart(2, "0");
      ui.partsRemaining.textContent = String(partsRemaining).padStart(2, "0");
      ui.partsRemainingBar.parentElement.setAttribute("aria-valuemax", String(this.level.quota));
      ui.partsCompletedBar.parentElement.setAttribute("aria-valuemax", String(this.level.quota));
      ui.measurementAccuracy.textContent = this.measurementsAttempted ? `${measurementAccuracy}%` : "—";
      ui.measurementAccuracyTrack.setAttribute("aria-valuenow", String(measurementAccuracy));
      ui.currentLevelProgressTrack.setAttribute("aria-valuemax", String(this.level.quota));
      ui.currentLevelProgressTrack.setAttribute("aria-valuenow", String(this.goodParts));
      ui.levelProgressLabel.textContent = `${this.goodParts} / ${this.level.quota} PARTS`;
      ui.correctParts.textContent = String(this.goodParts).padStart(2, "0");
      ui.incorrectParts.textContent = String(this.incorrectParts).padStart(2, "0");
      ui.performanceRating.textContent = this.levelRating ?? "IN PROGRESS";
      ui.performanceRating.className = `rating-value${this.levelRating ? ` rating-${this.levelRating.toLowerCase()}` : ""}`;
      updateProgressBar(ui.partsRemainingBar, partsRemaining, this.level.quota);
      updateProgressBar(ui.partsCompletedBar, completedParts, this.level.quota);
      updateProgressBar(ui.measurementAccuracyBar, measurementAccuracy, 100);
      updateProgressBar(ui.levelProgressBar, this.goodParts, this.level.quota);
      updateProgressBar(ui.timerBar, this.remaining, this.level.seconds);
      ui.strikes.textContent = Array.from({ length: MAX_MISTAKES }, (_, index) => index < MAX_MISTAKES - this.mistakes ? "●" : "○").join(" ");
      ui.strikes.setAttribute("aria-label", `${MAX_MISTAKES - this.mistakes} mistakes remaining`);
      ui.partType.textContent = this.part.typeName;
      ui.range.innerHTML = `${formatPreciseMm(this.part.minimumWidth)} — ${formatPreciseMm(this.part.maximumWidth)} <small>mm</small>`;
      ui.targetWidth.textContent = `${formatMm(this.part.targetWidth)} mm`;
      ui.minimumWidth.textContent = `${formatPreciseMm(this.part.minimumWidth)} mm`;
      ui.maximumWidth.textContent = `${formatPreciseMm(this.part.maximumWidth)} mm`;
      ui.tolerance.textContent = `±${formatPreciseMm(this.part.tolerance)} mm`;
      ui.secondarySpec.hidden = !this.level.multiNode;
      ui.secondaryMeasurement.hidden = !this.level.multiNode;
      if (this.level.multiNode) {
        ui.secondaryRange.textContent = `${formatPreciseMm(this.part.secondaryMinimumWidth)} — ${formatPreciseMm(this.part.secondaryMaximumWidth)} mm`;
        ui.secondaryTargetWidth.textContent = `${formatMm(this.part.secondaryTargetWidth)} mm`;
        ui.secondaryTolerance.textContent = `±${formatPreciseMm(this.part.secondaryTolerance)} mm`;
        ui.secondaryReading.textContent = readingObscured ? "— mm" : `${formatMm(secondaryWidth)} mm`;
        ui.secondaryDifference.textContent = readingObscured
          ? "— mm"
          : `${secondaryDifference > 0 ? "+" : ""}${secondaryDifference.toFixed(2)} mm`;
        const secondaryState = readingObscured
          ? "OBSCURED"
          : this.caliper.measured
            ? this.isWithinTolerance(secondaryWidth, true) ? "IN TOLERANCE" : "OUT OF TOLERANCE"
            : secondaryInTargetBand ? "IN BAND" : "ADJUST";
        ui.secondaryReadingState.textContent = secondaryState;
        ui.secondaryReadingState.className = `reading-state ${secondaryState === "IN TOLERANCE" || secondaryState === "IN BAND" ? "in-spec" : secondaryState === "OUT OF TOLERANCE" ? "out-spec" : ""}`;
      }
      ui.jaw.textContent = this.level.multiNode
        ? `A–B ${formatMm(this.caliper.gap)} · C–D ${formatMm(this.caliper.secondaryGap)} mm`
        : `${formatMm(this.caliper.gap)} mm`;
      ui.jaw.classList.toggle("dual-span", Boolean(this.level.multiNode));
      ui.caliperHeading.textContent = this.level.charcoalDrafts
        ? "ADVANCED FOUR-NODE CALIPER"
        : this.level.multiNode ? "FOUR-NODE CALIPER" : "TWO-NODE CALIPER";
      ui.nodeAValue.textContent = `${formatMm(this.caliper.nodeA)} mm`;
      ui.nodeBValue.textContent = `${formatMm(this.caliper.nodeB)} mm`;
      ui.nodeCValue.textContent = `${formatMm(this.caliper.nodeC)} mm`;
      ui.nodeDValue.textContent = `${formatMm(this.caliper.nodeD)} mm`;
      ui.nodeCButton.hidden = !this.level.multiNode;
      ui.nodeDButton.hidden = !this.level.multiNode;
      ui.nodeSelectors.classList.toggle("multi-node", Boolean(this.level.multiNode));
      ui.nodeAButton.classList.toggle("is-selected", this.caliper.selectedNode === "A");
      ui.nodeBButton.classList.toggle("is-selected", this.caliper.selectedNode === "B");
      ui.nodeCButton.classList.toggle("is-selected", this.caliper.selectedNode === "C");
      ui.nodeDButton.classList.toggle("is-selected", this.caliper.selectedNode === "D");
      ui.nodeAButton.setAttribute("aria-pressed", String(this.caliper.selectedNode === "A"));
      ui.nodeBButton.setAttribute("aria-pressed", String(this.caliper.selectedNode === "B"));
      ui.nodeCButton.setAttribute("aria-pressed", String(this.caliper.selectedNode === "C"));
      ui.nodeDButton.setAttribute("aria-pressed", String(this.caliper.selectedNode === "D"));
      ui.controlsHint.textContent = this.level.multiNode
        ? `DRAG ANY NODE · A / B / C / D SELECT · ← → REPOSITION · R RESET${this.level.waterSurges ? " · W WIPE FLOOD" : ""}`
        : "DRAG NODES · A / B SELECT · ← → ADJUST · R RESET";
      ui.nodeSelectors.setAttribute("aria-label", this.level.multiNode
        ? "Select A or B for outer width, or C or D for shoulder width."
        : "Select a caliper measurement node.");
      canvas.setAttribute("aria-label", this.level.multiNode
        ? "Interactive four-node vernier caliper. Nodes A and B measure the outer width; nodes C and D measure the centered shoulder width."
        : "Interactive two-node vernier caliper. Nodes A and B measure the part width.");
      ui.caliperSpecStatus.textContent = inTargetBand ? "WITHIN BAND" : "OUTSIDE BAND";
      ui.caliperSpecStatus.className = inTargetBand ? "within-band" : "outside-band";
      const scaleMin = this.part.targetWidth - 1;
      ui.toleranceSafeZone.style.left = `${((1 - this.part.tolerance) / 2) * 100}%`;
      ui.toleranceSafeZone.style.width = `${this.part.tolerance * 100}%`;
      ui.toleranceMarker.style.left = `${clamp(((this.caliper.gap - scaleMin) / 2) * 100, 0, 100)}%`;
      ui.toleranceTrack.setAttribute("aria-valuemin", formatMm(scaleMin));
      ui.toleranceTrack.setAttribute("aria-valuemax", formatMm(this.part.targetWidth + 1));
      ui.toleranceTrack.setAttribute("aria-valuenow", formatMm(this.caliper.gap));
      ui.toleranceTrack.setAttribute("aria-valuetext", `${formatMm(this.caliper.gap)} mm; target ${ui.range.textContent} mm`);
      ui.accuracyValue.textContent = readingObscured
        ? "WIPE GLASS"
        : this.caliper.measured
          ? `${this.caliper.lastAccurate ? "VERIFIED" : "MISALIGNED"} · ${accuracyPercent}%`
          : `${accurateMeasurement ? "CONTACT READY" : "ADJUST"} · ${accuracyPercent}%`;
      const signedError = (error) => `${error > 0 ? "+" : ""}${error.toFixed(2)}`;
      ui.accuracyDetail.textContent = readingObscured
        ? "Measurement hidden until the scale is wiped."
        : this.level.multiNode
          ? `AB Δ ${signedError(difference)} · CD Δ ${signedError(secondaryDifference)} mm · A ${signedError(contactErrors.a)} B ${signedError(contactErrors.b)} C ${signedError(contactErrors.c)} D ${signedError(contactErrors.d)} · limit ${formatPreciseMm(this.level.accuracy)} mm`
          : `Δ ${signedError(difference)} mm · A ${signedError(contactErrors.a)} · B ${signedError(contactErrors.b)} mm · max error ${formatPreciseMm(this.level.accuracy)} mm`;
      updateProgressBar(ui.accuracyBar, readingObscured ? 0 : accuracyPercent, 100);
      ui.accuracyTrack.classList.toggle("is-good", !readingObscured && accurateMeasurement);
      ui.accuracyTrack.classList.toggle("is-poor", !readingObscured && !accurateMeasurement);

      ui.caliperStatusIndicator.className = "caliper-status-row";
      if (this.sorting) {
        const zone = SORTING_ZONES[this.sorting.zoneId];
        ui.caliperStatusValue.textContent = `ROUTING TO ${this.sorting.zoneId.toUpperCase()}`;
        ui.caliperStatusDetail.textContent = `${zone.label} zone collision check in progress.`;
        ui.caliperStatusIndicator.classList.add(this.sorting.correctDecision
          ? "is-ready"
          : this.sorting.measurementWarning
            ? "is-warning"
            : "is-error");
      } else if (this.caliper.measured) {
        ui.caliperStatusValue.textContent = !this.caliper.lastAccurate
          ? "LOCKED · MISALIGNED"
          : classificationMatches
            ? "LOCKED · VERIFIED"
            : "LOCKED · AMBIGUOUS";
        ui.caliperStatusDetail.textContent = this.level.multiNode
          ? `A–B ${formatMm(this.caliper.reading)} mm · C–D ${formatMm(this.caliper.secondaryReading)} mm`
          : `Reading ${formatMm(this.caliper.reading)} mm`;
        ui.caliperStatusIndicator.classList.add(!this.caliper.lastAccurate
          ? "is-error"
          : classificationMatches
            ? "is-ready"
            : "is-warning");
      } else if (this.elapsed < this.fogUntil) {
        ui.caliperStatusValue.textContent = "GLASS OBSCURED";
        ui.caliperStatusDetail.textContent = "Wipe the scale before measuring.";
        ui.caliperStatusIndicator.classList.add("is-warning");
      } else if (accurateMeasurement) {
        ui.caliperStatusValue.textContent = "CONTACT READY";
        ui.caliperStatusDetail.textContent = this.level.multiNode
          ? "Both jaw pairs meet their stepped edges."
          : "Both nodes meet the part edges.";
        ui.caliperStatusIndicator.classList.add("is-ready");
      } else {
        ui.caliperStatusValue.textContent = this.level.multiNode ? "REALIGN BOTH SPANS" : "CHECK JAW CONTACT";
        ui.caliperStatusDetail.textContent = this.level.multiNode
          ? "Check A/B on the outer edge and C/D on the shoulder."
          : "Align both nodes with the part edges.";
        ui.caliperStatusIndicator.classList.add("is-adjusting");
      }

      const waterLevel = Math.round(this.waterLevel);
      ui.waterLevelLabel.textContent = this.level.waterSurges
        ? "WATER CHANNEL LEVEL"
        : this.level.charcoalDrafts ? "DRAFT VALVE PRESSURE" : "WATER CHANNEL LEVEL";
      ui.waterLevelValue.textContent = `${waterLevel}%`;
      updateProgressBar(ui.waterLevelBar, waterLevel, 100);
      ui.waterLevelTrack.classList.toggle("is-high", waterLevel >= 70);
      ui.waterLevelTrack.setAttribute(
        "aria-label",
        this.level.waterSurges || !this.level.charcoalDrafts ? "Water channel level" : "Draft valve pressure"
      );
      const waterSurge = Boolean(
        (this.waterHazard && this.elapsed >= this.waterHazard.startsAt)
        || (this.hazard && this.hazard.kind === "water" && this.elapsed >= this.hazard.startsAt)
      );
      if (this.level.waterSurges) {
        ui.waterLevelStatus.textContent = waterSurge
          ? "SURGE ACTIVE"
          : `NEXT SURGE IN ${Math.max(0, Math.ceil(this.nextWaterAt - this.elapsed))}s`;
      } else if (this.level.charcoalDrafts) {
        ui.waterLevelStatus.textContent = this.hazard
          ? this.elapsed >= this.hazard.startsAt ? "DRAFT VALVE CYCLING" : "GUST WARNING · VALVE ARMED"
          : "BELLOWS STEADY";
      } else if (waterSurge) {
        ui.waterLevelStatus.textContent = "SURGE ACTIVE";
      } else if (this.level.hazards === false) {
        ui.waterLevelStatus.textContent = "STATIC · NO SURGES";
      } else if (waterLevel > this.level.waterBase + 3) {
        ui.waterLevelStatus.textContent = "LEVEL RECEDING";
      } else if (waterLevel >= 70) {
        ui.waterLevelStatus.textContent = "CHANNELS HIGH";
      } else {
        ui.waterLevelStatus.textContent = "CHANNELS STEADY";
      }
      const tutorialReady = !this.tutorial || ["measure", "sort"].includes(this.tutorial.stage);
      ui.measure.disabled = this.status !== "playing" || this.caliper.measured || Boolean(this.partArrival) || !tutorialReady;
      ui.accept.disabled = this.status !== "playing" || !this.caliper.measured || Boolean(this.sorting);
      ui.reject.disabled = this.status !== "playing" || !this.caliper.measured || Boolean(this.sorting);
      ui.wipe.disabled = this.status !== "playing" || this.elapsed >= this.fogUntil;
      ui.wipe.hidden = (this.level.hazards === false && !this.level.waterSurges)
        || (this.level.charcoalDrafts && !this.level.waterSurges);

      if (this.caliper.measured) {
        ui.reading.innerHTML = `${formatMm(this.caliper.reading)}<small> mm</small>`;
        ui.readingState.textContent = this.level.multiNode
          ? `A–B ${this.caliper.lastInsideSpec ? "IN RANGE" : "OUT OF RANGE"}`
          : this.caliper.lastInsideSpec ? "IN TOLERANCE" : "OUT OF TOLERANCE";
        ui.readingState.className = `reading-state ${this.caliper.lastInsideSpec ? "in-spec" : "out-spec"}`;
        ui.hint.textContent = this.caliper.lastAccurate
          ? classificationMatches
            ? this.level.multiNode ? "Both spans match. Sort this casting." : "Reading locked. Sort this casting."
            : this.level.multiNode ? "One or both spans misclassify the part. Press R to remeasure." : "Reading conflicts with the part tolerance. Press R to remeasure."
          : error > this.level.accuracy
            ? "Measurement exceeds the accuracy limit. Press R to realign."
            : "Reading disagrees with the part tolerance. Press R to remeasure.";
        ui.measurementDifference.textContent = `${signedError(difference)} mm`;
      } else if (readingObscured) {
        ui.reading.innerHTML = "—<small> mm</small>";
        ui.readingState.textContent = "OBSCURED";
        ui.readingState.className = "reading-state";
        ui.hint.textContent = "Glass is wet. Wipe it clear to read the scale.";
        ui.measurementDifference.textContent = "— mm";
      } else {
        ui.reading.innerHTML = `${formatMm(measuredWidth)}<small> mm</small>`;
        ui.readingState.textContent = "LIVE";
        ui.readingState.className = "reading-state";
        ui.hint.textContent = this.level.multiNode
          ? "Align A/B to the outer edges and C/D to the raised shoulder."
          : "Align Nodes A and B with the part edges.";
        ui.measurementDifference.textContent = `${signedError(difference)} mm`;
      }
      this.refreshTutorial();
      this.refreshHazard();
      this.refreshWaterSurgeStatus();
    }

    refreshWaterSurgeStatus() {
      ui.waterSurgeStatus.hidden = !this.level.waterSurges;
      if (!this.level.waterSurges) return;
      const hazard = this.waterHazard;
      const active = Boolean(hazard && this.elapsed >= hazard.startsAt);
      ui.waterSurgeStatus.className = `water-surge-status ${active ? "active" : hazard ? "warning" : ""}`;
      ui.waterSurgeIcon.textContent = active ? "≈" : hazard ? "!" : "⌁";
      ui.waterSurgeTitle.textContent = active
        ? "RISING WATER · ACTIVE"
        : hazard ? "WATER SURGE WARNING" : "CHANNELS STEADY";
      ui.waterSurgeMessage.textContent = active
        ? "Scale submerged. Press W to clear it."
        : hazard ? "A surge is imminent. Prepare to wipe the scale." : "Water rises every 10 seconds.";
      const countdown = hazard
        ? active ? hazard.endsAt - this.elapsed : hazard.startsAt - this.elapsed
        : this.nextWaterAt - this.elapsed;
      ui.waterSurgeCountdown.textContent = `${Math.max(0, Math.ceil(countdown))}s`;
    }

    refreshHazard() {
      ui.hazard.className = "hazard-status";
      if (this.level.hazards === false && !this.level.waterSurges) {
        ui.hazardIcon.textContent = "✓";
        ui.hazardTitle.textContent = "APPRENTICE TRAINING";
        ui.hazardMessage.textContent = "No charcoal drafts or rising water hazards.";
        ui.hazardCountdown.textContent = "OFF";
        return;
      }
      if (this.level.hazards === false && this.level.waterSurges) {
        const hazard = this.waterHazard;
        const active = Boolean(hazard && this.elapsed >= hazard.startsAt);
        ui.hazard.classList.add("water");
        if (active || hazard) ui.hazard.classList.add(active ? "active" : "warning");
        ui.hazardIcon.textContent = active ? "≈" : hazard ? "!" : "⌁";
        ui.hazardTitle.textContent = active
          ? "RISING WATER SURGE"
          : hazard ? "WATER SURGE WARNING" : "CHANNELS STEADY";
        ui.hazardMessage.textContent = active
          ? "The rising channel fogs the scale. Wipe it clear."
          : hazard ? "Water is climbing. Prepare to wipe the scale." : "A surge rises every 10 seconds.";
        const nextChange = hazard
          ? active ? hazard.endsAt : hazard.startsAt
          : this.nextWaterAt;
        ui.hazardCountdown.textContent = `${Math.max(0, Math.ceil(nextChange - this.elapsed))}s`;
        return;
      }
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
      if (this.level.charcoalDrafts) {
        const safe = active && !this.isCaliperInDraftZone();
        ui.hazard.classList.add("charcoal");
        ui.hazardIcon.textContent = active ? "✹" : "!";
        ui.hazardTitle.textContent = active
          ? safe ? "DRAFT ZONE EVADED" : "DYING CHARCOAL DRAFT"
          : `DRAFT WARNING · NODE ${this.hazard.affectedNode}`;
        ui.hazardMessage.textContent = active
          ? safe ? "Controls clear. Measure safely or realign after the gust." : `Move Node ${this.hazard.affectedNode} clear of the glowing rail zone.`
          : `Hot zone marked. Select Node ${this.hazard.affectedNode} and move it away before the gust.`;
        ui.hazardCountdown.textContent = `${Math.max(0, Math.ceil((active ? this.hazard.endsAt : this.hazard.startsAt) - this.elapsed))}s`;
        return;
      }
      if (kind === "water") {
        ui.hazardIcon.textContent = "≈";
        ui.hazardTitle.textContent = active
          ? this.level.multiNode ? "RISING WATER SURGE" : "WATER ON THE GLASS"
          : this.level.multiNode ? "QUENCH SURGE INCOMING" : "STEAM BUILDING";
        ui.hazardMessage.textContent = active
          ? this.level.multiNode ? "The rising channel fogs the scale. Wipe it clear." : "W will clear the blurred scale."
          : this.level.multiNode ? "Water is climbing toward the measuring rail." : "A splash is about to fog your scale.";
      } else {
        ui.hazardIcon.textContent = "↗";
        ui.hazardTitle.textContent = active
          ? this.level.multiNode ? "DYING CHARCOAL DRAFT" : "CHARCOAL DRAFT"
          : this.level.multiNode ? "CROSS-DRAFT APPROACHING" : "DRAFT APPROACHING";
        ui.hazardMessage.textContent = active
          ? this.level.multiNode ? "The wind can shove your selected jaw. Recheck both spans." : "The selected node is being nudged."
          : this.level.multiNode ? "Secure all four jaws before the hot-air gust." : "Secure both nodes; hot air is shifting.";
      }
      ui.hazardCountdown.textContent = `${Math.max(0, Math.ceil((active ? this.hazard.endsAt : this.hazard.startsAt) - this.elapsed))}s`;
    }

    formatTime(seconds) {
      const wholeSeconds = Math.ceil(seconds);
      return `${String(Math.floor(wholeSeconds / 60)).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
    }

    draw(time) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.save();
      if (this.elapsed < this.shakeUntil && this.ambientMotion) {
        const progress = clamp(
          (this.elapsed - this.shakeStartedAt) / Math.max(0.01, this.shakeUntil - this.shakeStartedAt),
          0,
          1
        );
        const decay = 1 - progress;
        const offsetX = Math.sin(time * 73) * this.shakeIntensity * decay;
        const offsetY = Math.cos(time * 61) * this.shakeIntensity * 0.55 * decay;
        ctx.translate(offsetX, offsetY);
      }
      this.drawBackground(time);
      this.drawWorkshop(time);
      this.drawSortingZones();
      this.drawAtmosphere(time);
      this.drawWaterSplashes();
      this.drawSceneLabels();
      this.drawPart(time);
      this.drawMetalImpacts();
      this.drawCaliper(time);
      this.drawCharcoalDraft(time);
      this.drawStatus(time);
      if (this.elapsed < this.fogUntil && this.status === "playing") this.drawWaterFog(time);
      ctx.restore();
    }

    drawBackground(time) {
      const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      gradient.addColorStop(0, "#302d28");
      gradient.addColorStop(0.62, "#252522");
      gradient.addColorStop(1, "#171918");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = "#2d2b26";
      ctx.fillRect(0, 0, WIDTH, 414);
      for (let row = 0, y = 12; y < 414; row += 1, y += 25) {
        ctx.strokeStyle = row % 2 ? "rgba(11, 13, 12, .32)" : "rgba(12, 14, 13, .47)";
        ctx.lineWidth = row % 5 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
        const offset = row % 2 ? 0 : 35;
        for (let x = offset; x < WIDTH; x += 70) {
          ctx.beginPath();
          ctx.moveTo(x, y - 25);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }

      const { forge } = this.getWorkshopLayout();
      const glow = ctx.createRadialGradient(
        forge.x + forge.width * 0.52, forge.y + forge.height * 0.65, 8,
        forge.x + forge.width * 0.52, forge.y + forge.height * 0.65, 310
      );
      glow.addColorStop(0, `rgba(255, 115, 43, ${0.19 + Math.sin(time * 2.6) * 0.025})`);
      glow.addColorStop(0.45, "rgba(190, 73, 34, .10)");
      glow.addColorStop(1, "rgba(124, 51, 30, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, 420);
    }

    drawWorkshop(time) {
      const layout = this.getWorkshopLayout();
      this.drawPlatform(layout);
      this.drawConveyor(time);
      this.drawWaterChannels(layout, time);
      this.drawOverheadPipes(layout);
      this.drawFurnace(time);
      this.drawBellows(layout.bellows, time);
      this.drawAnvil(layout.anvil, time);
      this.drawToolRack(layout.rack);
      this.drawControlPanel(layout.console, time);
      this.drawGantry(layout.gantry, time);
      this.drawWorkshopFeature(layout, time);
    }

    drawAtmosphere(time) {
      this.smoke.forEach((puff) => {
        const life = (time * puff.speed * 0.025 + puff.phase) % 1;
        const x = puff.x + Math.sin(time * 0.7 + puff.phase * 9) * puff.sway * life;
        const y = puff.y - life * 48;
        const size = puff.size + life * 17;
        const alpha = (1 - life) * 0.16;
        ctx.fillStyle = `rgba(125, 127, 120, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(x, y, size * 0.83, size * 0.52, 0, 0, Math.PI * 2);
        ctx.ellipse(x + size * 0.48, y + size * 0.16, size * 0.62, size * 0.43, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      this.particles.forEach((spark) => {
        const life = (time * spark.speed * 0.035 + spark.phase) % 1;
        const x = spark.x + Math.sin(time * 2.1 + spark.phase * 7) * (8 + life * 15);
        const y = spark.y - life * 130;
        const alpha = (1 - life) * (0.28 + Math.sin(time * 9 + spark.phase * 12) * 0.1);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.strokeStyle = "#ffb25f";
        ctx.lineWidth = spark.size > 1.6 ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 1.5, y - spark.size * 3);
        ctx.stroke();
        ctx.fillStyle = "#ff8c43";
        ctx.beginPath();
        ctx.arc(x, y, spark.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    drawWaterSplashes() {
      if (!this.waterSplashEffects.length || !this.ambientMotion || this.level.staticWorkshop) return;
      ctx.save();
      for (const effect of this.waterSplashEffects) {
        const progress = effect.age / effect.duration;
        const alpha = 1 - progress;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "rgba(140, 218, 223, .8)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(effect.x, effect.y, 5 + progress * 24, 2 + progress * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#9ce3e5";
        for (const drop of effect.drops) {
          ctx.beginPath();
          ctx.arc(drop.x, drop.y, drop.size * alpha, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawPlatform(layout) {
      const top = layout.platformY;
      const floor = ctx.createLinearGradient(0, top, 0, HEIGHT);
      floor.addColorStop(0, "#4a4b45");
      floor.addColorStop(0.11, "#303330");
      floor.addColorStop(1, "#1c201e");
      ctx.fillStyle = floor;
      ctx.fillRect(0, top, WIDTH, HEIGHT - top);
      ctx.fillStyle = "#717168";
      ctx.fillRect(0, top, WIDTH, 3);
      ctx.fillStyle = "#242724";
      ctx.fillRect(0, top + 8, WIDTH, 2);

      for (let x = 18; x < WIDTH; x += 88) {
        ctx.fillStyle = "#9c9885";
        ctx.beginPath();
        ctx.arc(x, top + 16, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#353733";
        ctx.beginPath();
        ctx.arc(x, top + 16, 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(178, 172, 151, .08)";
        ctx.beginPath();
        ctx.moveTo(x + 13, top + 4);
        ctx.lineTo(x + 76, top + 4);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(8, 10, 9, .34)";
      ctx.fillRect(0, top + 34, WIDTH, 2);
      ctx.fillStyle = "rgba(187, 112, 62, .08)";
      ctx.fillRect(0, top + 3, WIDTH, 3);
    }

    drawConveyor(time) {
      const { x, y, width, height } = PART_CONVEYOR;
      ctx.fillStyle = "rgba(0, 0, 0, .45)";
      ctx.fillRect(x - 4, y + height - 2, width + 8, 8);
      ctx.fillStyle = "#252a28";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = "#69716b";
      ctx.fillRect(x, y, width, 3);
      ctx.fillStyle = "#171b19";
      ctx.fillRect(x + 2, y + 5, width - 4, 17);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 3, y + 6, width - 6, 15);
      ctx.clip();
      const spacing = 32;
      const offset = (time * 54) % spacing;
      ctx.fillStyle = "#77796f";
      for (let markX = x - spacing + offset; markX < x + width; markX += spacing) {
        ctx.fillRect(markX, y + 8, 15, 2);
        ctx.fillRect(markX + 5, y + 14, 15, 2);
      }
      ctx.restore();
      ctx.fillStyle = "#4a504b";
      ctx.fillRect(x, y + 23, width, 4);
      for (const rollerX of [x + 9, x + width - 9]) {
        ctx.fillStyle = "#929387";
        ctx.beginPath();
        ctx.arc(rollerX, y + height / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#3e4541";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rollerX, y + height / 2, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        for (let spoke = 0; spoke < 4; spoke += 1) {
          const angle = time * 2.4 + spoke * Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(rollerX, y + height / 2);
          ctx.lineTo(rollerX + Math.cos(angle) * 4, y + height / 2 + Math.sin(angle) * 4);
          ctx.stroke();
        }
      }
    }

    drawWaterChannels(layout, time) {
      layout.channels.forEach((channel, index) => {
        const { x, width } = channel;
        const y = layout.channelY + (index % 2) * 3;
        const depth = 5 + this.waterLevel * 0.24;
        const surfaceY = y + 32 - depth;
        const water = ctx.createLinearGradient(0, y, 0, y + 34);
        water.addColorStop(0, this.waterLevel >= 70 ? "#365355" : "#273b3b");
        water.addColorStop(0.32, "#152b2d");
        water.addColorStop(1, "#101c1d");
        ctx.fillStyle = "#575951";
        ctx.fillRect(x, y - 5, width, 7);
        ctx.fillStyle = water;
        ctx.fillRect(x + 4, surfaceY, width - 8, depth);
        ctx.fillStyle = "#888675";
        ctx.fillRect(x, y - 5, width, 2);
        ctx.fillStyle = "rgba(120, 194, 193, .46)";
        ctx.fillRect(x + 4, surfaceY, width - 8, 1);
        ctx.strokeStyle = "rgba(114, 188, 189, .25)";
        ctx.lineWidth = 1;
        for (let wave = 0; wave < 3; wave += 1) {
          const waveX = x + ((time * (28 + wave * 8) + wave * 92) % Math.max(width - 28, 1));
          const waveY = surfaceY + 4 + wave * Math.min(5, depth / 4);
          ctx.beginPath();
          ctx.moveTo(waveX, waveY);
          ctx.quadraticCurveTo(waveX + 8, waveY - 2, waveX + 16, waveY);
          ctx.quadraticCurveTo(waveX + 24, waveY + 2, waveX + 32, waveY);
          ctx.stroke();
        }
        for (let bolt = x + 17; bolt < x + width - 10; bolt += 70) {
          ctx.fillStyle = "#9b9987";
          ctx.beginPath();
          ctx.arc(bolt, y - 2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    drawOverheadPipes(layout) {
      const { forge } = layout;
      ctx.fillStyle = "#1b1d1b";
      ctx.fillRect(18, 54, WIDTH - 36, 10);
      ctx.fillStyle = "#5b5c53";
      ctx.fillRect(18, 54, WIDTH - 36, 3);
      ctx.fillStyle = "#282b28";
      ctx.fillRect(33, 64, 13, 327);
      ctx.fillRect(WIDTH - 46, 64, 13, 327);
      ctx.fillStyle = "#66645a";
      ctx.fillRect(35, 64, 3, 327);
      ctx.fillRect(WIDTH - 44, 64, 3, 327);

      const pipeX = forge.x + forge.width * 0.48;
      ctx.fillStyle = "#252a29";
      ctx.fillRect(pipeX, 0, 22, forge.y + 44);
      ctx.fillStyle = "#565b55";
      ctx.fillRect(pipeX + 3, 0, 3, forge.y + 38);
      ctx.fillStyle = "#111413";
      ctx.fillRect(pipeX - 7, Math.max(0, forge.y - 23), 36, 9);
      ctx.fillStyle = "#66675e";
      ctx.fillRect(pipeX - 8, forge.y + 35, 39, 5);
      ctx.fillStyle = "#343733";
      ctx.fillRect(107, 66, 12, 115);
      ctx.fillRect(106, 66, 27, 8);
      ctx.fillStyle = "#707064";
      ctx.fillRect(108, 167, 10, 4);
    }

    drawFurnace(time) {
      const { forge } = this.getWorkshopLayout();
      const { x, y, width: w, height: h } = forge;
      const pulse = 0.92 + Math.sin(time * 3.2) * 0.08;
      const chimneyX = x + w * 0.36;
      const chimneyW = w * 0.29;
      const mouthX = x + w * 0.15;
      const mouthY = y + h * 0.34;
      const mouthW = w * 0.7;
      const mouthH = h * 0.46;

      ctx.fillStyle = "#222320";
      ctx.fillRect(chimneyX - 11, 0, chimneyW + 22, y + 41);
      ctx.fillStyle = "#4a4941";
      ctx.fillRect(chimneyX - 11, 0, 4, y + 40);
      ctx.fillStyle = "#151715";
      ctx.fillRect(chimneyX - 17, Math.max(0, y - 13), chimneyW + 34, 12);
      ctx.fillStyle = "#77746a";
      ctx.fillRect(chimneyX - 17, y + 29, chimneyW + 34, 4);
      ctx.fillStyle = "#373832";
      ctx.fillRect(chimneyX - 15, y + 41, chimneyW + 30, 12);

      ctx.fillStyle = "#292922";
      ctx.fillRect(x - 8, y + h - 15, w + 16, 24);
      ctx.fillStyle = "#6b5945";
      ctx.fillRect(x - 8, y + h - 16, w + 16, 4);
      ctx.fillStyle = "#34332d";
      ctx.fillRect(x, y, w, h - 8);
      ctx.fillStyle = "#5b4938";
      ctx.fillRect(x + 5, y + 4, w - 10, h - 13);
      ctx.fillStyle = "#352f27";
      ctx.fillRect(x + 11, y + 9, w - 22, h - 24);

      for (let row = 0; row < 5; row += 1) {
        const brickY = y + 15 + row * 22;
        ctx.strokeStyle = "rgba(159, 119, 80, .25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 8, brickY);
        ctx.lineTo(x + w - 8, brickY);
        ctx.stroke();
        const start = row % 2 ? x + 16 : x + 32;
        for (let bx = start; bx < x + w - 10; bx += 42) {
          ctx.beginPath();
          ctx.moveTo(bx, brickY - 22);
          ctx.lineTo(bx, brickY);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "#171816";
      ctx.fillRect(mouthX - 5, mouthY - 5, mouthW + 10, mouthH + 10);
      ctx.strokeStyle = "#887050";
      ctx.lineWidth = 3;
      ctx.strokeRect(mouthX - 4, mouthY - 4, mouthW + 8, mouthH + 8);
      const fire = ctx.createRadialGradient(
        x + w * 0.51, mouthY + mouthH * 0.58, 2,
        x + w * 0.51, mouthY + mouthH * 0.58, w * 0.56
      );
      fire.addColorStop(0, `rgba(255, 211, 116, ${0.83 * pulse})`);
      fire.addColorStop(0.25, `rgba(255, 125, 43, ${0.82 * pulse})`);
      fire.addColorStop(0.64, "rgba(194, 58, 29, .72)");
      fire.addColorStop(1, "rgba(55, 24, 19, .45)");
      ctx.fillStyle = fire;
      ctx.fillRect(mouthX, mouthY, mouthW, mouthH);

      ctx.fillStyle = "#241916";
      ctx.beginPath();
      ctx.moveTo(mouthX + 2, mouthY + mouthH);
      ctx.lineTo(mouthX + mouthW - 2, mouthY + mouthH);
      ctx.lineTo(mouthX + mouthW - 2, mouthY + mouthH * 0.68);
      ctx.lineTo(mouthX + mouthW * 0.78, mouthY + mouthH * 0.8);
      ctx.lineTo(mouthX + mouthW * 0.63, mouthY + mouthH * 0.66);
      ctx.lineTo(mouthX + mouthW * 0.46, mouthY + mouthH * 0.83);
      ctx.lineTo(mouthX + mouthW * 0.25, mouthY + mouthH * 0.7);
      ctx.lineTo(mouthX + 2, mouthY + mouthH * 0.82);
      ctx.closePath();
      ctx.fill();

      for (let coal = 0; coal < 7; coal += 1) {
        const coalX = mouthX + 10 + coal * (mouthW - 22) / 6;
        const coalY = mouthY + mouthH * (0.82 + Math.sin(time * 2 + coal) * 0.025);
        ctx.fillStyle = coal % 2 ? "#ee7435" : "#ffad4c";
        ctx.beginPath();
        ctx.ellipse(coalX, coalY, 4 + (coal % 3), 2.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      const flameX = x + w * 0.5;
      const flameBase = mouthY + mouthH * 0.75;
      const flameHeight = mouthH * (0.43 + Math.sin(time * 5.2) * 0.045);
      ctx.fillStyle = "rgba(255, 198, 91, .9)";
      ctx.beginPath();
      ctx.moveTo(flameX - w * 0.16, flameBase);
      ctx.quadraticCurveTo(flameX - w * 0.24, flameBase - flameHeight * 0.52, flameX - w * 0.08, flameBase - flameHeight);
      ctx.quadraticCurveTo(flameX - w * 0.02, flameBase - flameHeight * 0.57, flameX + w * 0.01, flameBase - flameHeight * 0.9);
      ctx.quadraticCurveTo(flameX + w * 0.13, flameBase - flameHeight * 0.46, flameX + w * 0.2, flameBase);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff0a7";
      ctx.beginPath();
      ctx.moveTo(flameX - w * 0.07, flameBase);
      ctx.quadraticCurveTo(flameX - w * 0.11, flameBase - flameHeight * 0.38, flameX, flameBase - flameHeight * 0.72);
      ctx.quadraticCurveTo(flameX + w * 0.09, flameBase - flameHeight * 0.34, flameX + w * 0.09, flameBase);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#181a18";
      ctx.fillRect(x + 7, y + h - 27, w - 14, 13);
      ctx.fillStyle = "#746449";
      ctx.fillRect(x + 11, y + h - 26, w - 22, 3);
      ctx.fillStyle = `rgba(255, 136, 54, ${0.65 + Math.sin(time * 4) * 0.14})`;
      ctx.fillRect(x + w * 0.31, y + h - 24, w * 0.38, 2);

      for (const [boltX, boltY] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 20], [x + w - 9, y + h - 20]]) {
        ctx.fillStyle = "#b29a73";
        ctx.beginPath();
        ctx.arc(boltX, boltY, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#c9b99a";
      ctx.font = "8px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("CINDER HEARTH", x + w / 2, y + 17);
      ctx.fillStyle = "#ef9a53";
      ctx.fillText(`${960 + Math.round(Math.sin(time * 1.7) * 12)}°`, x + w / 2, y + 31);
      ctx.textAlign = "left";
    }

    drawBellows(bellows, time) {
      const { x, y, scale } = bellows;
      const s = scale;
      const breath = Math.sin(time * 2.6) * 5 * s;
      ctx.fillStyle = "rgba(0, 0, 0, .35)";
      ctx.fillRect(x + 5, y + 65 * s, 119 * s, 7 * s);
      ctx.fillStyle = "#30251d";
      ctx.fillRect(x + 9 * s, y + 55 * s, 103 * s, 13 * s);
      ctx.fillStyle = "#72503a";
      ctx.fillRect(x + 16 * s, y + 7 * s, 14 * s, 52 * s);
      ctx.fillRect(x + 82 * s + breath, y + 6 * s, 14 * s, 53 * s);
      ctx.fillStyle = "#3e2e24";
      ctx.beginPath();
      ctx.moveTo(x + 30 * s, y + 10 * s);
      ctx.lineTo(x + (79 + breath) * s, y + 10 * s);
      ctx.lineTo(x + (83 + breath) * s, y + 55 * s);
      ctx.lineTo(x + 29 * s, y + 55 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#815538";
      ctx.beginPath();
      ctx.moveTo(x + 31 * s, y + 12 * s);
      ctx.lineTo(x + (79 + breath) * s, y + 12 * s);
      ctx.lineTo(x + (81 + breath) * s, y + 52 * s);
      ctx.lineTo(x + 30 * s, y + 52 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#32251d";
      ctx.lineWidth = 3 * s;
      for (let fold = 0; fold < 5; fold += 1) {
        const foldX = x + (37 + fold * 9 + breath * fold / 5) * s;
        ctx.beginPath();
        ctx.moveTo(foldX, y + 13 * s);
        ctx.lineTo(foldX - 3 * s, y + 51 * s);
        ctx.stroke();
      }
      ctx.fillStyle = "#777366";
      ctx.fillRect(x + 3 * s, y + 2 * s, 111 * s, 5 * s);
      ctx.fillStyle = "#393a34";
      ctx.fillRect(x + 8 * s, y, 101 * s, 4 * s);
      ctx.strokeStyle = "#b18a58";
      ctx.lineWidth = 3 * s;
      ctx.save();
      ctx.translate(x + 12 * s, y + 3 * s);
      ctx.rotate(Math.sin(time * 2.6) * 0.58);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-23 * s, -8 * s);
      ctx.lineTo(-32 * s, -8 * s);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#9b7a50";
      ctx.beginPath();
      ctx.arc(x + 12 * s, y + 3 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d18b4e";
      ctx.fillRect(x + 106 * s, y + 19 * s, 11 * s, 7 * s);
      ctx.fillStyle = "#54564d";
      ctx.fillRect(x + 112 * s, y + 16 * s, 6 * s, 13 * s);
    }

    drawAnvil(anvil, time) {
      const { x, y, scale: s } = anvil;
      ctx.fillStyle = "rgba(0, 0, 0, .32)";
      ctx.fillRect(x - 4 * s, y + 51 * s, 105 * s, 10 * s);
      ctx.fillStyle = "#463a30";
      ctx.fillRect(x + 29 * s, y + 31 * s, 37 * s, 26 * s);
      ctx.fillStyle = "#565951";
      ctx.beginPath();
      ctx.moveTo(x + 17 * s, y + 19 * s);
      ctx.lineTo(x + 80 * s, y + 19 * s);
      ctx.lineTo(x + 72 * s, y + 34 * s);
      ctx.lineTo(x + 63 * s, y + 39 * s);
      ctx.lineTo(x + 34 * s, y + 39 * s);
      ctx.lineTo(x + 24 * s, y + 32 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#85887f";
      ctx.beginPath();
      ctx.moveTo(x + 6 * s, y + 17 * s);
      ctx.lineTo(x + 20 * s, y + 11 * s);
      ctx.lineTo(x + 76 * s, y + 11 * s);
      ctx.lineTo(x + 93 * s, y + 17 * s);
      ctx.lineTo(x + 78 * s, y + 24 * s);
      ctx.lineTo(x + 23 * s, y + 24 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#adb0a5";
      ctx.fillRect(x + 20 * s, y + 11 * s, 56 * s, 3 * s);
      ctx.fillStyle = "#585c55";
      ctx.beginPath();
      ctx.moveTo(x + 32 * s, y + 39 * s);
      ctx.lineTo(x + 64 * s, y + 39 * s);
      ctx.lineTo(x + 76 * s, y + 55 * s);
      ctx.lineTo(x + 20 * s, y + 55 * s);
      ctx.closePath();
      ctx.fill();
      const billet = ctx.createLinearGradient(x + 34 * s, y, x + 68 * s, y + 8 * s);
      billet.addColorStop(0, "#b94c26");
      billet.addColorStop(0.5, "#ffd071");
      billet.addColorStop(1, "#d94e25");
      ctx.fillStyle = billet;
      ctx.fillRect(x + 37 * s, y + 7 * s + Math.sin(time * 3) * s, 28 * s, 5 * s);
      ctx.fillStyle = "#fff0b0";
      ctx.fillRect(x + 42 * s, y + 8 * s + Math.sin(time * 3) * s, 18 * s, 1.5 * s);
      ctx.fillStyle = "#7a6650";
      ctx.fillRect(x - 1 * s, y + 55 * s, 99 * s, 5 * s);
    }

    drawToolRack(rack) {
      const { x, y, width } = rack;
      ctx.fillStyle = "rgba(0, 0, 0, .3)";
      ctx.fillRect(x + 6, y + 57, width, 7);
      ctx.fillStyle = "#343832";
      ctx.fillRect(x, y, width, 7);
      ctx.fillStyle = "#888477";
      ctx.fillRect(x + 3, y, width - 6, 2);
      for (let hook = x + 12; hook < x + width - 5; hook += 28) {
        ctx.strokeStyle = "#8b806d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hook, y + 6);
        ctx.lineTo(hook, y + 14);
        ctx.quadraticCurveTo(hook, y + 21, hook + 6, y + 21);
        ctx.stroke();
      }
      const tools = Math.max(3, Math.floor(width / 40));
      for (let tool = 0; tool < tools; tool += 1) {
        const tx = x + 19 + tool * ((width - 35) / Math.max(1, tools - 1));
        ctx.strokeStyle = tool % 2 ? "#a6784d" : "#72766e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx, y + 20);
        ctx.lineTo(tx + (tool % 2 ? 2 : -2), y + 51);
        ctx.stroke();
        ctx.fillStyle = tool % 2 ? "#888478" : "#b18d62";
        ctx.fillRect(tx - 6, y + 17, 13, 6);
        ctx.fillRect(tool % 2 ? tx + 5 : tx - 8, y + 14, 4, 10);
      }
      ctx.fillStyle = "#b7814c";
      ctx.fillRect(x + 2, y + 7, 3, 8);
      ctx.fillRect(x + width - 5, y + 7, 3, 8);
    }

    drawControlPanel(panel, time) {
      const { x, y } = panel;
      ctx.fillStyle = "#161917";
      ctx.fillRect(x + 4, y + 5, 73, 103);
      ctx.fillStyle = "#454840";
      ctx.fillRect(x, y, 73, 103);
      ctx.fillStyle = "#65665b";
      ctx.fillRect(x + 4, y + 3, 65, 3);
      ctx.fillStyle = "#222723";
      ctx.fillRect(x + 8, y + 10, 57, 34);
      ctx.fillStyle = "#9bb187";
      ctx.fillRect(x + 12, y + 14, 48, 25);
      ctx.fillStyle = "#344137";
      ctx.font = "7px 'Cascadia Mono', Consolas, monospace";
      ctx.fillText("HEARTH CTRL", x + 15, y + 24);
      ctx.fillText(`AIR ${Math.round(62 + Math.sin(time * 1.1) * 4)}%`, x + 15, y + 34);
      for (let button = 0; button < 4; button += 1) {
        const bx = x + 14 + (button % 2) * 24;
        const by = y + 55 + Math.floor(button / 2) * 17;
        ctx.fillStyle = button === 0 ? "#cb7042" : "#7f8e71";
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 231, 173, .38)";
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#1c201d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 52, y + 80, 10, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#c68e5b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 52, y + 80);
      ctx.lineTo(x + 57 + Math.sin(time) * 3, y + 72);
      ctx.stroke();
      ctx.fillStyle = "#acaa9d";
      ctx.font = "6px 'Cascadia Mono', Consolas, monospace";
      ctx.fillText("DRAFT / FLOW", x + 10, y + 98);
    }

    drawGantry(gantry, time) {
      const { x, y, width } = gantry;
      ctx.fillStyle = "#252926";
      ctx.fillRect(x, y, width, 12);
      ctx.fillStyle = "#77776a";
      ctx.fillRect(x + 4, y, width - 8, 3);
      for (let bolt = x + 12; bolt < x + width; bolt += 48) {
        ctx.fillStyle = "#aaa18c";
        ctx.beginPath();
        ctx.arc(bolt, y + 6, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      const hookX = x + width * 0.68;
      const drop = Math.sin(time * 1.5) * 2;
      ctx.strokeStyle = "#67675e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hookX, y + 12);
      ctx.lineTo(hookX, y + 47 + drop);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hookX, y + 47 + drop);
      ctx.quadraticCurveTo(hookX, y + 56 + drop, hookX + 8, y + 56 + drop);
      ctx.stroke();
      ctx.fillStyle = "#b1a68d";
      ctx.fillRect(hookX - 4, y + 12, 8, 6);
      ctx.fillStyle = "#3a3d38";
      ctx.fillRect(x + 9, y - 8, 13, 9);
      ctx.fillRect(x + width - 22, y - 8, 13, 9);
    }

    drawWorkshopFeature(layout, time) {
      const x = layout.featureX;
      if (layout.feature === "hammer") {
        const strike = Math.max(0, Math.sin(time * 2.1)) * 9;
        ctx.fillStyle = "#353934";
        ctx.fillRect(x, 148, 14, 82);
        ctx.fillStyle = "#77796f";
        ctx.fillRect(x - 35, 225, 85, 8);
        ctx.fillStyle = "#ab8c60";
        ctx.fillRect(x + 2, 172 + strike, 10, 48);
        ctx.fillStyle = "#666a63";
        ctx.fillRect(x - 13, 162 + strike, 39, 18);
        ctx.fillStyle = "#ac8060";
        ctx.fillRect(x - 11, 164 + strike, 35, 4);
        ctx.fillStyle = "#3c403a";
        ctx.fillRect(x - 4, 137, 22, 11);
      } else if (layout.feature === "quench") {
        const ripple = Math.sin(time * 2.8) * 2;
        ctx.fillStyle = "#30342f";
        ctx.fillRect(x, 363, 136, 47);
        ctx.fillStyle = "#77776b";
        ctx.fillRect(x - 4, 359, 144, 7);
        ctx.fillStyle = "#1c3437";
        ctx.fillRect(x + 7, 369, 122, 29);
        ctx.strokeStyle = "rgba(115, 202, 202, .56)";
        ctx.beginPath();
        ctx.moveTo(x + 15, 377 + ripple);
        ctx.quadraticCurveTo(x + 40, 373 - ripple, x + 65, 377 + ripple);
        ctx.quadraticCurveTo(x + 92, 381 - ripple, x + 120, 376);
        ctx.stroke();
        ctx.fillStyle = "#afb0a2";
        ctx.fillRect(x + 15, 353, 5, 13);
        ctx.fillRect(x + 115, 353, 5, 13);
        ctx.fillStyle = "#6d624e";
        ctx.fillRect(x + 22, 347, 82, 4);
      } else if (layout.feature === "press") {
        const ramY = Math.sin(time * 1.4) * 3;
        ctx.fillStyle = "#30332f";
        ctx.fillRect(x, 151, 15, 111);
        ctx.fillRect(x + 73, 151, 15, 111);
        ctx.fillStyle = "#77786e";
        ctx.fillRect(x - 8, 149, 104, 13);
        ctx.fillStyle = "#5e625a";
        ctx.fillRect(x + 38, 157, 13, 48 + ramY);
        ctx.fillStyle = "#9d8160";
        ctx.fillRect(x + 23, 205 + ramY, 43, 13);
        ctx.fillStyle = "#575b54";
        ctx.fillRect(x + 9, 250, 86, 11);
        ctx.fillStyle = "#b4512d";
        ctx.fillRect(x + 34, 246, 21, 3);
        ctx.strokeStyle = "#9b8e73";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 45, 136, 23, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#9b8e73";
        ctx.beginPath();
        ctx.arc(x + 45, 136, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (layout.feature === "pipes") {
        for (let pipe = 0; pipe < 3; pipe += 1) {
          const pipeX = x + pipe * 30;
          ctx.fillStyle = "#363b37";
          ctx.fillRect(pipeX, 154, 11, 196);
          ctx.fillStyle = "#73766c";
          ctx.fillRect(pipeX + 2, 154, 2, 196);
          ctx.fillStyle = "#363b37";
          ctx.fillRect(pipeX - 5, 184 + pipe * 19, 21, 7);
        }
        ctx.fillStyle = "rgba(193, 205, 190, .13)";
        ctx.beginPath();
        ctx.ellipse(x + 41, 143 - Math.sin(time * 1.7) * 7, 29, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (layout.feature === "draftGate") {
        const swing = Math.sin(time * 2.3) * 13;
        const gateX = x + 37 + swing;
        ctx.fillStyle = "#30342f";
        ctx.fillRect(x + 4, 145, 12, 184);
        ctx.fillRect(x + 103, 145, 12, 184);
        ctx.fillStyle = "#75796e";
        ctx.fillRect(x - 4, 143, 127, 9);
        ctx.fillStyle = "#3e433d";
        ctx.fillRect(gateX - 18, 174, 36, 74);
        ctx.strokeStyle = "#bd8750";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(gateX, 179);
        ctx.lineTo(gateX + Math.sin(time * 2.3) * 16, 241);
        ctx.stroke();
        ctx.fillStyle = "#c46d3c";
        ctx.beginPath();
        ctx.arc(gateX + Math.sin(time * 2.3) * 16, 244, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#555950";
        ctx.fillRect(x + 10, 258, 104, 8);
        ctx.fillStyle = "rgba(228, 112, 52, .22)";
        ctx.fillRect(x + 21, 267, 80, 5);
      } else if (layout.feature === "championshipControls") {
        const ramOffset = Math.sin(time * 2.4) * 8;
        const wheelX = x + 61;
        const wheelY = 215;
        ctx.fillStyle = "#30342f";
        ctx.fillRect(x + 8, 142, 13, 184);
        ctx.fillRect(x + 102, 142, 13, 184);
        ctx.fillStyle = "#77796e";
        ctx.fillRect(x, 140, 123, 10);
        ctx.fillStyle = "#484d46";
        ctx.fillRect(x + 45, 154, 30, 82);
        ctx.fillStyle = "#bd8750";
        ctx.fillRect(x + 55, 169 + ramOffset, 11, 77);
        ctx.fillStyle = "#777b70";
        ctx.fillRect(x + 38, 243 + ramOffset, 45, 11);
        ctx.fillStyle = "#454a43";
        ctx.fillRect(x + 18, 281, 90, 8);
        ctx.strokeStyle = "#8b8e80";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(wheelX, wheelY, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#c19a67";
        ctx.lineWidth = 2;
        for (let spoke = 0; spoke < 6; spoke += 1) {
          const angle = time * 1.2 + spoke * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(wheelX, wheelY);
          ctx.lineTo(wheelX + Math.cos(angle) * 24, wheelY + Math.sin(angle) * 24);
          ctx.stroke();
        }
        ctx.fillStyle = "#c57a46";
        ctx.beginPath();
        ctx.arc(wheelX, wheelY, 5, 0, Math.PI * 2);
        ctx.fill();

        const channelY = layout.channelY;
        const waterSurface = channelY + 32 - (5 + this.waterLevel * 0.24);
        const leverPositions = [x + 25, x + 61, x + 97];
        ctx.fillStyle = "#242b29";
        ctx.fillRect(x - 15, channelY + 1, 150, 33);
        ctx.strokeStyle = "#777a70";
        ctx.strokeRect(x - 15, channelY + 1, 150, 33);
        leverPositions.forEach((leverX, index) => {
          const swing = Math.sin(time * 1.8 + index * 1.5) * 7;
          ctx.strokeStyle = "#b08d61";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(leverX, channelY + 8);
          ctx.lineTo(leverX + swing, channelY + 29);
          ctx.stroke();
          ctx.fillStyle = "#b0aa94";
          ctx.beginPath();
          ctx.arc(leverX + swing, channelY + 29, 4, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = "rgba(65, 143, 151, .48)";
        ctx.fillRect(x - 15, waterSurface, 150, channelY + 34 - waterSurface);
        ctx.strokeStyle = "rgba(164, 221, 216, .72)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 15, waterSurface);
        ctx.quadraticCurveTo(x + 24, waterSurface - 2, x + 61, waterSurface);
        ctx.quadraticCurveTo(x + 99, waterSurface + 2, x + 135, waterSurface);
        ctx.stroke();
        ctx.fillStyle = "#99d4d1";
        ctx.font = "6px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("LOWER CONTROLS · SUBMERGED", x + 60, 516);
        ctx.textAlign = "left";
      } else if (layout.feature === "wheel") {
        const centerX = x + 33;
        const centerY = 229;
        ctx.strokeStyle = "#62665d";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#a18a62";
        ctx.lineWidth = 3;
        for (let spoke = 0; spoke < 8; spoke += 1) {
          const angle = time * 0.35 + spoke * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(centerX + Math.cos(angle) * 31, centerY + Math.sin(angle) * 31);
          ctx.stroke();
        }
        ctx.fillStyle = "#777a70";
        ctx.beginPath();
        ctx.arc(centerX, centerY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#494d46";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(centerX + 31, centerY);
        ctx.lineTo(centerX + 72, centerY);
        ctx.lineTo(centerX + 72, 320);
        ctx.stroke();
      }
    }

    drawSceneLabels() {
      ctx.fillStyle = "#b17a50";
      ctx.font = "8px 'Cascadia Mono', Consolas, monospace";
      ctx.fillText(`LEVEL 0${this.levelIndex + 1} / ${this.level.name}`, 516, 33);
      ctx.fillStyle = "#73766d";
      ctx.fillText(`WORKSHOP / ${this.getWorkshopLayout().name}`, 516, 51);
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
      ctx.fillText(`${formatMm(this.part.targetWidth)} ± ${formatPreciseMm(this.part.tolerance)} mm`, 34, 137);
      ctx.fillStyle = "#62665d";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText("TARGET      TOLERANCE", 34, 153);

      ctx.strokeStyle = "rgba(217, 201, 158, .17)";
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(ANCHOR_X, 188);
      ctx.lineTo(ANCHOR_X, 371);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawSortingZones() {
      for (const zoneId of SORTING_ZONE_IDS) {
        const zone = SORTING_ZONES[zoneId];
        const sortingHere = this.sorting && this.sorting.zoneId === zoneId;
        const pulseHere = this.zonePulse && this.zonePulse.zoneId === zoneId && this.elapsed < this.zonePulse.until;
        const highlighted = Boolean(sortingHere || pulseHere);
        const color = sortingHere
          ? this.sorting.correctDecision
            ? "#a9bd7d"
            : this.sorting.measurementWarning
              ? "#e5c565"
              : "#df7c65"
          : pulseHere
            ? this.zonePulse.correct ? "#a9bd7d" : "#df7c65"
            : zone.color;
        const count = zoneId === "accepted" ? this.acceptedParts : this.rejectedParts;

        ctx.fillStyle = highlighted ? "rgba(20, 24, 21, .94)" : "rgba(20, 23, 21, .82)";
        ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
        ctx.strokeStyle = color;
        ctx.lineWidth = highlighted ? 2 : 1;
        ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
        ctx.fillStyle = color;
        ctx.fillRect(zone.x + 1, zone.y + 1, zone.width - 2, 3);

        ctx.beginPath();
        ctx.moveTo(zone.x + 5, zone.y + 18);
        ctx.lineTo(zone.x + zone.width - 5, zone.y + 18);
        ctx.lineTo(zone.x + zone.width - 16, zone.y + zone.height - 4);
        ctx.lineTo(zone.x + 16, zone.y + zone.height - 4);
        ctx.closePath();
        ctx.fillStyle = "rgba(94, 103, 91, .24)";
        ctx.fill();
        ctx.strokeStyle = "rgba(180, 184, 164, .38)";
        ctx.lineWidth = 1;
        ctx.stroke();
        for (let slat = 1; slat <= 5; slat += 1) {
          const slatX = zone.x + slat * zone.width / 6;
          ctx.beginPath();
          ctx.moveTo(slatX, zone.y + 20);
          ctx.lineTo(slatX, zone.y + zone.height - 6);
          ctx.stroke();
        }

        ctx.fillStyle = color;
        ctx.font = "7px 'DM Mono', monospace";
        ctx.textAlign = "left";
        ctx.fillText(zone.label, zone.x + 8, zone.y + 13);
        ctx.textAlign = "right";
        ctx.fillText(String(count).padStart(2, "0"), zone.x + zone.width - 8, zone.y + 13);
        ctx.textAlign = "left";
      }
    }

    drawMetalImpacts() {
      if (!this.impactEffects.length || !this.ambientMotion || this.level.staticWorkshop) return;
      ctx.save();
      for (const effect of this.impactEffects) {
        const progress = effect.age / effect.duration;
        const alpha = 1 - progress;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2 - progress;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 3 + progress * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffd08a";
        ctx.lineWidth = 1.4;
        ctx.fillStyle = "#ffd08a";
        for (const spark of effect.sparks) {
          ctx.beginPath();
          ctx.moveTo(spark.x - spark.vx * 0.035, spark.y - spark.vy * 0.035);
          ctx.lineTo(spark.x, spark.y);
          ctx.stroke();
          ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
        }
      }
      ctx.restore();
    }

    drawPart(time) {
      if (this.partDelivered && !this.sorting) return;
      const animation = this.sorting && this.sorting.part === this.part
        ? this.sorting
        : this.partArrival && this.partArrival.part === this.part
          ? this.partArrival
          : null;
      const actualWidth = this.part.exactWidth * PIXELS_PER_MM;
      const x = ANCHOR_X + PART_START_MM * PIXELS_PER_MM;
      const y = 299;
      const shape = this.getPartShape(this.part);
      if (animation) {
        const baseCenterX = x + actualWidth / 2;
        const baseCenterY = y + shape.top + shape.height / 2;
        ctx.save();
        ctx.translate(
          animation.centerX - baseCenterX * animation.scale,
          animation.centerY - baseCenterY * animation.scale
        );
        ctx.scale(animation.scale, animation.scale);
        ctx.globalAlpha *= animation.opacity ?? 1;
      }
      const breath = Math.sin(time * 4) * 0.025 + 0.975;
      const metal = ctx.createLinearGradient(x, y, x + actualWidth, y + 66);
      const palette = PART_PALETTES[this.part.type] || PART_PALETTES.plate;
      palette.forEach((color, index) => metal.addColorStop(index / (palette.length - 1), color));
      ctx.fillStyle = metal;
      ctx.beginPath();
      if (this.part.type === "rod") {
        ctx.moveTo(x + 10, y + 21);
        ctx.lineTo(x + actualWidth - 10, y + 21);
        ctx.lineTo(x + actualWidth, y + 27);
        ctx.lineTo(x + actualWidth, y + 40);
        ctx.lineTo(x + actualWidth - 10, y + 47);
        ctx.lineTo(x + 10, y + 47);
        ctx.lineTo(x, y + 40);
        ctx.lineTo(x, y + 27);
      } else if (this.part.type === "strip") {
        ctx.moveTo(x + 3, y + 27);
        ctx.lineTo(x + actualWidth - 6, y + 24);
        ctx.lineTo(x + actualWidth, y + 29);
        ctx.lineTo(x + actualWidth - 2, y + 43);
        ctx.lineTo(x + actualWidth - 7, y + 47);
        ctx.lineTo(x + 2, y + 49);
        ctx.lineTo(x, y + 44);
      } else if (this.part.type === "irregular") {
        ctx.moveTo(x + 7, y + 12);
        ctx.lineTo(x + actualWidth * 0.31, y + 4);
        ctx.lineTo(x + actualWidth * 0.48, y + 11);
        ctx.lineTo(x + actualWidth * 0.73, y + 6);
        ctx.lineTo(x + actualWidth - 4, y + 17);
        ctx.lineTo(x + actualWidth, y + 34);
        ctx.lineTo(x + actualWidth - 8, y + 51);
        ctx.lineTo(x + actualWidth * 0.71, y + 59);
        ctx.lineTo(x + actualWidth * 0.53, y + 53);
        ctx.lineTo(x + actualWidth * 0.27, y + 64);
        ctx.lineTo(x + 3, y + 56);
        ctx.lineTo(x, y + 39);
        ctx.lineTo(x + 8, y + 29);
      } else if (this.part.type === "bar") {
        ctx.moveTo(x + 5, y + 1);
        ctx.lineTo(x + actualWidth - 8, y + 1);
        ctx.lineTo(x + actualWidth, y + 9);
        ctx.lineTo(x + actualWidth - 3, y + 59);
        ctx.lineTo(x + actualWidth - 10, y + 67);
        ctx.lineTo(x + 5, y + 67);
        ctx.lineTo(x, y + 59);
        ctx.lineTo(x, y + 9);
      } else {
        ctx.moveTo(x + 6, y + 1);
        ctx.lineTo(x + actualWidth - 8, y + 1);
        ctx.lineTo(x + actualWidth, y + 9);
        ctx.lineTo(x + actualWidth - 3, y + 59);
        ctx.lineTo(x + actualWidth - 10, y + 67);
        ctx.lineTo(x + 5, y + 67);
        ctx.lineTo(x, y + 59);
        ctx.lineTo(x, y + 9);
      }
      ctx.closePath();
      ctx.save();
      ctx.shadowColor = "rgba(255, 133, 57, .58)";
      ctx.shadowBlur = this.ambientMotion ? 12 + Math.sin(time * 4) * 2 : 6;
      ctx.fill();
      ctx.restore();
      if (this.level.multiNode) {
        const shoulderWidth = this.part.secondaryExactWidth * PIXELS_PER_MM;
        const shoulderX = x + (actualWidth - shoulderWidth) / 2;
        const shoulderY = y + 25;
        const shoulderMetal = ctx.createLinearGradient(shoulderX, shoulderY, shoulderX, shoulderY + 15);
        shoulderMetal.addColorStop(0, "#e1b06d");
        shoulderMetal.addColorStop(0.35, "#9d6242");
        shoulderMetal.addColorStop(1, "#573b2d");
        ctx.fillStyle = shoulderMetal;
        ctx.fillRect(shoulderX, shoulderY, shoulderWidth, 15);
        ctx.strokeStyle = "rgba(255, 215, 144, .84)";
        ctx.lineWidth = 1;
        ctx.strokeRect(shoulderX, shoulderY, shoulderWidth, 15);
        ctx.fillStyle = "rgba(255, 230, 177, .4)";
        ctx.fillRect(shoulderX + 2, shoulderY + 2, Math.max(0, shoulderWidth - 4), 1);
      }
      ctx.strokeStyle = "rgba(224, 225, 214, .48)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (this.part.type === "rod") {
        ctx.moveTo(x + 8, y + 25);
        ctx.lineTo(x + actualWidth - 8, y + 25);
        ctx.moveTo(x + 8, y + 43);
        ctx.lineTo(x + actualWidth - 8, y + 43);
      } else if (this.part.type === "strip") {
        ctx.moveTo(x + 5, y + 30);
        ctx.lineTo(x + actualWidth - 7, y + 28);
      } else {
        ctx.moveTo(x + 8, y + 4);
        ctx.lineTo(x + actualWidth - 10, y + 4);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(25, 28, 27, .7)";
      ctx.beginPath();
      if (this.part.type === "bar" || this.part.type === "plate") {
        ctx.moveTo(x + 9, y + 11);
        ctx.lineTo(x + 9, y + 56);
        ctx.moveTo(x + actualWidth - 10, y + 11);
        ctx.lineTo(x + actualWidth - 10, y + 55);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(30, 34, 32, .55)";
      ctx.font = "9px 'DM Mono', monospace";
      const stamp = `CH-${this.part.serial}`;
      ctx.textAlign = "center";
      const stampY = this.part.type === "rod" ? y + 37 : this.part.type === "strip" ? y + 40 : y + 39;
      ctx.fillText(stamp, x + actualWidth / 2, stampY);
      ctx.textAlign = "left";
      ctx.fillStyle = `rgba(255, 153, 74, ${breath * 0.65})`;
      const glowY = this.part.type === "rod" ? y + 46 : this.part.type === "strip" ? y + 48 : y + 61;
      ctx.fillRect(x + 15, glowY, Math.max(0, actualWidth - 30), 2);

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
      const typeLabelSize = clamp(actualWidth / (this.part.typeName.length * 0.62), 6, 9);
      ctx.font = `${typeLabelSize}px 'DM Mono', monospace`;
      ctx.textAlign = "center";
      ctx.fillText(this.part.typeName, x + actualWidth / 2, 268);
      ctx.textAlign = "left";
      if (animation) ctx.restore();
    }

    drawCaliper(time) {
      const nodeAPosition = this.jawVisual.a;
      const nodeBPosition = this.jawVisual.b;
      const nodeAX = ANCHOR_X + nodeAPosition * PIXELS_PER_MM;
      const nodeBX = ANCHOR_X + nodeBPosition * PIXELS_PER_MM;
      const jawY = 218;
      const baseY = 384;
      const scaleStartX = ANCHOR_X - 9 * PIXELS_PER_MM;
      const scaleEndX = ANCHOR_X + (MAX_SCALE_MM + 9) * PIXELS_PER_MM;
      const railStartX = scaleStartX - 12;
      const railEndX = scaleEndX + 12;
      const rail = ctx.createLinearGradient(0, baseY, 0, baseY + 16);
      rail.addColorStop(0, "#777e78");
      rail.addColorStop(0.16, "#bdc0b4");
      rail.addColorStop(0.32, "#777d77");
      rail.addColorStop(0.72, "#414743");
      rail.addColorStop(1, "#252a28");
      ctx.fillStyle = "#161a18";
      ctx.fillRect(railStartX - 4, baseY + 3, railEndX - railStartX + 8, 17);
      ctx.fillStyle = rail;
      ctx.fillRect(railStartX, baseY, railEndX - railStartX, 15);
      ctx.fillStyle = "rgba(235, 238, 222, .58)";
      ctx.fillRect(railStartX + 2, baseY + 1, railEndX - railStartX - 4, 1);
      ctx.fillStyle = "rgba(18, 22, 20, .58)";
      ctx.fillRect(railStartX + 2, baseY + 13, railEndX - railStartX - 4, 2);

      if (this.level.charcoalDrafts && this.hazard && this.hazard.controlPosition !== undefined) {
        const zoneX = ANCHOR_X + this.hazard.controlPosition * PIXELS_PER_MM;
        const zoneWidth = this.hazard.zoneRadius * PIXELS_PER_MM;
        const active = this.elapsed >= this.hazard.startsAt;
        ctx.fillStyle = active ? "rgba(232, 89, 39, .38)" : "rgba(232, 153, 67, .22)";
        ctx.fillRect(zoneX - zoneWidth, baseY - 5, zoneWidth * 2, 29);
        ctx.strokeStyle = active ? "#f07842" : "#d8a657";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(zoneX - zoneWidth, baseY - 5, zoneWidth * 2, 29);
        ctx.setLineDash([]);
        ctx.fillStyle = active ? "#ff9b5b" : "#e6bd77";
        ctx.font = "7px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(`HOT ZONE · ${this.hazard.affectedNode}`, zoneX, baseY - 10);
        ctx.textAlign = "left";
      }

      ctx.strokeStyle = "#2d322f";
      ctx.lineWidth = 1;
      for (let subdivision = 0; subdivision <= MAX_SCALE_MM * 2; subdivision += 1) {
        const mm = subdivision / 2;
        const x = ANCHOR_X + mm * PIXELS_PER_MM;
        const major = subdivision % 10 === 0;
        const wholeMillimeter = subdivision % 2 === 0;
        const tickLength = major ? 18 : wholeMillimeter ? 11 : 6;
        ctx.beginPath();
        ctx.moveTo(x, baseY - 1);
        ctx.lineTo(x, baseY - tickLength);
        ctx.stroke();
        if (major) {
          ctx.fillStyle = "#343a36";
          ctx.font = "7px 'DM Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(String(mm), x, 368);
        }
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#353b37";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.fillText("mm", ANCHOR_X + MAX_SCALE_MM * PIXELS_PER_MM + 5, 380);

      const contactErrors = this.getContactErrors();
      const activeNodeNames = this.level.multiNode ? ["A", "B", "C", "D"] : ["A", "B"];
      const contactForPair = (left, right) => Math.max(
        Math.abs(contactErrors[left.toLowerCase()]),
        Math.abs(contactErrors[right.toLowerCase()])
      ) <= this.level.accuracy;
      activeNodeNames.forEach((node) => {
        const x = ANCHOR_X + this.jawVisual[node.toLowerCase()] * PIXELS_PER_MM;
        const selected = this.caliper.selectedNode === node;
        this.drawJaw(x, jawY + (node === "C" || node === "D" ? 9 : 0), node, selected);
      });

      const drawSpan = (left, right, y, label, reading, color) => {
        const leftX = ANCHOR_X + this.jawVisual[left.toLowerCase()] * PIXELS_PER_MM;
        const rightX = ANCHOR_X + this.jawVisual[right.toLowerCase()] * PIXELS_PER_MM;
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(rightX, y);
        ctx.moveTo(leftX, y - 3);
        ctx.lineTo(leftX, y + 3);
        ctx.moveTo(rightX, y - 3);
        ctx.lineTo(rightX, y + 3);
        ctx.stroke();
        ctx.font = "7px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${label} ${formatMm(reading)} mm`, (leftX + rightX) / 2, y - 5);
        ctx.textAlign = "left";
      };

      if (this.level.multiNode) {
        const primaryColor = contactForPair("A", "B") ? "#a9be82" : "#d5976d";
        const secondaryColor = contactForPair("C", "D") ? "#d9b27d" : "#e58a54";
        drawSpan("A", "B", 194, "OUTER", this.caliper.reading ?? this.caliper.gap, primaryColor);
        drawSpan("C", "D", 209, "SHOULDER", this.caliper.secondaryReading ?? this.caliper.secondaryGap, secondaryColor);
      } else {
        const contact = contactForPair("A", "B");
        const selectedA = this.caliper.selectedNode === "A";
        const selectedB = this.caliper.selectedNode === "B";
        ctx.strokeStyle = selectedA ? "#83b4b1" : "#656b63";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(nodeAX, baseY + 11);
        ctx.lineTo(nodeAX, 400);
        ctx.stroke();
        ctx.strokeStyle = selectedB ? "#e5aa77" : "#656b63";
        ctx.beginPath();
        ctx.moveTo(nodeBX, baseY + 11);
        ctx.lineTo(nodeBX, 423);
        ctx.stroke();
        this.drawNodeVernier(nodeAX, nodeAPosition, "A", 400, -1, selectedA, time);
        this.drawNodeVernier(nodeBX, nodeBPosition, "B", 423, 1, selectedB, time);
        ctx.fillStyle = contact ? "#a4b67b" : "#d5885e";
        ctx.font = "8px 'DM Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(this.caliper.measured ? "LOCKED" : contact ? "BOTH CONTACT" : `ALIGN NODE ${Math.abs(contactErrors.a) >= Math.abs(contactErrors.b) ? "A" : "B"}`, (nodeAX + nodeBX) / 2, 211);
        ctx.textAlign = "left";
        drawSpan("A", "B", 198, "SPAN", this.caliper.reading ?? this.caliper.gap, contact ? "#a9be82" : "#d5976d");
      }

      const displayX = 805;
      ctx.fillStyle = "#202522";
      ctx.fillRect(displayX, 326, 132, 62);
      ctx.strokeStyle = "#747e6f";
      ctx.lineWidth = 1;
      ctx.strokeRect(displayX, 326, 132, 62);
      ctx.fillStyle = "#131a16";
      ctx.fillRect(displayX + 6, 338, 120, 43);
      ctx.fillStyle = "#a8ba8d";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.fillText(this.caliper.measured ? "VERNIER · LOCKED" : "VERNIER · LIVE", displayX + 9, 334);
      ctx.fillStyle = this.elapsed < this.fogUntil ? "#889087" : "#d9edbd";
      ctx.textAlign = "right";
      if (this.level.multiNode) {
        ctx.font = "11px 'DM Mono', monospace";
        ctx.fillText(`AB ${this.elapsed < this.fogUntil ? "--.-" : formatMm(this.caliper.reading ?? this.caliper.gap)}`, displayX + 119, 355);
        ctx.fillText(`CD ${this.elapsed < this.fogUntil ? "--.-" : formatMm(this.caliper.secondaryReading ?? this.caliper.secondaryGap)}`, displayX + 119, 373);
      } else {
        ctx.font = "19px 'DM Mono', monospace";
        ctx.fillText(this.elapsed < this.fogUntil ? "----" : `${formatMm(this.caliper.reading ?? this.caliper.gap)}`, displayX + 105, 361);
        ctx.textAlign = "left";
        ctx.fillStyle = "#95a28c";
        ctx.font = "8px 'DM Mono', monospace";
        ctx.fillText("mm", displayX + 109, 361);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#74816f";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.fillText(this.level.multiNode ? "AB OUTER · CD SHOULDER" : "VERNIER CALIPER / Mk. IV", displayX + 8, 383);
    }

    drawNodeVernier(nodeX, position, node, y, direction, selected, time) {
      const width = 9 * PIXELS_PER_MM;
      const left = direction < 0 ? nodeX - width : nodeX;
      const accent = { A: "#88b9b6", B: "#df9a68", C: "#b1a6d8", D: "#d59db6" }[node];
      ctx.fillStyle = "#191e1c";
      ctx.fillRect(left, y, width, 20);
      ctx.fillStyle = selected ? "#414b46" : "#303632";
      ctx.fillRect(left + 1, y + 1, width - 2, 18);
      const sheenX = left + ((time * 38 + (node === "A" || node === "C" ? 0 : width / 2)) % width);
      ctx.fillStyle = "rgba(231, 234, 215, .09)";
      ctx.fillRect(sheenX - 2, y + 2, 4, 16);
      ctx.strokeStyle = selected ? accent : "#73796f";
      ctx.lineWidth = 1;
      ctx.strokeRect(left, y, width, 20);
      const step = PIXELS_PER_MM * 0.9;
      for (let division = 0; division <= 10; division += 1) {
        const x = nodeX + direction * division * step;
        const major = division % 2 === 0;
        ctx.strokeStyle = major ? "#d0d0bf" : "#93998f";
        ctx.beginPath();
        ctx.moveTo(x, y + 2);
        ctx.lineTo(x, y + (major ? 12 : 8));
        ctx.stroke();
        if (major) {
          ctx.fillStyle = "#c5c6b8";
          ctx.font = "5px 'DM Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(String(division), x, y + 18);
        }
      }
      const fraction = Math.round((position - Math.floor(position)) * 10) % 10;
      const alignedX = nodeX + direction * fraction * step;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(alignedX, y + 4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = selected ? accent : "#a5a99f";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.textAlign = direction < 0 ? "right" : "left";
      ctx.fillText(`NODE ${node}`, direction < 0 ? left - 5 : left + width + 5, y + 13);
      ctx.textAlign = "left";
    }

    drawJaw(x, y, node, selected) {
      const moving = node === "B" || node === "D";
      const jawLeft = moving ? x : x - 13;
      const jawWidth = 13;
      const metal = ctx.createLinearGradient(jawLeft, 0, jawLeft + jawWidth, 0);
      const colors = {
        A: { base: "#47706d", highlight: "#9dc9c2" },
        B: { base: "#875438", highlight: "#e4ae7f" },
        C: { base: "#625881", highlight: "#b9aee0" },
        D: { base: "#794e68", highlight: "#dfa5c0" }
      }[node];
      const { base, highlight } = colors;
      metal.addColorStop(0, selected ? "#35403b" : "#414743");
      metal.addColorStop(0.18, selected ? highlight : "#a7aaa0");
      metal.addColorStop(0.42, selected ? base : "#777e77");
      metal.addColorStop(0.82, selected ? "#596963" : "#606660");
      metal.addColorStop(1, "#333936");
      ctx.shadowColor = selected ? highlight : "transparent";
      ctx.shadowBlur = selected ? 7 : 0;
      ctx.fillStyle = "rgba(0, 0, 0, .35)";
      ctx.fillRect(jawLeft + 3, y + 11, jawWidth, 150);
      ctx.fillStyle = metal;
      ctx.fillRect(jawLeft, y + 3, jawWidth, 153);
      ctx.fillStyle = selected ? highlight : "#c8cabd";
      ctx.fillRect(moving ? jawLeft : x - 1, y + 4, 2, 147);
      ctx.fillStyle = "rgba(27, 30, 28, .58)";
      ctx.fillRect(moving ? jawLeft + jawWidth - 2 : jawLeft, y + 7, 2, 140);
      ctx.fillStyle = selected ? base : "#747b74";
      ctx.fillRect(jawLeft - 3, y + 150, jawWidth + 6, 12);
      ctx.fillStyle = selected ? highlight : "#b5b9ae";
      ctx.fillRect(jawLeft - 2, y + 150, jawWidth + 4, 2);
      ctx.strokeStyle = selected ? highlight : "#b2b7ad";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(jawLeft + 2, y + 13);
      ctx.lineTo(jawLeft + jawWidth - 3, y + 13);
      ctx.moveTo(jawLeft + 2, y + 145);
      ctx.lineTo(jawLeft + jawWidth - 3, y + 145);
      ctx.stroke();
      for (const rivetY of [y + 22, y + 137]) {
        ctx.fillStyle = "#353a37";
        ctx.beginPath();
        ctx.arc(jawLeft + jawWidth / 2, rivetY, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = selected ? highlight : "#c3c6b9";
        ctx.beginPath();
        ctx.arc(jawLeft + jawWidth / 2 - 0.5, rivetY - 0.5, 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = selected ? highlight : "#c4c6bc";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(`NODE ${node}`, moving ? x + 26 : x - 21, y + 25);
      ctx.textAlign = "left";
      ctx.shadowBlur = 0;
      if (moving) {
        ctx.fillStyle = selected ? highlight : "#9c744f";
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 7);
        ctx.lineTo(x + 18, y - 7);
        ctx.lineTo(x + 14, y + 2);
        ctx.lineTo(x - 2, y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#4c493e";
        ctx.fillRect(x + 2, y - 5, 9, 2);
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
        ctx.fillText(warning
          ? this.level.charcoalDrafts
            ? `DRAFT INCOMING · NODE ${this.hazard.affectedNode}`
            : "HAZARD INCOMING"
          : this.hazard.kind === "water"
            ? this.level.multiNode ? "RISING WATER SURGE" : "WATER ON GLASS"
            : this.level.multiNode ? "DYING CHARCOAL GUST" : "CHARCOAL DRAFT", 534, 106);
        ctx.fillStyle = "#aaa99d";
        ctx.fillText(warning
          ? this.level.charcoalDrafts
            ? "MOVE NODE CLEAR OF HOT ZONE"
            : "PREPARE YOUR MEASURE"
          : this.hazard.kind === "water"
            ? "[W] WIPE SCALE"
            : this.level.charcoalDrafts
              ? "STEER CLEAR · MEASURE WHEN SAFE"
              : this.level.multiNode ? "RECHECK THE SELECTED JAW" : "WATCH THE SELECTED NODE", 534, 121);
      }
      if (this.waterHazard) {
        const warning = this.elapsed < this.waterHazard.startsAt;
        const color = warning ? "#e4b66e" : "#8dcfd0";
        ctx.fillStyle = "rgba(25, 27, 24, .9)";
        ctx.fillRect(274, 91, 224, 41);
        ctx.strokeStyle = color;
        ctx.strokeRect(274, 91, 224, 41);
        ctx.fillStyle = color;
        ctx.font = "8px 'DM Mono', monospace";
        ctx.fillText(warning ? "WATER SURGE INCOMING" : "FLOOD SURGE · ACTIVE", 286, 106);
        ctx.fillStyle = "#aaa99d";
        ctx.fillText(warning ? "PREPARE TO WIPE THE SCALE" : "[W] CLEAR WATER FROM GLASS", 286, 121);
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
      if (this.draggingNode) {
        ctx.fillStyle = "rgba(234, 224, 203, .67)";
        ctx.font = "8px 'DM Mono', monospace";
        const position = this.caliper.getNode(this.draggingNode);
        ctx.fillText(`DRAG NODE ${this.draggingNode} · ${formatMm(position)} mm`, 36, 468);
      }
    }

    drawCharcoalDraft(time) {
      if (!this.level.charcoalDrafts || !this.hazard || this.hazard.controlPosition === undefined
        || this.elapsed < this.hazard.startsAt) return;
      const centerX = ANCHOR_X + this.hazard.controlPosition * PIXELS_PER_MM;
      const pulse = 0.5 + (Math.sin(time * 12) + 1) * 0.18;
      ctx.save();
      ctx.lineWidth = 2;
      for (let ribbon = 0; ribbon < 3; ribbon += 1) {
        const y = 357 + ribbon * 7;
        const sway = Math.sin(time * 5 + ribbon * 1.8) * 13;
        ctx.strokeStyle = `rgba(255, ${119 + ribbon * 12}, 58, ${pulse - ribbon * 0.08})`;
        ctx.beginPath();
        ctx.moveTo(centerX - 38, y);
        ctx.bezierCurveTo(centerX - 17, y - 10 + sway, centerX + 13, y + 10 - sway, centerX + 38, y - 2);
        ctx.stroke();
      }
      for (let particle = 0; particle < 11; particle += 1) {
        const phase = (time * (0.7 + (particle % 4) * 0.13) + particle * 0.19) % 1;
        const x = centerX + Math.sin(time * 3 + particle * 2.1) * (8 + particle % 5 * 5);
        const y = 367 - phase * 39;
        const size = 1 + particle % 3 * 0.55;
        ctx.globalAlpha = 0.45 + (1 - phase) * 0.5;
        ctx.fillStyle = particle % 3 === 0 ? "#ff9a4f" : "#27221e";
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
