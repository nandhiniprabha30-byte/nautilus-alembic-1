/* ==========================================================================
   NAUTILUS ALEMBIC — 2D Abyssal Trench Platformer & Condensation Simulation
   ========================================================================== */

(function () {
    "use strict";

    // ----- Canvas & Logical Dimensions -----
    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");
    const W = 1100;
    const H = 620;

    // ----- DOM Elements: HUD -----
    const hudLevelLabel = document.getElementById("hud-level-label");
    const objectiveText = document.getElementById("objective-text");

    const cardTemp = document.getElementById("card-temp");
    const hudTempVal = document.getElementById("hud-temp-val");
    const hudTempBar = document.getElementById("hud-temp-bar");
    const hudTempRange = document.getElementById("hud-temp-range");
    const hudOptimalBand = document.getElementById("hud-optimal-band");
    const hudTempState = document.getElementById("hud-temp-state");

    const cardPressure = document.getElementById("card-pressure");
    const hudPressureVal = document.getElementById("hud-pressure-val");
    const hudPressureBar = document.getElementById("hud-pressure-bar");
    const hudPressureState = document.getElementById("hud-pressure-state");

    const cardFlask = document.getElementById("card-flask");
    const hudFlaskVal = document.getElementById("hud-flask-val");
    const hudFlaskBar = document.getElementById("hud-flask-bar");
    const hudFlaskState = document.getElementById("hud-flask-state");

    const hudCondenseVal = document.getElementById("hud-condense-val");
    const hudCondenseBar = document.getElementById("hud-condense-bar");
    const hudCondenseState = document.getElementById("hud-condense-state");

    const cardPurity = document.getElementById("card-purity");
    const hudPurityVal = document.getElementById("hud-purity-val");
    const hudPurityBar = document.getElementById("hud-purity-bar");
    const hudPurityState = document.getElementById("hud-purity-state");

    // ----- DOM Elements: Overlays & Buttons -----
    const overlayMenu = document.getElementById("overlay-menu");
    const overlayPause = document.getElementById("overlay-pause");
    const overlayLevelComplete = document.getElementById("overlay-level-complete");
    const overlayVictory = document.getElementById("overlay-victory");
    const overlayGameOver = document.getElementById("overlay-gameover");

    const l1PurityStat = document.getElementById("l1-purity-stat");
    const l1TimeStat = document.getElementById("l1-time-stat");
    const victoryPurityStat = document.getElementById("victory-purity-stat");
    const victoryTimeStat = document.getElementById("victory-time-stat");
    const gameoverReason = document.getElementById("gameover-reason");

    const btnSound = document.getElementById("btn-sound");
    const btnPause = document.getElementById("btn-pause");
    const btnRestart = document.getElementById("btn-restart");

    // ----- Level Configurations -----
    const LEVEL_CONFIG = {
        1: {
            title: "LEVEL 1 · INTRODUCTION TO ALEMBIC",
            depthLabel: "1,850m ABYSSAL VENT",
            optTempMin: 38,
            optTempMax: 66,
            heatRateActive: 2.8,
            heatRateIdle: -0.9,
            pressureBase: 28,
            pressureActiveRate: 1.1,
            pressureMaxNatural: 58,
            condenseSpeed: 7.8,
            hasHazards: false,
            hasPressureSurges: false,
            surgeInterval: 999,
            bgTop: "#062138",
            bgBottom: "#020b15",
            ventColor: "#3ef2ff"
        },
        2: {
            title: "LEVEL 2 · HIGH-PRESSURE FINALE",
            depthLabel: "4,200m HADAL TRENCH",
            optTempMin: 40,
            optTempMax: 64,
            heatRateActive: 4.3,
            heatRateIdle: -0.6,
            pressureBase: 32,
            pressureActiveRate: 3.4,
            pressureMaxNatural: 105,
            condenseSpeed: 6.9,
            hasHazards: true,
            hasPressureSurges: true,
            surgeInterval: 10.5,
            bgTop: "#08142c",
            bgBottom: "#02060f",
            ventColor: "#ff7f50"
        }
    };

    // ----- World Geometry (Shared Platformer Layout) -----
    const FLOOR_Y = 548;
    const PLATFORMS = [
        { x: 0, y: FLOOR_Y, w: W, h: H - FLOOR_Y, type: "floor" },
        { x: 20, y: 478, w: 115, h: 18, type: "catwalk" },
        { x: 65, y: 410, w: 265, h: 20, type: "chamber" },
        { x: 305, y: 468, w: 110, h: 18, type: "catwalk" },
        { x: 390, y: 325, w: 320, h: 20, type: "bridge" },
        { x: 685, y: 468, w: 110, h: 18, type: "catwalk" },
        { x: 770, y: 410, w: 265, h: 20, type: "chamber" },
        { x: 420, y: 205, w: 260, h: 18, type: "catwalk" }
    ];

    // Gentle hydro-bubble updrafts so beginners can climb easily with or without jump
    const UPDRAFTS = [
        { x: 335, y: 315, w: 46, h: 233 },
        { x: 720, y: 315, w: 46, h: 233 }
    ];

    // Interactive Station Positions
    const STATIONS = {
        node1: { x: 195, y: 410, label: "Chamber 1 (Intake)" },
        valve: { x: 550, y: 325, label: "Ballast Valve" },
        node2: { x: 905, y: 410, label: "Chamber 2 (Condenser)" },
        flask: { x: 945, y: FLOOR_Y, label: "Pure Elixir Flask" }
    };

    // ----- Game State -----
    const state = {
        currentLevel: 1,
        gameState: "menu", // 'menu' | 'playing' | 'paused' | 'level_complete' | 'won' | 'lost'
        elapsedTime: 0,

        player: {
            x: 110,
            y: FLOOR_Y - 48,
            vx: 0,
            vy: 0,
            width: 30,
            height: 48,
            onGround: false,
            facing: 1,
            health: 100,
            alive: true,
            walkCycle: 0
        },

        // Core Alembic Simulation Variables
        temperature: 48,
        centralPressure: 28,
        flaskTemperature: 35,
        condensationProgress: 0,
        elixirPurity: 0,
        condensationActive: false,
        flaskOverheating: false,
        pressureCritical: false,
        elixirIsolated: false,

        // Level 2 Pressure Surges & Crushing Depth Gradients
        surgeTimer: 10.5,
        surgeTelegraph: 0,
        surgeActiveBoost: 0,
        depthGradients: [],

        // Visual FX Pools
        ambientBubbles: [],
        vaporPackets: [],
        elixirDroplets: [],
        particles: [],
        floatingAlerts: [],
        screenShake: 0,
        warnBeepCooldown: 0,
        soundEnabled: true,
        nearStation: null
    };

    // ----- Input State -----
    const input = {
        left: false,
        right: false,
        jumpQueued: false,
        tempUp: false,
        tempDown: false
    };

    // ----- Minimal Procedural Web Audio -----
    let audioCtx = null;
    function getAudioCtx() {
        if (!state.soundEnabled) return null;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, duration, type = "sine", gainVal = 0.08, slideTo = null) {
        try {
            const ac = getAudioCtx();
            if (!ac) return;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, ac.currentTime);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
            }
            gain.gain.setValueAtTime(gainVal, ac.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + duration);
        } catch (_) {
            // Ignore audio errors when blocked
        }
    }

    function playVentHiss() {
        try {
            const ac = getAudioCtx();
            if (!ac) return;
            const bufferSize = ac.sampleRate * 0.25;
            const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
            }
            const noise = ac.createBufferSource();
            noise.buffer = buffer;
            const filter = ac.createBiquadFilter();
            filter.type = "bandpass";
            filter.frequency.value = 1100;
            const gain = ac.createGain();
            gain.gain.value = 0.12;
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(ac.destination);
            noise.start();
        } catch (_) {}
    }

    // =========================================================================
    // INITIALIZATION & LEVEL SETUP
    // =========================================================================

    function initAmbientBubbles() {
        state.ambientBubbles = [];
        for (let i = 0; i < 48; i++) {
            state.ambientBubbles.push({
                x: Math.random() * W,
                y: Math.random() * H,
                r: 1.5 + Math.random() * 4.5,
                speed: 18 + Math.random() * 34,
                wobble: Math.random() * Math.PI * 2,
                alpha: 0.15 + Math.random() * 0.45
            });
        }
    }

    function buildLevelHazards(levelNum) {
        if (levelNum !== 2) {
            return [];
        }
        return [
            {
                id: "mid-sweeper",
                kind: "sweeper",
                x: 680,
                y: 346,
                w: 64,
                h: 64,
                vx: -118,
                vy: 0,
                minX: 115,
                maxX: 920,
                active: true,
                telegraph: 0,
                label: "CRUSHING DEPTH WAVE"
            },
            {
                id: "floor-wave",
                kind: "sweeper",
                x: 340,
                y: FLOOR_Y - 50,
                w: 72,
                h: 50,
                vx: 132,
                vy: 0,
                minX: 170,
                maxX: 805,
                active: true,
                telegraph: 0,
                label: "ABYSSAL SHEAR"
            },
            {
                id: "vertical-column",
                kind: "column",
                x: 470,
                y: 222,
                w: 58,
                h: FLOOR_Y - 222,
                vx: 0,
                vy: 0,
                slots: [460, 605, 250],
                slotIndex: 0,
                phase: "cooldown", // 'cooldown' | 'telegraph' | 'active'
                timer: 2.8,
                active: false,
                telegraph: 0,
                label: "DEPTH COLUMN"
            }
        ];
    }

    function clearInputs() {
        input.left = false;
        input.right = false;
        input.jumpQueued = false;
        input.tempUp = false;
        input.tempDown = false;
    }

    function resetSimulationState(levelNum) {
        const cfg = LEVEL_CONFIG[levelNum] || LEVEL_CONFIG[1];
        state.currentLevel = levelNum;
        state.elapsedTime = 0;

        state.player.x = 110;
        state.player.y = FLOOR_Y - state.player.height;
        state.player.vx = 0;
        state.player.vy = 0;
        state.player.onGround = true;
        state.player.facing = 1;
        state.player.health = 100;
        state.player.alive = true;
        state.player.walkCycle = 0;

        state.temperature = 48;
        state.centralPressure = cfg.pressureBase;
        state.flaskTemperature = 35;
        state.condensationProgress = 0;
        state.elixirPurity = 0;
        state.condensationActive = false;
        state.flaskOverheating = false;
        state.pressureCritical = false;
        state.elixirIsolated = false;

        state.surgeTimer = cfg.surgeInterval;
        state.surgeTelegraph = 0;
        state.surgeActiveBoost = 0;
        state.depthGradients = buildLevelHazards(levelNum);

        state.vaporPackets = [];
        state.elixirDroplets = [];
        state.particles = [];
        state.floatingAlerts = [];
        state.screenShake = 0;
        state.warnBeepCooldown = 0;
        state.nearStation = null;

        hudLevelLabel.textContent = cfg.title;
    }

    function loadLevel(levelNum) {
        clearInputs();
        btnPause.textContent = "⏸ Pause";
        state.gameState = "playing";
        resetSimulationState(levelNum);
        hideAllOverlays();
        updateHUD();
    }

    function initGame() {
        clearInputs();
        btnPause.textContent = "⏸ Pause";
        initAmbientBubbles();
        state.gameState = "menu";
        resetSimulationState(1);
        showOverlay(overlayMenu);
        updateHUD();
    }

    function restartLevel() {
        loadLevel(state.currentLevel);
        addFloatingAlert(W / 2, 140, `LEVEL ${state.currentLevel} RESTARTED`, "#55d6be");
        playTone(440, 0.14, "triangle", 0.08, 660);
    }

    function advanceLevel() {
        if (state.currentLevel === 1) {
            loadLevel(2);
            addFloatingAlert(W / 2, 130, "DIVE TO 4,200m — WATCH FOR DEPTH GRADIENTS!", "#ffd166");
            playTone(392, 0.25, "triangle", 0.09, 587);
        } else {
            triggerWin();
        }
    }

    // =========================================================================
    // OVERLAY & STATE TRANSITIONS
    // =========================================================================

    function hideAllOverlays() {
        [overlayMenu, overlayPause, overlayLevelComplete, overlayVictory, overlayGameOver]
            .forEach(el => el.classList.remove("active"));
    }

    function showOverlay(el) {
        hideAllOverlays();
        if (el) el.classList.add("active");
    }

    function togglePause() {
        clearInputs();
        if (state.gameState === "playing") {
            state.gameState = "paused";
            showOverlay(overlayPause);
            btnPause.textContent = "▶ Resume";
        } else if (state.gameState === "paused") {
            state.gameState = "playing";
            hideAllOverlays();
            btnPause.textContent = "⏸ Pause";
        }
    }

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function triggerWin() {
        clearInputs();
        state.elixirIsolated = true;
        const purityDisplay = `${Math.round(state.elixirPurity)}%`;
        const timeDisplay = formatTime(state.elapsedTime);

        if (state.currentLevel === 1) {
            state.gameState = "level_complete";
            l1PurityStat.textContent = purityDisplay;
            l1TimeStat.textContent = timeDisplay;
            showOverlay(overlayLevelComplete);
        } else {
            state.gameState = "won";
            victoryPurityStat.textContent = purityDisplay;
            victoryTimeStat.textContent = timeDisplay;
            showOverlay(overlayVictory);
        }

        // Celebratory arpeggio
        playTone(523.25, 0.16, "triangle", 0.09);
        setTimeout(() => playTone(659.25, 0.16, "triangle", 0.09), 110);
        setTimeout(() => playTone(783.99, 0.28, "triangle", 0.1), 220);
    }

    function triggerLose(reason) {
        if (state.gameState === "lost") return;
        clearInputs();
        state.gameState = "lost";
        state.player.alive = false;
        state.player.health = 0;
        state.screenShake = 14;
        gameoverReason.textContent = reason;
        showOverlay(overlayGameOver);
        updateHUD();
        playTone(170, 0.4, "sawtooth", 0.1, 70);
    }

    // =========================================================================
    // PLAYER ACTIONS (CONDENSE, INTERACT, TEMPERATURE, JUMP)
    // =========================================================================

    function addFloatingAlert(x, y, text, color = "#3ef2ff") {
        state.floatingAlerts.push({ x, y, text, color, life: 1.7, maxLife: 1.7 });
    }

    function spawnSplashParticles(x, y, color, count = 14) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = 45 + Math.random() * 140;
            state.particles.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 35,
                r: 2 + Math.random() * 3.5,
                color,
                life: 0.55 + Math.random() * 0.45,
                maxLife: 1.0
            });
        }
    }

    function spawnVaporPacket() {
        state.vaporPackets.push({
            t: 0,
            speed: state.currentLevel === 1 ? 0.42 : 0.46,
            size: 7 + Math.random() * 4
        });
    }

    function activateCondensation() {
        if (state.gameState !== "playing") return;
        if (state.condensationProgress >= 100) {
            addFloatingAlert(STATIONS.flask.x, STATIONS.flask.y - 110, "FLASK FULL — PRESS [E] TO ISOLATE!", "#ffd166");
            return;
        }
        if (!state.condensationActive) {
            state.condensationActive = true;
            addFloatingAlert(STATIONS.node1.x, STATIONS.node1.y - 95, "CONDENSATION ACTIVATED!", "#3ef2ff");
            playTone(330, 0.18, "sine", 0.08, 520);
        } else {
            // Pressing Space again injects an immediate vapor fraction pulse
            addFloatingAlert(STATIONS.node1.x, STATIONS.node1.y - 95, "VAPOR PULSE!", "#55d6be");
            playTone(440, 0.1, "sine", 0.06, 560);
        }
        spawnVaporPacket();
        spawnSplashParticles(STATIONS.node1.x, STATIONS.node1.y - 50, "#3ef2ff", 10);
    }

    function adjustTemperatureInstant(delta) {
        if (state.gameState !== "playing") return;
        state.temperature = Math.max(10, Math.min(105, state.temperature + delta));
    }

    function interactWithAlembic() {
        if (state.gameState !== "playing") return;
        const px = state.player.x + state.player.width / 2;
        const py = state.player.y + state.player.height / 2;

        // 1. Check Flask Isolation when condensation is complete
        const distFlask = Math.hypot(px - STATIONS.flask.x, py - (STATIONS.flask.y - 45));
        if (state.condensationProgress >= 100 && (distFlask < 135 || state.nearStation === "flask")) {
            spawnSplashParticles(STATIONS.flask.x, STATIONS.flask.y - 55, "#ffd166", 26);
            triggerWin();
            return;
        }

        // 2. Check Ballast Pressure Valve
        const distValve = Math.hypot(px - STATIONS.valve.x, py - (STATIONS.valve.y - 30));
        if (distValve < 115 || state.nearStation === "valve") {
            const prev = state.centralPressure;
            state.centralPressure = Math.max(12, state.centralPressure - 32);
            const dropped = Math.round(prev - state.centralPressure);
            addFloatingAlert(STATIONS.valve.x, STATIONS.valve.y - 80, `PRESSURE VENTED (-${dropped}%)`, "#5ef29e");
            spawnSplashParticles(STATIONS.valve.x, STATIONS.valve.y - 30, "#a8f7ff", 18);
            playVentHiss();
            return;
        }

        // 3. Check Node 1 or Node 2 (Boost vapor / prime chamber)
        const distNode1 = Math.hypot(px - STATIONS.node1.x, py - (STATIONS.node1.y - 35));
        const distNode2 = Math.hypot(px - STATIONS.node2.x, py - (STATIONS.node2.y - 35));
        if (distNode1 < 110 || distNode2 < 110) {
            if (!state.condensationActive) {
                activateCondensation();
            } else {
                spawnVaporPacket();
                state.condensationProgress = Math.min(100, state.condensationProgress + 3.5);
                if (state.elixirPurity < 96) {
                    state.elixirPurity = Math.min(100, state.elixirPurity + 3.5);
                }
                const targetNode = distNode1 < distNode2 ? STATIONS.node1 : STATIONS.node2;
                addFloatingAlert(targetNode.x, targetNode.y - 90, "CHAMBER PRIMED (+VAPOR)", "#55d6be");
                spawnSplashParticles(targetNode.x, targetNode.y - 45, "#55d6be", 12);
                playTone(500, 0.12, "triangle", 0.06, 650);
            }
            return;
        }

        // 4. Convenience fallback if player is elsewhere
        if (state.condensationProgress >= 100) {
            addFloatingAlert(px, py - 40, "Move to Pure Elixir Flask (bottom right)!", "#ffd166");
        } else if (state.centralPressure >= 65) {
            addFloatingAlert(px, py - 40, "Move to Center Ballast Valve to vent!", "#ffd166");
        } else {
            addFloatingAlert(px, py - 40, "Move near a Chamber, Valve, or Flask!", "#8ab4c4");
        }
    }

    // =========================================================================
    // SIMULATION UPDATE SUBSYSTEMS
    // =========================================================================

    function updatePlayer(dt) {
        const p = state.player;
        if (!p.alive) return;

        const moveSpeed = 285;
        let moveDir = 0;
        if (input.left) moveDir -= 1;
        if (input.right) moveDir += 1;

        p.vx = moveDir * moveSpeed;
        if (moveDir !== 0) {
            p.facing = moveDir;
            p.walkCycle += dt * 11;
        } else {
            p.walkCycle = 0;
        }

        // Check hydro-bubble updraft columns
        let inUpdraft = false;
        const pCenterX = p.x + p.width / 2;
        const pCenterY = p.y + p.height / 2;
        for (const u of UPDRAFTS) {
            if (pCenterX >= u.x && pCenterX <= u.x + u.w && pCenterY >= u.y && pCenterY <= u.y + u.h) {
                inUpdraft = true;
                break;
            }
        }

        if (input.jumpQueued) {
            if (p.onGround || inUpdraft) {
                p.vy = -575;
                p.onGround = false;
                spawnSplashParticles(p.x + p.width / 2, p.y + p.height, "#7ef7ff", 6);
                playTone(290, 0.11, "sine", 0.06, 460);
            }
            input.jumpQueued = false;
        }

        if (inUpdraft) {
            p.vy -= 1850 * dt;
            if (p.vy < -270) p.vy = -270;
        } else {
            p.vy += 1450 * dt;
            if (p.vy > 780) p.vy = 780;
        }

        // Horizontal integration
        p.x += p.vx * dt;
        if (p.x < 10) p.x = 10;
        if (p.x + p.width > W - 10) p.x = W - 10 - p.width;

        // Vertical integration + solid-top platform collision
        const prevBottom = p.y + p.height;
        p.y += p.vy * dt;
        p.onGround = false;

        for (const plat of PLATFORMS) {
            const withinX = p.x + p.width - 4 > plat.x && p.x + 4 < plat.x + plat.w;
            if (withinX && p.vy >= 0) {
                const newBottom = p.y + p.height;
                if (prevBottom <= plat.y + 10 && newBottom >= plat.y) {
                    p.y = plat.y - p.height;
                    p.vy = 0;
                    p.onGround = true;
                }
            }
        }

        // Vertical boundary restrictions
        if (p.y < 10) {
            p.y = 10;
            if (p.vy < 0) p.vy = 0;
        }
        if (p.y + p.height > FLOOR_Y) {
            p.y = FLOOR_Y - p.height;
            p.vy = 0;
            p.onGround = true;
        }

        // Identify nearest interactive station for prompt badge
        const cx = p.x + p.width / 2;
        const cy = p.y + p.height / 2;
        state.nearStation = null;
        if (Math.hypot(cx - STATIONS.flask.x, cy - (STATIONS.flask.y - 45)) < 125) {
            state.nearStation = "flask";
        } else if (Math.hypot(cx - STATIONS.valve.x, cy - (STATIONS.valve.y - 30)) < 105) {
            state.nearStation = "valve";
        } else if (Math.hypot(cx - STATIONS.node1.x, cy - (STATIONS.node1.y - 35)) < 105) {
            state.nearStation = "node1";
        } else if (Math.hypot(cx - STATIONS.node2.x, cy - (STATIONS.node2.y - 35)) < 105) {
            state.nearStation = "node2";
        }
    }

    function updateTemperature(dt) {
        const cfg = LEVEL_CONFIG[state.currentLevel];

        // Player thermal regulation (UP/DOWN arrows or UI buttons)
        if (input.tempUp) {
            state.temperature += 28 * dt;
        }
        if (input.tempDown) {
            state.temperature -= 30 * dt;
        }

        // Process heat dynamics
        if (state.condensationActive && state.condensationProgress < 100) {
            state.temperature += cfg.heatRateActive * dt;
        } else {
            state.temperature += cfg.heatRateIdle * dt;
        }
        state.temperature = Math.max(12, Math.min(108, state.temperature));

        // Flask temperature tracks chamber temperature when hot, cools when chamber is safe
        if (state.temperature > 68) {
            const excess = (state.temperature - 68) * 0.42;
            state.flaskTemperature += (3.2 + excess) * dt;
        } else {
            const targetFlask = Math.max(24, state.temperature * 0.72);
            state.flaskTemperature += (targetFlask - state.flaskTemperature) * 0.85 * dt;
        }
        state.flaskTemperature = Math.max(20, Math.min(102, state.flaskTemperature));

        state.flaskOverheating = state.flaskTemperature >= 75;

        if (state.flaskTemperature >= 100) {
            triggerLose("Flask Overheated! Chamber heat pushed the glass condenser past 100°C.");
        }
    }

    function updatePressure(dt) {
        const cfg = LEVEL_CONFIG[state.currentLevel];

        // Natural pressure buildup
        if (state.condensationActive && state.condensationProgress < 100) {
            state.centralPressure += cfg.pressureActiveRate * dt;
        } else {
            // Slight ambient drift toward base
            if (state.centralPressure > cfg.pressureBase) {
                state.centralPressure -= 1.2 * dt;
            }
        }

        // High chamber temp accelerates pressure
        if (state.temperature > 72) {
            state.centralPressure += (state.temperature - 70) * 0.16 * dt;
        }

        // Level 1 safety cap unless user deliberately overheats
        if (state.currentLevel === 1 && state.temperature <= 72) {
            state.centralPressure = Math.min(cfg.pressureMaxNatural, state.centralPressure);
        }

        // Level 2 periodic abyssal pressure surges
        if (cfg.hasPressureSurges && state.condensationProgress < 100) {
            state.surgeTimer -= dt;
            if (state.surgeTimer <= 2.2 && state.surgeTimer > 0) {
                state.surgeTelegraph = state.surgeTimer;
            } else {
                state.surgeTelegraph = 0;
            }
            if (state.surgeTimer <= 0) {
                state.surgeTimer = cfg.surgeInterval;
                state.surgeActiveBoost = 1.4;
                addFloatingAlert(STATIONS.valve.x, 235, "⚠️ ABYSSAL PRESSURE SURGE!", "#ff7b87");
                playTone(210, 0.22, "sawtooth", 0.06, 160);
            }
            if (state.surgeActiveBoost > 0) {
                state.centralPressure += 9.5 * dt;
                state.surgeActiveBoost -= dt;
            }
        }

        state.centralPressure = Math.max(8, Math.min(102, state.centralPressure));
        state.pressureCritical = state.centralPressure >= 80;

        if (state.centralPressure >= 100) {
            triggerLose("Central Pressure Exceeded Critical Redline (100%)! Vent ballast pressure with [E].");
        }
    }

    function updateCondensation(dt) {
        const cfg = LEVEL_CONFIG[state.currentLevel];
        const inOptimalTemp = state.temperature >= cfg.optTempMin && state.temperature <= cfg.optTempMax;

        if (state.condensationActive && state.condensationProgress < 100) {
            // Spawn continuous vapor packets along the two-node pipeline
            if (state.vaporPackets.length < 7 && Math.random() < dt * 2.6) {
                spawnVaporPacket();
            }

            if (inOptimalTemp) {
                const nearBonus = (state.nearStation === "node1" || state.nearStation === "node2") ? 1.2 : 1.0;
                const deltaProgress = cfg.condenseSpeed * nearBonus * dt;
                const prevFloor = Math.floor(state.condensationProgress / 8);
                state.condensationProgress = Math.min(100, state.condensationProgress + deltaProgress);

                // Purity rises cleanly toward 100% during optimal condensation
                const targetPurity = 100;
                state.elixirPurity += (targetPurity - state.elixirPurity) * 0.55 * dt;
                state.elixirPurity = Math.min(100, Math.max(state.elixirPurity, state.condensationProgress * 0.96));

                // Spawn glowing elixir droplet from Node 2 down to Flask
                if (Math.floor(state.condensationProgress / 8) > prevFloor || Math.random() < dt * 3.5) {
                    state.elixirDroplets.push({
                        x: STATIONS.node2.x + 28 + (Math.random() * 8 - 4),
                        y: STATIONS.node2.y + 8,
                        vy: 120 + Math.random() * 50,
                        r: 4 + Math.random() * 2
                    });
                }

                if (state.condensationProgress >= 100) {
                    state.condensationProgress = 100;
                    state.elixirPurity = Math.max(88, Math.round(state.elixirPurity));
                    addFloatingAlert(STATIONS.flask.x, STATIONS.flask.y - 120, "PURE ELIXIR READY! PRESS [E] AT FLASK!", "#ffd166");
                    playTone(587.33, 0.2, "triangle", 0.08, 880);
                }
            } else if (state.temperature < cfg.optTempMin) {
                // Too cold: minimal slow condensation
                state.condensationProgress = Math.min(100, state.condensationProgress + 1.2 * dt);
            } else {
                // Too hot: vapor boils off instead of condensing cleanly
                state.elixirPurity = Math.max(35, state.elixirPurity - 3.5 * dt);
            }
        }

        // Advance vapor packets from Node 1 -> Bridge Manifold -> Node 2
        for (let i = state.vaporPackets.length - 1; i >= 0; i--) {
            const vp = state.vaporPackets[i];
            vp.t += vp.speed * dt;
            if (vp.t >= 1) {
                state.vaporPackets.splice(i, 1);
            }
        }

        // Advance dripping elixir droplets into flask
        const flaskTopY = FLOOR_Y - 82;
        for (let i = state.elixirDroplets.length - 1; i >= 0; i--) {
            const d = state.elixirDroplets[i];
            d.vy += 320 * dt;
            d.y += d.vy * dt;
            if (d.y >= flaskTopY) {
                state.elixirDroplets.splice(i, 1);
            }
        }
    }

    function updateHazards(dt) {
        if (!LEVEL_CONFIG[state.currentLevel].hasHazards) return;

        for (const h of state.depthGradients) {
            if (h.kind === "sweeper") {
                h.x += h.vx * dt;
                if (h.x <= h.minX) {
                    h.x = h.minX;
                    h.vx = Math.abs(h.vx);
                } else if (h.x + h.w >= h.maxX) {
                    h.x = h.maxX - h.w;
                    h.vx = -Math.abs(h.vx);
                }
            } else if (h.kind === "column") {
                h.timer -= dt;
                if (h.phase === "cooldown" && h.timer <= 0) {
                    h.slotIndex = (h.slotIndex + 1) % h.slots.length;
                    h.x = h.slots[h.slotIndex];
                    h.phase = "telegraph";
                    h.timer = 2.4;
                    h.active = false;
                    h.telegraph = 1;
                } else if (h.phase === "telegraph" && h.timer <= 0) {
                    h.phase = "active";
                    h.timer = 2.7;
                    h.active = true;
                    h.telegraph = 0;
                    playTone(150, 0.18, "sawtooth", 0.05, 110);
                } else if (h.phase === "active" && h.timer <= 0) {
                    h.phase = "cooldown";
                    h.timer = 3.0;
                    h.active = false;
                }
            }
        }
    }

    function checkCollisions() {
        if (!state.player.alive || !LEVEL_CONFIG[state.currentLevel].hasHazards) return;

        // Slightly forgiving hitbox for beginner-friendly feel
        const px = state.player.x + 5;
        const py = state.player.y + 6;
        const pw = state.player.width - 10;
        const ph = state.player.height - 10;

        for (const h of state.depthGradients) {
            if (!h.active) continue;
            const hit =
                px < h.x + h.w - 4 &&
                px + pw > h.x + 4 &&
                py < h.y + h.h - 4 &&
                py + ph > h.y + 4;
            if (hit) {
                spawnSplashParticles(px + pw / 2, py + ph / 2, "#ff4757", 28);
                triggerLose("Crushed by a Moving Depth Gradient! Jump or relocate when abyssal waves sweep.");
                return;
            }
        }
    }

    function updateVisualEffects(dt) {
        for (const b of state.ambientBubbles) {
            b.y -= b.speed * dt;
            b.wobble += dt * 2.2;
            b.x += Math.sin(b.wobble) * 12 * dt;
            if (b.y < -12) {
                b.y = H + 10;
                b.x = Math.random() * W;
            }
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vy += 120 * dt;
            pt.life -= dt;
            if (pt.life <= 0) state.particles.splice(i, 1);
        }

        for (let i = state.floatingAlerts.length - 1; i >= 0; i--) {
            const al = state.floatingAlerts[i];
            al.y -= 26 * dt;
            al.life -= dt;
            if (al.life <= 0) state.floatingAlerts.splice(i, 1);
        }

        if (state.screenShake > 0) {
            state.screenShake = Math.max(0, state.screenShake - 28 * dt);
        }

        if (state.warnBeepCooldown > 0) {
            state.warnBeepCooldown -= dt;
        }
        if ((state.flaskOverheating || state.pressureCritical) && state.warnBeepCooldown <= 0 && state.gameState === "playing") {
            playTone(680, 0.08, "square", 0.03);
            state.warnBeepCooldown = 1.6;
        }
    }

    // =========================================================================
    // HUD RENDERING
    // =========================================================================

    function setCardStatus(card, statusClass) {
        card.classList.remove("status-safe", "status-warning", "status-critical", "status-info");
        card.classList.add(statusClass);
    }

    function updateHUD() {
        const cfg = LEVEL_CONFIG[state.currentLevel];

        // 1. Temperature Card
        const temp = Math.round(state.temperature);
        hudTempVal.textContent = `${temp}°C`;
        hudTempBar.style.width = `${Math.min(100, Math.max(0, state.temperature))}%`;
        if (hudTempRange) {
            hudTempRange.textContent = `Opt: ${cfg.optTempMin}–${cfg.optTempMax}°C`;
        }
        if (hudOptimalBand) {
            const bandLeft = Math.max(0, Math.min(100, cfg.optTempMin));
            const bandRight = Math.max(bandLeft, Math.min(100, cfg.optTempMax));
            hudOptimalBand.style.left = `${bandLeft}%`;
            hudOptimalBand.style.width = `${bandRight - bandLeft}%`;
            hudOptimalBand.title = `Optimal Condensation Range (${cfg.optTempMin}°C - ${cfg.optTempMax}°C)`;
        }

        if (temp >= 84) {
            setCardStatus(cardTemp, "status-critical");
            hudTempState.textContent = "CRITICAL HEAT";
        } else if (temp > cfg.optTempMax || temp < cfg.optTempMin) {
            setCardStatus(cardTemp, "status-warning");
            hudTempState.textContent = temp < cfg.optTempMin ? "TOO COLD (Press ↑)" : "TOO HOT (Press ↓)";
        } else {
            setCardStatus(cardTemp, "status-safe");
            hudTempState.textContent = "OPTIMAL";
        }

        // 2. Central Pressure Card
        const pres = Math.round(state.centralPressure);
        hudPressureVal.textContent = `${pres}%`;
        hudPressureBar.style.width = `${Math.min(100, pres)}%`;

        if (pres >= 82) {
            setCardStatus(cardPressure, "status-critical");
            hudPressureState.textContent = "REDLINE! VENT [E]";
        } else if (pres >= 62) {
            setCardStatus(cardPressure, "status-warning");
            hudPressureState.textContent = "ELEVATED";
        } else {
            setCardStatus(cardPressure, "status-safe");
            hudPressureState.textContent = "STABLE";
        }

        // 3. Flask Thermal Card
        const fTemp = Math.round(state.flaskTemperature);
        hudFlaskVal.textContent = `${fTemp}°C`;
        hudFlaskBar.style.width = `${Math.min(100, fTemp)}%`;

        if (fTemp >= 88) {
            setCardStatus(cardFlask, "status-critical");
            hudFlaskState.textContent = "OVERHEATING!";
        } else if (fTemp >= 75) {
            setCardStatus(cardFlask, "status-warning");
            hudFlaskState.textContent = "WARNING";
        } else {
            setCardStatus(cardFlask, "status-safe");
            hudFlaskState.textContent = "SAFE";
        }

        // 4. Condensation Card
        const cond = Math.round(state.condensationProgress);
        hudCondenseVal.textContent = `${cond}%`;
        hudCondenseBar.style.width = `${cond}%`;
        if (cond >= 100) {
            hudCondenseState.textContent = "COMPLETE — ISOLATE!";
        } else if (state.condensationActive) {
            hudCondenseState.textContent = "CONDENSING...";
        } else {
            hudCondenseState.textContent = "STANDBY (SPACE)";
        }

        // 5. Purity Card
        const pur = Math.round(state.elixirPurity);
        hudPurityVal.textContent = `${pur}%`;
        hudPurityBar.style.width = `${pur}%`;
        if (cond >= 100) {
            setCardStatus(cardPurity, "status-safe");
            hudPurityState.textContent = "READY TO ISOLATE";
        } else if (pur >= 75) {
            setCardStatus(cardPurity, "status-safe");
            hudPurityState.textContent = "HIGH PURITY";
        } else {
            setCardStatus(cardPurity, "status-info");
            hudPurityState.textContent = "COLLECTING";
        }

        // Dynamic Objective Instructions
        if (state.gameState === "menu") {
            objectiveText.textContent = "Review controls below and launch Level 1 to begin!";
        } else if (state.flaskTemperature >= 80) {
            objectiveText.textContent = "WARNING: Flask overheating! Hold DOWN ARROW (↓) or Temp − immediately!";
        } else if (state.centralPressure >= 78) {
            objectiveText.textContent = "CRITICAL PRESSURE: Move to the Center Ballast Valve and press [E] to vent!";
        } else if (cond >= 100) {
            objectiveText.textContent = "Condensation complete! Move to the Pure Elixir Flask (bottom right) and press [E] to isolate!";
        } else if (!state.condensationActive) {
            objectiveText.textContent = "Press [SPACE] to activate condensation and route vapor through both alembic nodes.";
        } else if (temp > cfg.optTempMax || temp < cfg.optTempMin) {
            objectiveText.textContent = `Regulate temperature with [↑] / [↓] into the green zone (${cfg.optTempMin}°C–${cfg.optTempMax}°C)!`;
        } else if (state.currentLevel === 2) {
            objectiveText.textContent = "Dodge crushing depth gradients, keep temp green, and vent central pressure with [E]!";
        } else {
            objectiveText.textContent = "Great! Keep Chamber Temp in the green band while pure elixir fills the flask.";
        }
    }

    // =========================================================================
    // CANVAS SCENE RENDERING
    // =========================================================================

    function getConduitPoint(t) {
        // Two-segment smooth curve: Node 1 (195,350) -> Central Manifold (550,248) -> Node 2 (905,350)
        if (t <= 0.5) {
            const u = t * 2;
            const p0 = { x: 195, y: 348 };
            const p1 = { x: 350, y: 245 };
            const p2 = { x: 550, y: 245 };
            const ix = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
            const iy = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
            return { x: ix, y: iy };
        } else {
            const u = (t - 0.5) * 2;
            const p0 = { x: 550, y: 245 };
            const p1 = { x: 750, y: 245 };
            const p2 = { x: 905, y: 348 };
            const ix = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
            const iy = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
            return { x: ix, y: iy };
        }
    }

    function drawBackground(now, cfg) {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, cfg.bgTop);
        grad.addColorStop(0.65, "#031626");
        grad.addColorStop(1, cfg.bgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Volumetric abyssal light shafts
        ctx.save();
        for (let i = 0; i < 4; i++) {
            const sx = 140 + i * 260 + Math.sin(now * 0.4 + i) * 18;
            const shaftGrad = ctx.createLinearGradient(sx, 0, sx + 90, H);
            shaftGrad.addColorStop(0, "rgba(62, 242, 255, 0.08)");
            shaftGrad.addColorStop(1, "rgba(62, 242, 255, 0)");
            ctx.fillStyle = shaftGrad;
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx + 115, 0);
            ctx.lineTo(sx + 230, H);
            ctx.lineTo(sx + 20, H);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // Distant trench rock silhouettes
        ctx.fillStyle = "rgba(2, 11, 20, 0.7)";
        ctx.beginPath();
        ctx.moveTo(0, H);
        ctx.lineTo(0, 220);
        ctx.lineTo(75, 290);
        ctx.lineTo(130, 480);
        ctx.lineTo(280, 520);
        ctx.lineTo(540, 500);
        ctx.lineTo(840, 515);
        ctx.lineTo(975, 340);
        ctx.lineTo(1035, 240);
        ctx.lineTo(W, 180);
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();

        // Hydrothermal glowing floor vents
        const vents = [130, 550, 860];
        for (const vx of vents) {
            const vg = ctx.createRadialGradient(vx, FLOOR_Y, 4, vx, FLOOR_Y - 15, 90);
            vg.addColorStop(0, cfg.ventColor);
            vg.addColorStop(0.4, "rgba(42, 180, 190, 0.25)");
            vg.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = vg;
            ctx.beginPath();
            ctx.arc(vx, FLOOR_Y, 90, Math.PI, 0);
            ctx.fill();
        }

        // Bioluminescent abyssal kelp & trench flora
        const floraPositions = [58, 92, 235, 310, 705, 745, 940, 1020];
        ctx.save();
        for (let i = 0; i < floraPositions.length; i++) {
            const fx = floraPositions[i];
            const height = 42 + (i % 3) * 18;
            const sway = Math.sin(now * 1.4 + i * 1.1) * 8;
            ctx.strokeStyle = i % 2 === 0 ? "rgba(38, 178, 168, 0.55)" : "rgba(56, 145, 196, 0.5)";
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(fx, FLOOR_Y);
            ctx.quadraticCurveTo(fx + sway * 0.6, FLOOR_Y - height * 0.55, fx + sway, FLOOR_Y - height);
            ctx.stroke();

            // Bioluminescent tip bulb
            const tipX = fx + sway;
            const tipY = FLOOR_Y - height;
            const pulse = 0.55 + 0.35 * Math.sin(now * 2.5 + i);
            ctx.fillStyle = i % 2 === 0
                ? `rgba(85, 255, 225, ${pulse.toFixed(2)})`
                : `rgba(110, 215, 255, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Chamber-ballast tanks anchored to trench walls
        const ballastTanks = [
            { x: 24, y: 310, w: 34, h: 96 },
            { x: W - 58, y: 295, w: 34, h: 110 }
        ];
        ctx.save();
        for (const tank of ballastTanks) {
            ctx.fillStyle = "rgba(18, 42, 62, 0.72)";
            ctx.strokeStyle = "rgba(85, 214, 190, 0.35)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(tank.x, tank.y, tank.w, tank.h, 10);
            ctx.fill();
            ctx.stroke();

            // Ballast pressure porthole
            ctx.fillStyle = "rgba(62, 242, 255, 0.25)";
            ctx.beginPath();
            ctx.arc(tank.x + tank.w / 2, tank.y + 24, 7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Drifting bioluminescent spores
        ctx.save();
        for (let i = 0; i < 14; i++) {
            const sx = ((i * 83 + now * (8 + (i % 4) * 3)) % (W - 40)) + 20;
            const sy = 70 + ((i * 47 + Math.sin(now * 0.9 + i) * 18) % (FLOOR_Y - 120));
            const alpha = 0.22 + 0.22 * Math.sin(now * 2 + i * 1.7);
            ctx.fillStyle = `rgba(95, 245, 225, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Depth watermark
        ctx.fillStyle = "rgba(138, 180, 196, 0.22)";
        ctx.font = "700 13px 'Segoe UI', sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(cfg.depthLabel, W - 20, 28);
        ctx.textAlign = "left";
    }

    function drawUpdrafts(now) {
        for (const u of UPDRAFTS) {
            const g = ctx.createLinearGradient(0, u.y + u.h, 0, u.y);
            g.addColorStop(0, "rgba(62, 242, 255, 0.22)");
            g.addColorStop(1, "rgba(62, 242, 255, 0.02)");
            ctx.fillStyle = g;
            ctx.fillRect(u.x, u.y, u.w, u.h);

            // Rising bubble chevrons
            ctx.strokeStyle = "rgba(110, 248, 255, 0.45)";
            ctx.lineWidth = 2;
            for (let k = 0; k < 4; k++) {
                const offset = ((now * 65 + k * 58) % u.h);
                const cy = u.y + u.h - offset;
                ctx.beginPath();
                ctx.moveTo(u.x + 11, cy + 7);
                ctx.lineTo(u.x + u.w / 2, cy);
                ctx.lineTo(u.x + u.w - 11, cy + 7);
                ctx.stroke();
            }
        }
    }

    function drawPlatforms() {
        for (const plat of PLATFORMS) {
            if (plat.type === "floor") {
                const fg = ctx.createLinearGradient(0, plat.y, 0, H);
                fg.addColorStop(0, "#153d54");
                fg.addColorStop(0.25, "#0b2436");
                fg.addColorStop(1, "#030c14");
                ctx.fillStyle = fg;
                ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

                ctx.fillStyle = "#55d6be";
                ctx.fillRect(plat.x, plat.y, plat.w, 3);
            } else {
                // Steel-brass catwalk platform
                const pg = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
                pg.addColorStop(0, "#245d78");
                pg.addColorStop(1, "#0e2d3f");
                ctx.fillStyle = pg;
                ctx.beginPath();
                ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 5);
                ctx.fill();

                ctx.strokeStyle = "#55d6be";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(plat.x + 4, plat.y + 1);
                ctx.lineTo(plat.x + plat.w - 4, plat.y + 1);
                ctx.stroke();

                // Rivet dots
                ctx.fillStyle = "rgba(176, 232, 240, 0.45)";
                for (let rx = plat.x + 14; rx < plat.x + plat.w - 10; rx += 32) {
                    ctx.beginPath();
                    ctx.arc(rx, plat.y + plat.h / 2 + 1, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }

    function drawAlembicMachinery(now, cfg) {
        // 1. Hydrothermal intake pipe from floor vent (130, 548) to Node 1 (195, 410)
        ctx.lineCap = "round";
        ctx.strokeStyle = "#2b6e82";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(130, FLOOR_Y);
        ctx.lineTo(130, 445);
        ctx.quadraticCurveTo(130, 405, 165, 370);
        ctx.stroke();

        // 2. Main Glass Conduit Pipeline: Node 1 -> Central Manifold -> Node 2
        ctx.strokeStyle = "rgba(85, 214, 190, 0.25)";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(195, 348);
        ctx.quadraticCurveTo(350, 245, 550, 245);
        ctx.quadraticCurveTo(750, 245, 905, 348);
        ctx.stroke();

        ctx.strokeStyle = state.condensationActive ? "#3ef2ff" : "#3a7d8c";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(195, 348);
        ctx.quadraticCurveTo(350, 245, 550, 245);
        ctx.quadraticCurveTo(750, 245, 905, 348);
        ctx.stroke();

        // Vapor packets moving through the conduit
        for (const vp of state.vaporPackets) {
            const pt = getConduitPoint(vp.t);
            const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, vp.size * 1.9);
            glow.addColorStop(0, "#ffffff");
            glow.addColorStop(0.4, "#3ef2ff");
            glow.addColorStop(1, "rgba(62, 242, 255, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, vp.size * 1.9, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. Node 1: Primary Vapor Chamber (195, 410)
        drawGlassChamber(195, 410, "NODE 1", state.condensationActive ? "#3ef2ff" : "#2c8c99", now, false);

        // 4. Central Pressure Core & Ballast Valve (550, 325)
        drawCentralManifold(550, 325, now);

        // 5. Node 2: Secondary Condenser Chamber (905, 410)
        const inOpt = state.temperature >= cfg.optTempMin && state.temperature <= cfg.optTempMax;
        const coilColor = state.temperature > cfg.optTempMax ? "#ff7b87" : (inOpt ? "#5ef29e" : "#80cfff");
        drawGlassChamber(905, 410, "NODE 2", coilColor, now, true);

        // Condenser Drip Spout from Node 2 -> Elixir Flask
        ctx.strokeStyle = "#3a8f9e";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(933, 410);
        ctx.lineTo(933, 452);
        ctx.stroke();

        for (const d of state.elixirDroplets) {
            ctx.fillStyle = "#5ef29e";
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 6. Pure Elixir Collection Flask (945, FLOOR_Y)
        drawElixirFlask(STATIONS.flask.x, STATIONS.flask.y, now);
    }

    function drawGlassChamber(cx, baseY, label, glowColor, now, hasSpiralCoil) {
        const w = 68;
        const h = 82;
        const topY = baseY - h;

        // Brass pedestal
        ctx.fillStyle = "#8a6d3b";
        ctx.fillRect(cx - w / 2 - 4, baseY - 12, w + 8, 12);

        // Glass dome
        const glassGrad = ctx.createLinearGradient(cx - w / 2, topY, cx + w / 2, baseY);
        glassGrad.addColorStop(0, "rgba(180, 245, 255, 0.25)");
        glassGrad.addColorStop(0.5, "rgba(62, 242, 255, 0.12)");
        glassGrad.addColorStop(1, "rgba(10, 45, 62, 0.45)");
        ctx.fillStyle = glassGrad;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, topY, w, h - 10, [28, 28, 8, 8]);
        ctx.fill();
        ctx.stroke();

        // Swirling internal vapor
        const mistAlpha = state.condensationActive ? 0.55 : 0.25;
        ctx.fillStyle = glowColor;
        ctx.globalAlpha = mistAlpha;
        for (let i = 0; i < 3; i++) {
            const ox = Math.sin(now * 2.5 + i * 2) * 12;
            const oy = Math.cos(now * 2 + i * 1.7) * 14;
            ctx.beginPath();
            ctx.arc(cx + ox, topY + 38 + oy, 11, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Spiral cooling coil inside Node 2
        if (hasSpiralCoil) {
            ctx.strokeStyle = glowColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let sy = topY + 18; sy <= baseY - 22; sy += 9) {
                const sx = cx + ((sy % 18 === 0) ? -14 : 14);
                if (sy === topY + 18) ctx.moveTo(cx, sy);
                else ctx.lineTo(sx, sy);
            }
            ctx.stroke();
        }

        // Brass top cap
        ctx.fillStyle = "#b08b49";
        ctx.fillRect(cx - 18, topY - 8, 36, 10);

        // Station Tag
        ctx.fillStyle = "#c8eef5";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, cx, topY - 14);
        ctx.textAlign = "left";
    }

    function drawCentralManifold(cx, baseY, now) {
        const dialY = baseY - 76;

        // Vertical support stanchion to conduit
        ctx.fillStyle = "#1c4b61";
        ctx.fillRect(cx - 10, dialY, 20, 76);

        // Pressure Dial Housing
        const pRatio = state.centralPressure / 100;
        const pColor = pRatio >= 0.82 ? "#ff4757" : (pRatio >= 0.62 ? "#f5b942" : "#2ecc71");

        ctx.fillStyle = "#082233";
        ctx.strokeStyle = pColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, dialY, 29, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Redline zone arc
        ctx.strokeStyle = "rgba(255, 71, 87, 0.7)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, dialY, 22, -Math.PI * 0.15, Math.PI * 0.25);
        ctx.stroke();

        // Pressure needle
        const needleAngle = -Math.PI * 1.2 + pRatio * Math.PI * 1.45;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, dialY);
        ctx.lineTo(cx + Math.cos(needleAngle) * 20, dialY + Math.sin(needleAngle) * 20);
        ctx.stroke();

        // Interactive Valve Wheel beside stanchion
        const wx = cx + 38;
        const wy = baseY - 26;
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wx, wy, 14, 0, Math.PI * 2);
        ctx.stroke();
        const rot = now * (state.pressureCritical ? 3 : 0.4);
        for (let k = 0; k < 4; k++) {
            const a = rot + (k * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + Math.cos(a) * 14, wy + Math.sin(a) * 14);
            ctx.stroke();
        }

        ctx.fillStyle = "#c8eef5";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BALLAST VALVE", cx, dialY - 36);
        ctx.textAlign = "left";
    }

    function drawElixirFlask(cx, baseY, now) {
        const flaskH = 92;
        const topY = baseY - flaskH;
        const fillRatio = state.condensationProgress / 100;
        const ready = state.condensationProgress >= 100;

        // Glowing aura when ready or overheating
        if (ready || state.flaskOverheating) {
            const auraColor = state.flaskOverheating ? "rgba(255, 71, 87, 0.42)" : "rgba(255, 209, 102, 0.45)";
            const aura = ctx.createRadialGradient(cx, baseY - 40, 8, cx, baseY - 40, 74);
            aura.addColorStop(0, auraColor);
            aura.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(cx, baseY - 40, 74, 0, Math.PI * 2);
            ctx.fill();
        }

        // Flask silhouette path (Erlenmeyer flask)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - 14, topY);
        ctx.lineTo(cx + 14, topY);
        ctx.lineTo(cx + 14, topY + 26);
        ctx.lineTo(cx + 42, baseY - 12);
        ctx.quadraticCurveTo(cx + 44, baseY, cx + 30, baseY);
        ctx.lineTo(cx - 30, baseY);
        ctx.quadraticCurveTo(cx - 44, baseY, cx - 42, baseY - 12);
        ctx.lineTo(cx - 14, topY + 26);
        ctx.closePath();

        // Clip liquid inside flask
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "rgba(180, 245, 255, 0.14)";
        ctx.fillRect(cx - 48, topY, 96, flaskH);

        if (fillRatio > 0) {
            const liqHeight = (flaskH - 12) * fillRatio;
            const liqTop = baseY - liqHeight;
            const liqGrad = ctx.createLinearGradient(0, liqTop, 0, baseY);
            if (state.flaskOverheating) {
                liqGrad.addColorStop(0, "#ff9f43");
                liqGrad.addColorStop(1, "#ee5253");
            } else if (ready) {
                liqGrad.addColorStop(0, "#ffeaa7");
                liqGrad.addColorStop(0.5, "#55efc4");
                liqGrad.addColorStop(1, "#00cec9");
            } else {
                liqGrad.addColorStop(0, "#3ef2ff");
                liqGrad.addColorStop(1, "#008b99");
            }
            ctx.fillStyle = liqGrad;
            ctx.fillRect(cx - 48, liqTop, 96, liqHeight + 5);

            // Surface shimmer
            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.beginPath();
            ctx.ellipse(cx, liqTop, 36 * Math.max(0.35, 1 - fillRatio * 0.55), 3, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Glass outline
        ctx.strokeStyle = state.flaskOverheating ? "#ff4757" : (ready ? "#ffd166" : "#55d6be");
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // Flask Neck Ring & Label
        ctx.fillStyle = "#b08b49";
        ctx.fillRect(cx - 17, topY - 4, 34, 7);

        ctx.fillStyle = ready ? "#ffd166" : "#c8eef5";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ready ? "PURE ELIXIR READY!" : "ELIXIR FLASK", cx, topY - 12);
        ctx.textAlign = "left";
    }

    function drawHazards(now) {
        if (!LEVEL_CONFIG[state.currentLevel].hasHazards) return;

        for (const h of state.depthGradients) {
            if (h.kind === "column" && h.phase === "telegraph") {
                const pulse = 0.45 + Math.sin(now * 14) * 0.3;
                ctx.save();
                ctx.strokeStyle = `rgba(245, 185, 66, ${pulse + 0.25})`;
                ctx.fillStyle = `rgba(245, 185, 66, ${pulse * 0.22})`;
                ctx.lineWidth = 2.5;
                ctx.setLineDash([8, 6]);
                ctx.fillRect(h.x, h.y, h.w, h.h);
                ctx.strokeRect(h.x, h.y, h.w, h.h);
                ctx.setLineDash([]);
                ctx.fillStyle = "#ffd166";
                ctx.font = "800 11px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("⚠️ CRUSHING", h.x + h.w / 2, h.y + 22);
                ctx.fillText(`${h.timer.toFixed(1)}s`, h.x + h.w / 2, h.y + 38);
                ctx.restore();
                continue;
            }

            if (!h.active) continue;

            // Active crushing depth gradient barrier
            ctx.save();
            const g = ctx.createLinearGradient(h.x, h.y, h.x + h.w, h.y + h.h);
            g.addColorStop(0, "rgba(255, 71, 87, 0.82)");
            g.addColorStop(0.5, "rgba(186, 45, 165, 0.72)");
            g.addColorStop(1, "rgba(255, 71, 87, 0.85)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect(h.x, h.y, h.w, h.h, 8);
            ctx.fill();

            ctx.strokeStyle = "#ff9aa2";
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Animated horizontal pressure shear lines
            ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
            ctx.lineWidth = 1.5;
            for (let ly = h.y + 10; ly < h.y + h.h - 6; ly += 14) {
                const shift = Math.sin(now * 10 + ly) * 5;
                ctx.beginPath();
                ctx.moveTo(h.x + 8 + shift, ly);
                ctx.lineTo(h.x + h.w - 8 + shift, ly);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    function drawPlayer(now) {
        const p = state.player;
        const cx = p.x + p.width / 2;
        const bob = p.onGround ? Math.sin(p.walkCycle) * 2 : 0;

        ctx.save();
        ctx.translate(cx, p.y + bob);

        // Oxygen backpack tank
        ctx.fillStyle = "#8a6d3b";
        ctx.beginPath();
        ctx.roundRect(p.facing > 0 ? -16 : 6, 12, 10, 22, 4);
        ctx.fill();

        // Legs
        const legSwing = p.onGround ? Math.sin(p.walkCycle) * 4 : 3;
        ctx.fillStyle = "#1e5166";
        ctx.fillRect(-9, 34, 7, 14 + legSwing * 0.4);
        ctx.fillRect(2, 34, 7, 14 - legSwing * 0.4);

        // Diving Suit Torso
        ctx.fillStyle = "#2b7a96";
        ctx.strokeStyle = "#55d6be";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-12, 14, 24, 23, 6);
        ctx.fill();
        ctx.stroke();

        // Brass Diving Helmet
        ctx.fillStyle = "#c99b4a";
        ctx.strokeStyle = "#ffe29a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 8, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing Visor
        ctx.fillStyle = "#3ef2ff";
        ctx.beginPath();
        ctx.arc(p.facing * 4, 8, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Soft visor headlight beam
        const beamGrad = ctx.createRadialGradient(p.facing * 8, 8, 2, p.facing * 48, 8, 54);
        beamGrad.addColorStop(0, "rgba(62, 242, 255, 0.25)");
        beamGrad.addColorStop(1, "rgba(62, 242, 255, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.arc(p.facing * 32, 8, 52, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Diegetic contextual interaction badge above player
        if (state.gameState === "playing") {
            let prompt = null;
            let color = "#55d6be";
            if (state.condensationProgress >= 100 && state.nearStation === "flask") {
                prompt = "[E] ISOLATE PURE ELIXIR";
                color = "#ffd166";
            } else if (state.nearStation === "valve") {
                prompt = "[E] VENT PRESSURE";
                color = "#5ef29e";
            } else if (state.nearStation === "node1" || state.nearStation === "node2") {
                prompt = state.condensationActive ? "[E] PRIME · [SPACE] PULSE" : "[SPACE] CONDENSE";
                color = "#3ef2ff";
            }

            if (prompt) {
                ctx.save();
                ctx.font = "800 11.5px 'Segoe UI', sans-serif";
                const tw = ctx.measureText(prompt).width + 16;
                const bx = Math.max(8, Math.min(W - tw - 8, cx - tw / 2));
                const by = Math.max(8, p.y - 30);
                ctx.fillStyle = "rgba(3, 18, 30, 0.9)";
                ctx.strokeStyle = color;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(bx, by, tw, 22, 6);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = color;
                ctx.textAlign = "center";
                ctx.fillText(prompt, bx + tw / 2, by + 15);
                ctx.restore();
            }
        }
    }

    function drawForegroundAndWarnings(now) {
        // Ambient bubbles
        for (const b of state.ambientBubbles) {
            ctx.fillStyle = `rgba(140, 242, 255, ${b.alpha})`;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Splash / Valve particles
        for (const pt of state.particles) {
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating Alerts
        for (const al of state.floatingAlerts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, al.life / al.maxLife);
            ctx.font = "800 14px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#02101a";
            ctx.fillText(al.text, al.x + 1, al.y + 1);
            ctx.fillStyle = al.color;
            ctx.fillText(al.text, al.x, al.y);
            ctx.restore();
        }

        // Screen-edge warning vignette for Overheating / Critical Pressure / Surge
        if (state.gameState === "playing" && (state.flaskOverheating || state.pressureCritical || state.surgeTelegraph > 0)) {
            const pulse = 0.22 + Math.abs(Math.sin(now * 6)) * 0.22;
            const edgeColor = (state.flaskTemperature >= 88 || state.pressureCritical)
                ? `rgba(255, 71, 87, ${pulse})`
                : `rgba(245, 185, 66, ${pulse})`;
            ctx.save();
            ctx.strokeStyle = edgeColor;
            ctx.lineWidth = 14;
            ctx.strokeRect(0, 0, W, H);
            ctx.restore();
        }

        // Level 1 Beginner On-Canvas Tip Strip
        if (state.currentLevel === 1 && state.gameState === "playing") {
            ctx.save();
            ctx.fillStyle = "rgba(4, 24, 40, 0.78)";
            ctx.strokeStyle = "rgba(85, 214, 190, 0.38)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(16, 14, 460, 32, 8);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#bdf4ea";
            ctx.font = "600 12px 'Segoe UI', sans-serif";
            const tip = state.condensationProgress >= 100
                ? "Final Step: Go to the Pure Elixir Flask (bottom-right) & press [E]!"
                : (!state.condensationActive
                    ? "Step 1: Press [SPACE] to send vapor through Node 1 -> Node 2!"
                    : "Step 2: Use [↑]/[↓] to keep Temp in green (38–66°C). Watch Flask Heat!");
            ctx.fillText(tip, 28, 34);
            ctx.restore();
        }
    }

    function renderScene(nowSec) {
        const cfg = LEVEL_CONFIG[state.currentLevel];

        ctx.save();
        if (state.screenShake > 0) {
            const sx = (Math.random() - 0.5) * state.screenShake;
            const sy = (Math.random() - 0.5) * state.screenShake;
            ctx.translate(sx, sy);
        }

        drawBackground(nowSec, cfg);
        drawUpdrafts(nowSec);
        drawPlatforms();
        drawAlembicMachinery(nowSec, cfg);
        drawHazards(nowSec);
        drawPlayer(nowSec);
        drawForegroundAndWarnings(nowSec);

        ctx.restore();
    }

    // =========================================================================
    // MAIN GAME LOOP (requestAnimationFrame)
    // =========================================================================

    let lastTime = 0;
    /**
     * Advance all active simulation subsystems by dt seconds.
     */
    function updateGame(dt) {
        if (state.gameState === "playing") {
            state.elapsedTime += dt;
            updatePlayer(dt);
            updateTemperature(dt);
            updatePressure(dt);
            updateCondensation(dt);
            updateHazards(dt);
            checkCollisions();
            updateVisualEffects(dt);
            updateHUD();
        } else {
            // Keep gentle ambient bubbles alive in menus/overlays
            updateVisualEffects(dt * 0.6);
        }
    }

    function gameLoop(timestamp) {
        if (!lastTime) lastTime = timestamp;
        const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
        lastTime = timestamp;

        updateGame(dt);
        renderScene(timestamp / 1000);
        requestAnimationFrame(gameLoop);
    }

    // =========================================================================
    // INPUT & UI EVENT LISTENERS
    // =========================================================================

    window.addEventListener("keydown", (e) => {
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
            e.preventDefault();
        }

        if (e.code === "Escape") {
            if (state.gameState === "playing" || state.gameState === "paused") {
                togglePause();
            }
            return;
        }

        if (e.code === "KeyR") {
            if (state.gameState !== "menu") {
                restartLevel();
            }
            return;
        }

        if (state.gameState !== "playing") return;

        switch (e.code) {
            case "ArrowLeft":
            case "KeyA":
                input.left = true;
                break;
            case "ArrowRight":
            case "KeyD":
                input.right = true;
                break;
            case "KeyW":
                if (!e.repeat) input.jumpQueued = true;
                break;
            case "ArrowUp":
                input.tempUp = true;
                if (!e.repeat) adjustTemperatureInstant(2);
                break;
            case "ArrowDown":
                input.tempDown = true;
                if (!e.repeat) adjustTemperatureInstant(-2);
                break;
            case "Space":
                if (!e.repeat) activateCondensation();
                break;
            case "KeyE":
                if (!e.repeat) interactWithAlembic();
                break;
        }
    });

    window.addEventListener("keyup", (e) => {
        switch (e.code) {
            case "ArrowLeft":
            case "KeyA":
                input.left = false;
                break;
            case "ArrowRight":
            case "KeyD":
                input.right = false;
                break;
            case "ArrowUp":
                input.tempUp = false;
                break;
            case "ArrowDown":
                input.tempDown = false;
                break;
        }
    });

    window.addEventListener("blur", clearInputs);

    // Direct canvas click interaction for mouse users
    canvas.addEventListener("click", (e) => {
        if (state.gameState !== "playing") return;
        const rect = canvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * W;
        const cy = ((e.clientY - rect.top) / rect.height) * H;

        // Clicking Node 1 or Node 2 activates condensation
        if (Math.hypot(cx - STATIONS.node1.x, cy - (STATIONS.node1.y - 40)) < 65 ||
            Math.hypot(cx - STATIONS.node2.x, cy - (STATIONS.node2.y - 40)) < 65) {
            activateCondensation();
            return;
        }
        // Clicking Ballast Valve or Elixir Flask triggers nearby interact if player is close
        if (Math.hypot(cx - STATIONS.valve.x, cy - (STATIONS.valve.y - 45)) < 65 ||
            Math.hypot(cx - STATIONS.flask.x, cy - (STATIONS.flask.y - 45)) < 65) {
            interactWithAlembic();
        }
    });

    // Helper for holdable mouse/touch buttons
    function bindHoldButton(btnId, onDown, onUp) {
        const el = document.getElementById(btnId);
        if (!el) return;
        const start = (ev) => {
            ev.preventDefault();
            el.classList.add("pressed");
            onDown();
        };
        const end = (ev) => {
            if (ev) ev.preventDefault();
            el.classList.remove("pressed");
            if (onUp) onUp();
        };
        el.addEventListener("pointerdown", start);
        el.addEventListener("pointerup", end);
        el.addEventListener("pointerleave", end);
        el.addEventListener("pointercancel", end);
    }

    bindHoldButton("ctrl-left", () => { input.left = true; }, () => { input.left = false; });
    bindHoldButton("ctrl-right", () => { input.right = true; }, () => { input.right = false; });
    bindHoldButton("ctrl-jump", () => { input.jumpQueued = true; });
    bindHoldButton("ctrl-temp-up", () => { input.tempUp = true; adjustTemperatureInstant(3); }, () => { input.tempUp = false; });
    bindHoldButton("ctrl-temp-down", () => { input.tempDown = true; adjustTemperatureInstant(-3); }, () => { input.tempDown = false; });
    bindHoldButton("ctrl-condense", () => { activateCondensation(); });
    bindHoldButton("ctrl-interact", () => { interactWithAlembic(); });

    // Menu & HUD Buttons (blur after click so Space never re-activates a button)
    function bindActionClick(id, fn) {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("click", () => {
            el.blur();
            fn();
        });
    }

    bindActionClick("btn-start-l1", () => loadLevel(1));
    bindActionClick("btn-start-l2", () => loadLevel(2));
    bindActionClick("btn-resume", togglePause);
    bindActionClick("btn-pause-restart", restartLevel);
    bindActionClick("btn-pause-menu", initGame);
    bindActionClick("btn-next-level", advanceLevel);
    bindActionClick("btn-l1-replay", () => loadLevel(1));
    bindActionClick("btn-play-again", () => loadLevel(1));
    bindActionClick("btn-victory-menu", initGame);
    bindActionClick("btn-retry-level", restartLevel);
    bindActionClick("btn-gameover-menu", initGame);

    btnPause.addEventListener("click", () => {
        btnPause.blur();
        if (state.gameState === "playing" || state.gameState === "paused") {
            togglePause();
        }
    });
    btnRestart.addEventListener("click", () => {
        btnRestart.blur();
        if (state.gameState !== "menu") {
            restartLevel();
        }
    });
    btnSound.addEventListener("click", () => {
        btnSound.blur();
        state.soundEnabled = !state.soundEnabled;
        btnSound.textContent = state.soundEnabled ? "🔊" : "🔇";
    });

    // Expose read-only debug/test hook for verification if needed
    window.__NAUTILUS_ALEMBIC__ = {
        getState: () => state,
        loadLevel,
        restartLevel,
        activateCondensation,
        interactWithAlembic
    };

    // Start Engine
    initGame();
    requestAnimationFrame(gameLoop);
})();
