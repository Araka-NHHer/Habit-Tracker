/**
 * ============================================================================
 *  focus_audio.js — Mô-đun Âm Thanh Thích Ứng & Sóng Endel WebGL cho Focus Flow
 *  Đặt cùng thư mục với focus.html trên GitHub.
 *  focus.html sẽ tự động phát hiện window.FocusAudio và kích hoạt toàn bộ tính năng.
 * ============================================================================
 */
(function () {
    'use strict';

    const PREFS_KEY = 'habitflow_focus_audio_v1';

    // 1. CẤU HÌNH 4 KHÔNG GIAN ÂM THANH & BẢNG MÀU SÓNG
    const MODES = {
        focus: {
            label: '⚡ Focus',
            title: 'Focus Flow',
            freqLabel: 'Sóng Beta 14Hz • Tập trung cao độ',
            binauralBase: 196,
            binauralBeat: 14,
            droneFreqs: [130.81, 196.00, 261.63, 311.13],
            scale: [261.63, 311.13, 349.23, 392.00, 466.16, 523.25, 622.25],
            bpm: 112,
            noiseCutoff: 440,
            colors: {
                primary:   [34, 211, 238],
                secondary: [99, 102, 241],
                accent:    [52, 211, 153],
                bgA:       [8, 22, 42],
                bgB:       [4, 7, 16]
            }
        },
        deep: {
            label: '🧠 Deep',
            title: 'Deep Work',
            freqLabel: 'Sóng Gamma 40Hz • Tư duy sâu',
            binauralBase: 174,
            binauralBeat: 40,
            droneFreqs: [110.00, 164.81, 220.00, 261.63],
            scale: [220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25],
            bpm: 96,
            noiseCutoff: 300,
            colors: {
                primary:   [167, 139, 250],
                secondary: [236, 72, 153],
                accent:    [56, 189, 248],
                bgA:       [24, 12, 46],
                bgB:       [6, 5, 16]
            }
        },
        relax: {
            label: '🌿 Relax',
            title: 'Serene Relax',
            freqLabel: 'Sóng Alpha 10Hz • Thư giãn nhẹ nhàng',
            binauralBase: 164,
            binauralBeat: 10,
            droneFreqs: [116.54, 174.61, 220.00, 261.63],
            scale: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33],
            bpm: 74,
            noiseCutoff: 520,
            colors: {
                primary:   [52, 211, 153],
                secondary: [20, 184, 166],
                accent:    [251, 191, 36],
                bgA:       [8, 32, 28],
                bgB:       [4, 11, 11]
            }
        },
        sleep: {
            label: '🌙 Sleep',
            title: 'Lunar Sleep',
            freqLabel: 'Sóng Delta 2.5Hz • Êm ái tĩnh lặng',
            binauralBase: 136.1,
            binauralBeat: 2.5,
            droneFreqs: [87.31, 130.81, 174.61, 196.00],
            scale: [174.61, 196.00, 220.00, 261.63, 293.66, 349.23],
            bpm: 48,
            noiseCutoff: 210,
            colors: {
                primary:   [251, 191, 36],
                secondary: [244, 114, 182],
                accent:    [129, 140, 248],
                bgA:       [28, 16, 26],
                bgB:       [6, 5, 11]
            }
        }
    };

    const DEFAULT_PREFS = {
        mode: 'focus',
        viz: 'orbital',
        autoWithTimer: false,
        levels: { master: 0.76, pulse: 0.75, drone: 0.70, binaural: 0.45, noise: 0.55 }
    };

    function loadPrefs() {
        try {
            const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
            if (!raw || typeof raw !== 'object') return JSON.parse(JSON.stringify(DEFAULT_PREFS));
            return {
                mode: MODES[raw.mode] ? raw.mode : 'focus',
                viz: ['orbital', 'ribbon', 'matrix'].includes(raw.viz) ? raw.viz : 'orbital',
                autoWithTimer: Boolean(raw.autoWithTimer),
                levels: { ...DEFAULT_PREFS.levels, ...(raw.levels || {}) }
            };
        } catch {
            return JSON.parse(JSON.stringify(DEFAULT_PREFS));
        }
    }

    function savePrefs(p) {
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch {}
    }

    // 2. ĐỘNG CƠ ÂM THANH 4 LỚP THỜI GIAN THỰC (WEB AUDIO API)
    class EndelAudioEngine {
        constructor(prefs) {
            this.ctx = null;
            this.isPlaying = false;
            this.modeKey = prefs.mode;
            this.levels = { ...prefs.levels };

            this.masterGain = null;
            this.pulseGain = null;
            this.droneGain = null;
            this.binauralGain = null;
            this.noiseGain = null;
            this.reverbNode = null;
            this.noiseFilter = null;
            this.droneOscs = [];
            this.binauralOscL = null;
            this.binauralOscR = null;

            this.analyser = null;
            this.freqData = null;
            this.smoothSpec = new Float32Array(64);
            this.pulseTimer = null;
            this.stepIndex = 0;
            this.lastPulseFlash = 0;
            this.pulseRipples = [];
        }

        createReverbImpulse(ctx, seconds = 3.0, decay = 2.3) {
            const rate = ctx.sampleRate;
            const length = Math.floor(rate * seconds);
            const impulse = ctx.createBuffer(2, length, rate);
            for (let ch = 0; ch < 2; ch++) {
                const data = impulse.getChannelData(ch);
                for (let i = 0; i < length; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
                }
            }
            return impulse;
        }

        createBrownNoiseBuffer(ctx) {
            const length = ctx.sampleRate * 4;
            const buf = ctx.createBuffer(2, length, ctx.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const out = buf.getChannelData(ch);
                let last = 0;
                for (let i = 0; i < length; i++) {
                    const w = Math.random() * 2 - 1;
                    last = (last + 0.022 * w) / 1.022;
                    out[i] = Math.max(-1, Math.min(1, last * 3.1));
                }
            }
            return buf;
        }

        initContext() {
            if (this.ctx) return;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) throw new Error('Trình duyệt không hỗ trợ Web Audio API.');

            const ctx = new AudioCtx();
            this.ctx = ctx;

            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -16;
            comp.ratio.value = 3.5;

            this.masterGain = ctx.createGain();
            this.masterGain.gain.value = 0.0001;

            this.analyser = ctx.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.smoothingTimeConstant = 0.85;
            this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

            this.masterGain.connect(comp);
            comp.connect(this.analyser);
            this.analyser.connect(ctx.destination);

            // Reverb không gian
            this.reverbNode = ctx.createConvolver();
            this.reverbNode.buffer = this.createReverbImpulse(ctx, 2.8, 2.3);
            const reverbWet = ctx.createGain();
            reverbWet.gain.value = 0.50;
            this.reverbNode.connect(reverbWet);
            reverbWet.connect(this.masterGain);

            // Lớp 1: Nhịp xung ngũ cung (Pulse)
            this.pulseGain = ctx.createGain();
            this.pulseGain.gain.value = this.levels.pulse * 0.42;
            this.pulseGain.connect(this.masterGain);
            this.pulseGain.connect(this.reverbNode);

            // Lớp 2: Tầng nền ấm thở theo LFO (Drone)
            this.droneGain = ctx.createGain();
            this.droneGain.gain.value = this.levels.drone * 0.24;
            const droneFilter = ctx.createBiquadFilter();
            droneFilter.type = 'lowpass';
            droneFilter.frequency.value = 430;
            droneFilter.Q.value = 0.7;

            const lfo = ctx.createOscillator();
            const lfoAmp = ctx.createGain();
            lfo.frequency.value = 0.11;
            lfoAmp.gain.value = 170;
            lfo.connect(lfoAmp);
            lfoAmp.connect(droneFilter.frequency);
            lfo.start();

            droneFilter.connect(this.droneGain);
            this.droneGain.connect(this.masterGain);
            this.droneGain.connect(this.reverbNode);

            const m = MODES[this.modeKey];
            this.droneOscs = m.droneFreqs.map((freq, idx) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.value = freq;
                osc.detune.value = (idx - 1.5) * 4.5;
                g.gain.value = idx === 0 ? 0.34 : 0.16;
                osc.connect(g);
                g.connect(droneFilter);
                osc.start();
                return osc;
            });

            // Lớp 3: Sóng não hai tai (Stereo Binaural Beats)
            this.binauralGain = ctx.createGain();
            this.binauralGain.gain.value = this.levels.binaural * 0.14;
            this.binauralGain.connect(this.masterGain);

            this.binauralOscL = ctx.createOscillator();
            this.binauralOscR = ctx.createOscillator();
            this.binauralOscL.type = 'sine';
            this.binauralOscR.type = 'sine';
            this.binauralOscL.frequency.value = m.binauralBase;
            this.binauralOscR.frequency.value = m.binauralBase + m.binauralBeat;

            if (typeof ctx.createStereoPanner === 'function') {
                const panL = ctx.createStereoPanner(); panL.pan.value = -0.9;
                const panR = ctx.createStereoPanner(); panR.pan.value = 0.9;
                this.binauralOscL.connect(panL); panL.connect(this.binauralGain);
                this.binauralOscR.connect(panR); panR.connect(this.binauralGain);
            } else {
                this.binauralOscL.connect(this.binauralGain);
                this.binauralOscR.connect(this.binauralGain);
            }
            this.binauralOscL.start();
            this.binauralOscR.start();

            // Lớp 4: Tạp âm nâu ấm lọc mượt (Texture)
            this.noiseGain = ctx.createGain();
            this.noiseGain.gain.value = this.levels.noise * 0.28;
            this.noiseFilter = ctx.createBiquadFilter();
            this.noiseFilter.type = 'lowpass';
            this.noiseFilter.frequency.value = m.noiseCutoff;

            const noiseSrc = ctx.createBufferSource();
            noiseSrc.buffer = this.createBrownNoiseBuffer(ctx);
            noiseSrc.loop = true;
            noiseSrc.connect(this.noiseFilter);
            this.noiseFilter.connect(this.noiseGain);
            this.noiseGain.connect(this.masterGain);
            noiseSrc.start();
        }

        triggerGenerativeNote() {
            if (!this.isPlaying || !this.ctx) return;
            const m = MODES[this.modeKey];
            const now = this.ctx.currentTime;

            const restProb = this.modeKey === 'sleep' ? 0.45 : this.modeKey === 'relax' ? 0.32 : 0.20;
            if (Math.random() < restProb) return;

            const pattern = [0, 2, 4, 2, 3, 5, 4, 1, 6, 4, 2, 0];
            const baseIdx = pattern[this.stepIndex % pattern.length];
            const jitter = Math.random() < 0.3 ? (Math.random() < 0.5 ? 1 : -1) : 0;
            const idx = Math.max(0, Math.min(m.scale.length - 1, baseIdx + jitter));
            const freq = m.scale[idx];
            this.stepIndex++;

            const osc = this.ctx.createOscillator();
            const sub = this.ctx.createOscillator();
            const env = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = this.modeKey === 'deep' ? 'sine' : 'triangle';
            sub.type = 'sine';
            osc.frequency.value = freq;
            sub.frequency.value = freq * 0.5;

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1400, now);
            filter.frequency.exponentialRampToValueAtTime(340, now + 2.1);

            const peak = this.modeKey === 'sleep' ? 0.14 : 0.23;
            env.gain.setValueAtTime(0.0001, now);
            env.gain.linearRampToValueAtTime(peak, now + 0.045);
            env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

            osc.connect(filter);
            sub.connect(filter);
            filter.connect(env);

            if (typeof this.ctx.createStereoPanner === 'function') {
                const pan = this.ctx.createStereoPanner();
                pan.pan.value = (Math.random() - 0.5) * 0.7;
                env.connect(pan);
                pan.connect(this.pulseGain);
            } else {
                env.connect(this.pulseGain);
            }

            osc.start(now); sub.start(now);
            osc.stop(now + 2.5); sub.stop(now + 2.5);

            this.lastPulseFlash = 1.0;
            this.pulseRipples.push({ age: 0, strength: this.modeKey === 'sleep' ? 0.45 : 0.90 });
            if (this.pulseRipples.length > 6) this.pulseRipples.shift();
        }

        startPulseLoop() {
            clearInterval(this.pulseTimer);
            const stepMs = Math.round((60 / MODES[this.modeKey].bpm) * 1000);
            this.pulseTimer = setInterval(() => this.triggerGenerativeNote(), stepMs);
        }

        async start() {
            this.initContext();
            if (this.ctx.state === 'suspended') await this.ctx.resume();
            this.isPlaying = true;
            const now = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(now);
            this.masterGain.gain.setTargetAtTime(Math.max(0.001, this.levels.master), now, 0.5);
            this.startPulseLoop();
            setTimeout(() => this.triggerGenerativeNote(), 200);
        }

        pause() {
            this.isPlaying = false;
            clearInterval(this.pulseTimer);
            this.pulseTimer = null;
            if (this.ctx && this.masterGain) {
                const now = this.ctx.currentTime;
                this.masterGain.gain.cancelScheduledValues(now);
                this.masterGain.gain.setTargetAtTime(0.0001, now, 0.26);
            }
        }

        setMode(modeKey) {
            if (!MODES[modeKey]) return;
            this.modeKey = modeKey;
            const m = MODES[modeKey];
            if (this.ctx) {
                const now = this.ctx.currentTime;
                this.droneOscs.forEach((osc, idx) => {
                    osc.frequency.setTargetAtTime(m.droneFreqs[idx] || m.droneFreqs[0], now, 0.7);
                });
                this.binauralOscL.frequency.setTargetAtTime(m.binauralBase, now, 0.7);
                this.binauralOscR.frequency.setTargetAtTime(m.binauralBase + m.binauralBeat, now, 0.7);
                this.noiseFilter.frequency.setTargetAtTime(m.noiseCutoff, now, 0.7);
                if (this.isPlaying) this.startPulseLoop();
            }
        }

        setLevel(key, val01) {
            this.levels[key] = Math.max(0, Math.min(1, val01));
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            if (key === 'master' && this.isPlaying) this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.levels.master), now, 0.08);
            if (key === 'pulse') this.pulseGain.gain.setTargetAtTime(this.levels.pulse * 0.42, now, 0.08);
            if (key === 'drone') this.droneGain.gain.setTargetAtTime(this.levels.drone * 0.24, now, 0.08);
            if (key === 'binaural') this.binauralGain.gain.setTargetAtTime(this.levels.binaural * 0.14, now, 0.08);
            if (key === 'noise') this.noiseGain.gain.setTargetAtTime(this.levels.noise * 0.28, now, 0.08);
        }

        getMetrics() {
            this.lastPulseFlash *= 0.945;
            for (let i = this.pulseRipples.length - 1; i >= 0; i--) {
                this.pulseRipples[i].age += 0.013;
                if (this.pulseRipples[i].age >= 1.25) this.pulseRipples.splice(i, 1);
            }

            if (!this.analyser || !this.isPlaying) {
                for (let i = 0; i < this.smoothSpec.length; i++) this.smoothSpec[i] *= 0.92;
                return { bass: 0, mid: 0, high: 0, energy: 0, pulse: this.lastPulseFlash, spectrum: this.smoothSpec, ripples: this.pulseRipples };
            }

            this.analyser.getByteFrequencyData(this.freqData);
            for (let i = 0; i < 64; i++) {
                const target = (this.freqData[i] || 0) / 255;
                const k = target > this.smoothSpec[i] ? 0.28 : 0.08;
                this.smoothSpec[i] += (target - this.smoothSpec[i]) * k;
            }
            const avg = (a, b) => {
                let s = 0;
                for (let i = a; i < b; i++) s += this.smoothSpec[i];
                return s / Math.max(1, b - a);
            };
            const bass = avg(0, 8), mid = avg(8, 28), high = avg(28, 60);
            return { bass, mid, high, energy: bass * 0.52 + mid * 0.33 + high * 0.15, pulse: this.lastPulseFlash, spectrum: this.smoothSpec, ripples: this.pulseRipples };
        }
    }

    // 3. ĐỘNG CƠ ĐỒ HỌA SÓNG ENDEL (WEBGL SHADER + 2D CYMATIC / CỰC QUANG / TINH CẦU 3D)
    class EndelVisualizer {
        constructor(glCanvas, waveCanvas, engine, initViz) {
            this.glCanvas = glCanvas;
            this.canvas = waveCanvas;
            this.ctx = waveCanvas.getContext('2d');
            this.engine = engine;
            this.vizStyle = initViz || 'orbital';
            this.active = false;
            this.raf = null;
            this.t = 0;
            this.w = 0;
            this.h = 0;
            this.mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

            this.curColors = JSON.parse(JSON.stringify(MODES[engine.modeKey].colors));
            this.smoothEnergy = 0;
            this.smoothBass = 0;
            this.smoothMid = 0;
            this.smoothPulse = 0;

            this.motes = Array.from({ length: 60 }, () => ({
                x: Math.random(), y: Math.random(),
                vx: (Math.random() - 0.5) * 0.00024,
                vy: -0.0001 - Math.random() * 0.00028,
                r: 0.7 + Math.random() * 1.6,
                phase: Math.random() * Math.PI * 2
            }));

            // 880 điểm cầu Fibonacci cho chế độ Tinh Cầu 3D
            this.spherePts = [];
            const N = 880, golden = Math.PI * (3 - Math.sqrt(5));
            for (let i = 0; i < N; i++) {
                const y = 1 - (i / (N - 1)) * 2;
                const radius = Math.sqrt(Math.max(0, 1 - y * y));
                const theta = golden * i;
                this.spherePts.push({ x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius, band: i % 48 });
            }

            this.gl = null;
            this.u = {};
            this.initWebGL();

            window.addEventListener('resize', () => { if (this.active) this.resize(); });
            window.addEventListener('mousemove', (e) => {
                if (!this.active) return;
                this.mouse.tx = e.clientX / Math.max(1, this.w);
                this.mouse.ty = e.clientY / Math.max(1, this.h);
            });
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
                } else if (this.active && !this.raf) {
                    this.raf = requestAnimationFrame(() => this.renderFrame());
                }
            });
        }

        initWebGL() {
            try {
                const gl = this.glCanvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
                if (!gl) return;

                const vsSrc = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;
                const fsSrc = `
                    precision mediump float;
                    uniform vec2 u_res;
                    uniform float u_time;
                    uniform float u_energy;
                    uniform float u_bass;
                    uniform float u_pulse;
                    uniform vec2 u_mouse;
                    uniform vec3 u_col1;
                    uniform vec3 u_col2;
                    uniform vec3 u_col3;
                    uniform vec3 u_bgA;
                    uniform vec3 u_bgB;
                    uniform float u_mode;

                    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                    float noise(vec2 p) {
                        vec2 i = floor(p), f = fract(p);
                        vec2 u = f * f * (3.0 - 2.0 * f);
                        return mix(
                            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                            u.y
                        );
                    }
                    float fbm(vec2 p) {
                        float v = 0.0, a = 0.5;
                        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
                        for (int i = 0; i < 4; i++) {
                            v += a * noise(p);
                            p = rot * p * 2.02;
                            a *= 0.5;
                        }
                        return v;
                    }

                    void main() {
                        vec2 frag = gl_FragCoord.xy;
                        vec2 uv = (frag - 0.5 * u_res) / max(min(u_res.x, u_res.y), 1.0);
                        vec2 mShift = (u_mouse - 0.5) * 0.14;
                        vec2 p = uv - mShift;
                        float t = u_time * 0.42;
                        float rDist = length(p);
                        vec3 col = mix(u_bgA, u_bgB, smoothstep(0.0, 1.08, rDist));

                        if (u_mode < 0.5) {
                            float ang = atan(p.y, p.x);
                            vec2 warp = vec2(fbm(p * 2.1 + vec2(t * 0.48, -t * 0.34)), fbm(p * 2.1 + vec2(-t * 0.38, t * 0.42) + 4.2));
                            float nVal = fbm(p * 2.4 + warp * 1.45 - t * 0.25);
                            float ringR = 0.34 + 0.036 * sin(t * 1.35) + u_bass * 0.09 + (nVal - 0.5) * (0.15 + u_energy * 0.12);
                            float dRing = abs(rDist - ringR);
                            float glowCore = exp(-dRing * (11.0 - u_energy * 3.0));
                            float softHalo = exp(-dRing * 3.6) * 0.55;
                            float irid = 0.5 + 0.5 * sin(ang * 2.0 + t * 0.85 + nVal * 4.4);
                            vec3 ringCol = mix(mix(u_col1, u_col2, irid), u_col3, smoothstep(0.55, 0.95, nVal) * 0.55);
                            col += ringCol * (glowCore * (0.62 + u_pulse * 0.36) + softHalo * (0.42 + u_energy * 0.34));
                            col += mix(u_col2, u_col1, 0.5) * exp(-rDist * rDist * 8.5) * (0.28 + u_pulse * 0.22);
                        } else if (u_mode < 1.5) {
                            vec2 q = vec2(uv.x * 1.15, uv.y * 1.45) - mShift * 0.8;
                            float w1 = fbm(vec2(q.x * 1.55 + t * 0.52, q.y * 1.75 - t * 0.22));
                            float w2 = fbm(vec2(q.x * 2.35 - t * 0.36 + w1 * 1.55, q.y * 2.05 + t * 0.26));
                            float band1 = sin(q.x * 2.5 + t * 0.9 + w1 * 2.8) * (0.14 + u_energy * 0.16);
                            float band2 = cos(q.x * 1.85 - t * 0.7 + w2 * 3.0) * (0.16 + u_bass * 0.18);
                            col += u_col1 * exp(-abs(q.y - band1) * (6.0 - u_energy * 1.5)) * (0.58 + u_energy * 0.34);
                            col += u_col2 * exp(-abs(q.y - band2 + 0.06) * (4.6 - u_bass * 1.1)) * (0.52 + u_bass * 0.34);
                            col += mix(u_col1, u_col3, w2) * smoothstep(0.35, 0.88, w2) * 0.18;
                        } else {
                            float n1 = fbm(p * 2.1 + vec2(t * 0.22, -t * 0.18));
                            float n2 = fbm(p * 3.6 - vec2(t * 0.15, t * 0.24) + n1 * 1.35);
                            col += mix(u_col2, u_col1, n1) * exp(-rDist * 2.0) * (0.38 + n2 * 0.44 + u_energy * 0.26) * 0.65;
                            col += u_col3 * exp(-rDist * 4.0) * (0.22 + u_pulse * 0.24);
                        }

                        col = col / (1.0 + col * 0.52);
                        gl_FragColor = vec4(col, 1.0);
                    }
                `;

                const compile = (type, src) => {
                    const sh = gl.createShader(type);
                    gl.shaderSource(sh, src);
                    gl.compileShader(sh);
                    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
                };
                const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
                if (!vs || !fs) return;

                const prog = gl.createProgram();
                gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
                if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

                gl.useProgram(prog);
                const buf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buf);
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
                const loc = gl.getAttribLocation(prog, 'a_pos');
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

                this.gl = gl;
                ['u_res', 'u_time', 'u_energy', 'u_bass', 'u_pulse', 'u_mouse', 'u_col1', 'u_col2', 'u_col3', 'u_bgA', 'u_bgB', 'u_mode']
                    .forEach(name => { this.u[name] = gl.getUniformLocation(prog, name); });
            } catch {
                this.gl = null;
            }
        }

        resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
            this.w = window.innerWidth;
            this.h = window.innerHeight;
            this.canvas.width = Math.floor(this.w * dpr);
            this.canvas.height = Math.floor(this.h * dpr);
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const glScale = Math.min(window.devicePixelRatio || 1, 1.15);
            this.glCanvas.width = Math.floor(this.w * glScale);
            this.glCanvas.height = Math.floor(this.h * glScale);
            if (this.gl) this.gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
        }

        setVisible(on) {
            this.active = Boolean(on);
            this.glCanvas.style.opacity = this.active ? '1' : '0';
            this.canvas.style.opacity = this.active ? '1' : '0';
            if (this.active) {
                this.resize();
                if (!this.raf) this.raf = requestAnimationFrame(() => this.renderFrame());
            } else if (this.raf) {
                cancelAnimationFrame(this.raf);
                this.raf = null;
                this.ctx.clearRect(0, 0, this.w, this.h);
            }
        }

        rgb(arr, a = 1) {
            return `rgba(${Math.round(arr[0])},${Math.round(arr[1])},${Math.round(arr[2])},${a})`;
        }

        lerpColors(target) {
            Object.keys(target).forEach(k => {
                for (let i = 0; i < 3; i++) this.curColors[k][i] += (target[k][i] - this.curColors[k][i]) * 0.04;
            });
        }

        drawBackdrop() {
            if (this.gl) {
                const gl = this.gl, c = this.curColors;
                const modeNum = this.vizStyle === 'orbital' ? 0.0 : this.vizStyle === 'ribbon' ? 1.0 : 2.0;
                gl.uniform2f(this.u.u_res, this.glCanvas.width, this.glCanvas.height);
                gl.uniform1f(this.u.u_time, this.t);
                gl.uniform1f(this.u.u_energy, this.smoothEnergy);
                gl.uniform1f(this.u.u_bass, this.smoothBass);
                gl.uniform1f(this.u.u_pulse, this.smoothPulse);
                gl.uniform2f(this.u.u_mouse, this.mouse.x, 1.0 - this.mouse.y);
                gl.uniform3f(this.u.u_col1, c.primary[0] / 255, c.primary[1] / 255, c.primary[2] / 255);
                gl.uniform3f(this.u.u_col2, c.secondary[0] / 255, c.secondary[1] / 255, c.secondary[2] / 255);
                gl.uniform3f(this.u.u_col3, c.accent[0] / 255, c.accent[1] / 255, c.accent[2] / 255);
                gl.uniform3f(this.u.u_bgA, c.bgA[0] / 255, c.bgA[1] / 255, c.bgA[2] / 255);
                gl.uniform3f(this.u.u_bgB, c.bgB[0] / 255, c.bgB[1] / 255, c.bgB[2] / 255);
                gl.uniform1f(this.u.u_mode, modeNum);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                this.ctx.clearRect(0, 0, this.w, this.h);
            } else {
                const grad = this.ctx.createRadialGradient(this.w / 2, this.h / 2, 10, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.78);
                grad.addColorStop(0, this.rgb(this.curColors.bgA, 1));
                grad.addColorStop(1, this.rgb(this.curColors.bgB, 1));
                this.ctx.fillStyle = grad;
                this.ctx.fillRect(0, 0, this.w, this.h);
            }
        }

        drawMotes() {
            const ctx = this.ctx;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const mt of this.motes) {
                mt.x = (mt.x + mt.vx + 1) % 1;
                mt.y = (mt.y + mt.vy * (1 + this.smoothEnergy * 2) + 1) % 1;
                const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.t * 1.8 + mt.phase));
                ctx.beginPath();
                ctx.arc(mt.x * this.w, mt.y * this.h, mt.r, 0, Math.PI * 2);
                ctx.fillStyle = this.rgb(this.curColors.primary, tw * 0.32);
                ctx.fill();
            }
            ctx.restore();
        }

        drawCymatic(m) {
            const ctx = this.ctx;
            const cx = this.w * 0.5 + (this.mouse.x - 0.5) * 24;
            const cy = this.h * 0.46 + (this.mouse.y - 0.5) * 24;
            const baseR = Math.min(this.w, this.h) * 0.25;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            for (const rp of m.ripples) {
                const r = baseR * (0.65 + rp.age * 1.55);
                const alpha = Math.max(0, 1 - rp.age / 1.25) * 0.30 * rp.strength;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.strokeStyle = this.rgb(this.curColors.accent, alpha);
                ctx.lineWidth = 1.5 * (1 - rp.age * 0.5);
                ctx.stroke();
            }

            const strands = 22, steps = 96;
            for (let s = 0; s < strands; s++) {
                const u = s / (strands - 1), spread = (u - 0.5) * 2;
                const ringR = baseR * (0.86 + spread * 0.36) + this.smoothBass * 26;
                const col = u < 0.45 ? this.curColors.primary : u < 0.8 ? this.curColors.secondary : this.curColors.accent;
                const phase = s * 0.22;

                ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const a = (i / steps) * Math.PI * 2;
                    const sp = m.spectrum[Math.floor((i % (steps / 2)) / (steps / 2) * 32)] || 0;
                    const r = ringR
                        + Math.sin(a * 3 + this.t * 0.72 + phase) * (9 + this.smoothEnergy * 24 + sp * 16)
                        + Math.cos(a * 5 - this.t * 0.54 + phase * 1.3) * (4.5 + this.smoothMid * 15 + this.smoothPulse * 9);
                    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.closePath();
                const cw = 1 - Math.abs(spread);
                ctx.strokeStyle = this.rgb(col, 0.05 + cw * 0.16 + this.smoothPulse * 0.04);
                ctx.lineWidth = cw > 0.85 ? 1.4 : 0.85;
                ctx.stroke();
            }
            ctx.restore();
        }

        drawAurora(m) {
            const ctx = this.ctx;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const strands = 18, cy = this.h * 0.5, stepX = Math.max(10, Math.floor(this.w / 96));

            for (let s = 0; s < strands; s++) {
                const u = s / (strands - 1), spread = (u - 0.5) * 2;
                const col = u < 0.4 ? this.curColors.primary : u < 0.78 ? this.curColors.secondary : this.curColors.accent;
                const amp = (26 + (1 - Math.abs(spread)) * 52) * (0.72 + this.smoothEnergy * 1.4 + this.smoothPulse * 0.3);
                ctx.beginPath();
                for (let x = 0; x <= this.w + stepX; x += stepX) {
                    const nx = x / Math.max(1, this.w);
                    const env = Math.pow(Math.sin(nx * Math.PI), 1.35);
                    const sp = m.spectrum[Math.floor(Math.abs(nx - 0.5) * 2 * 40)] || 0;
                    const y = cy + spread * 44
                        + Math.sin(nx * 5.2 + this.t * 0.85 + s * 0.16) * amp * env
                        + Math.cos(nx * 9.0 - this.t * 0.62 + s * 0.24) * (amp * 0.34 + sp * 34) * env;
                    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                const cf = 1 - Math.abs(spread);
                ctx.strokeStyle = this.rgb(col, 0.06 + cf * 0.24);
                ctx.lineWidth = cf > 0.88 ? 1.7 : 0.85;
                ctx.stroke();
            }
            ctx.restore();
        }

        drawSphere3D(m) {
            const ctx = this.ctx;
            const cx = this.w * 0.5, cy = this.h * 0.48, radius = Math.min(this.w, this.h) * 0.30;
            const rotY = this.t * 0.26 + (this.mouse.x - 0.5) * 1.2;
            const rotX = 0.30 + Math.sin(this.t * 0.18) * 0.22 + (this.mouse.y - 0.5) * 0.9;
            const cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);
            const fov = 3.1, projected = [];

            for (let i = 0; i < this.spherePts.length; i++) {
                const pt = this.spherePts[i], sp = m.spectrum[pt.band] || 0;
                const rScale = 1 + Math.sin(pt.y * 5.5 - this.t * 2 + pt.x * 3) * (0.07 + this.smoothEnergy * 0.17) + sp * 0.22;
                const x = pt.x * rScale, y = pt.y * rScale, z = pt.z * rScale;
                const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;
                const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
                const persp = fov / (fov + z2 + 1.1);
                projected.push({ sx: cx + x1 * radius * persp, sy: cy + y2 * radius * persp, z: z2, persp, sp });
            }
            projected.sort((a, b) => b.z - a.z);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < projected.length; i++) {
                const p = projected[i];
                const da = Math.max(0.06, Math.min(1, (1.15 - p.z) * 0.5));
                const sz = Math.max(0.8, (1.1 + p.sp * 3.2 + this.smoothPulse * 0.8) * p.persp);
                const col = p.sp > 0.35 ? this.curColors.accent : p.z < 0 ? this.curColors.primary : this.curColors.secondary;
                ctx.beginPath();
                ctx.arc(p.sx, p.sy, sz, 0, Math.PI * 2);
                ctx.fillStyle = this.rgb(col, da * (0.42 + p.sp * 0.52));
                ctx.fill();
            }
            ctx.restore();
        }

        renderFrame() {
            if (!this.active || document.hidden) { this.raf = null; return; }
            this.lerpColors(MODES[this.engine.modeKey].colors);
            this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.06;
            this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.06;

            const m = this.engine.getMetrics();
            this.smoothEnergy += (m.energy - this.smoothEnergy) * 0.09;
            this.smoothBass += (m.bass - this.smoothBass) * 0.11;
            this.smoothMid += (m.mid - this.smoothMid) * 0.09;
            this.smoothPulse += (m.pulse - this.smoothPulse) * 0.16;
            this.t += this.engine.isPlaying ? (0.015 + this.smoothEnergy * 0.015) : 0.008;

            this.drawBackdrop();
            this.drawMotes();
            if (this.vizStyle === 'orbital') this.drawCymatic(m);
            else if (this.vizStyle === 'ribbon') this.drawAurora(m);
            else this.drawSphere3D(m);

            this.raf = requestAnimationFrame(() => this.renderFrame());
        }
    }

    // 4. KHỞI TẠO & CẦU NỐI GẮN VÀO focus.html (window.FocusAudio)
    let prefs = loadPrefs();
    let engine = null;
    let visualizer = null;
    let onPlayChangeCb = null;
    let hostEl = null;

    function syncUI() {
        if (!hostEl || !engine) return;
        const playBtn = hostEl.querySelector('#fa-play-btn');
        const freqLbl = hostEl.querySelector('#fa-freq-lbl');
        if (playBtn) {
            playBtn.textContent = engine.isPlaying ? '⏸ Tạm dừng Endel' : '▶ Phát Endel Flow';
            playBtn.className = engine.isPlaying
                ? 'px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black transition-all active:scale-95'
                : 'px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black transition-all active:scale-95';
        }
        if (freqLbl) freqLbl.textContent = MODES[engine.modeKey].freqLabel;

        hostEl.querySelectorAll('.fa-mode-btn').forEach(b => {
            const on = b.dataset.mode === engine.modeKey;
            b.className = `fa-mode-btn px-3 py-1.5 rounded-xl text-xs transition-all ${on ? 'bg-white text-slate-950 font-extrabold shadow' : 'bg-white/10 text-white/75 hover:bg-white/15 font-bold'}`;
        });
        hostEl.querySelectorAll('.fa-viz-btn').forEach(b => {
            const on = visualizer && b.dataset.viz === visualizer.vizStyle;
            b.className = `fa-viz-btn px-2.5 py-1 rounded-lg text-[11px] transition-all ${on ? 'bg-cyan-400 text-slate-950 font-extrabold' : 'bg-white/10 text-white/75 hover:bg-white/15 font-bold'}`;
        });
        if (typeof onPlayChangeCb === 'function') onPlayChangeCb(engine.isPlaying);
    }

    function renderAudioUI(container) {
        container.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <div class="flex items-center gap-3">
                    <button id="fa-play-btn" type="button" class="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black transition-all active:scale-95">
                        ▶ Phát Endel Flow
                    </button>
                    <div class="text-xs">
                        <div class="font-extrabold text-white">Endel Flow Thích Ứng</div>
                        <div id="fa-freq-lbl" class="text-[11px] text-cyan-200/80">${MODES[prefs.mode].freqLabel}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-xs">🔊</span>
                    <input id="fa-sl-master" type="range" min="0" max="100" value="${Math.round(prefs.levels.master * 100)}" class="focus-slider w-24">
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2.5">
                <div class="flex flex-wrap items-center gap-1.5">
                    ${Object.entries(MODES).map(([k, m]) => `<button type="button" data-mode="${k}" class="fa-mode-btn px-3 py-1.5 rounded-xl text-xs font-bold">${m.label}</button>`).join('')}
                </div>
                <div class="flex flex-wrap items-center gap-1">
                    <span class="text-[11px] text-white/50 mr-1">Kiểu sóng:</span>
                    <button type="button" data-viz="orbital" class="fa-viz-btn px-2.5 py-1 rounded-lg text-[11px]">◎ Cymatic</button>
                    <button type="button" data-viz="ribbon" class="fa-viz-btn px-2.5 py-1 rounded-lg text-[11px]">〰️ Cực Quang</button>
                    <button type="button" data-viz="matrix" class="fa-viz-btn px-2.5 py-1 rounded-lg text-[11px]">✦ Tinh Cầu 3D</button>
                </div>
            </div>

            <div class="p-3.5 rounded-2xl bg-black/25 border border-white/10 space-y-3">
                <div class="flex items-center justify-between text-xs">
                    <span class="font-extrabold text-white/90">🎛️ Bộ trộn 4 lớp âm thanh</span>
                    <button id="fa-reset-mixer" type="button" class="text-[11px] font-bold text-cyan-300 hover:underline">Đặt lại mặc định</button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
                    <label class="space-y-1">
                        <div class="flex justify-between text-white/75"><span>✨ Nhịp xung</span><span id="fa-v-pulse" class="font-bold tabular-nums">${Math.round(prefs.levels.pulse * 100)}%</span></div>
                        <input id="fa-sl-pulse" type="range" min="0" max="100" value="${Math.round(prefs.levels.pulse * 100)}" class="focus-slider w-full">
                    </label>
                    <label class="space-y-1">
                        <div class="flex justify-between text-white/75"><span>🌊 Tầng nền ấm</span><span id="fa-v-drone" class="font-bold tabular-nums">${Math.round(prefs.levels.drone * 100)}%</span></div>
                        <input id="fa-sl-drone" type="range" min="0" max="100" value="${Math.round(prefs.levels.drone * 100)}" class="focus-slider w-full">
                    </label>
                    <label class="space-y-1">
                        <div class="flex justify-between text-white/75"><span>🧠 Sóng não</span><span id="fa-v-binaural" class="font-bold tabular-nums">${Math.round(prefs.levels.binaural * 100)}%</span></div>
                        <input id="fa-sl-binaural" type="range" min="0" max="100" value="${Math.round(prefs.levels.binaural * 100)}" class="focus-slider w-full">
                    </label>
                    <label class="space-y-1">
                        <div class="flex justify-between text-white/75"><span>🌧️ Không gian</span><span id="fa-v-noise" class="font-bold tabular-nums">${Math.round(prefs.levels.noise * 100)}%</span></div>
                        <input id="fa-sl-noise" type="range" min="0" max="100" value="${Math.round(prefs.levels.noise * 100)}" class="focus-slider w-full">
                    </label>
                </div>
            </div>

            <label class="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer select-none">
                <input id="fa-auto-timer" type="checkbox" ${prefs.autoWithTimer ? 'checked' : ''} class="w-4 h-4 accent-cyan-400">
                <span>⏱️ Tự động phát / tạm dừng nhạc theo nút Bắt đầu đồng hồ Pomodoro</span>
            </label>
        `;

        container.querySelector('#fa-play-btn').addEventListener('click', async () => {
            try {
                if (engine.isPlaying) engine.pause();
                else await engine.start();
                syncUI();
            } catch {}
        });

        container.querySelectorAll('.fa-mode-btn').forEach(b => b.addEventListener('click', () => {
            prefs.mode = b.dataset.mode;
            engine.setMode(prefs.mode);
            savePrefs(prefs);
            syncUI();
        }));

        container.querySelectorAll('.fa-viz-btn').forEach(b => b.addEventListener('click', () => {
            prefs.viz = b.dataset.viz;
            if (visualizer) visualizer.vizStyle = prefs.viz;
            savePrefs(prefs);
            syncUI();
        }));

        const bindSl = (id, key, valId) => {
            container.querySelector(id).addEventListener('input', (e) => {
                const v = Number(e.target.value);
                if (valId) container.querySelector(valId).textContent = `${v}%`;
                prefs.levels[key] = v / 100;
                engine.setLevel(key, prefs.levels[key]);
                savePrefs(prefs);
            });
        };
        bindSl('#fa-sl-master', 'master', null);
        bindSl('#fa-sl-pulse', 'pulse', '#fa-v-pulse');
        bindSl('#fa-sl-drone', 'drone', '#fa-v-drone');
        bindSl('#fa-sl-binaural', 'binaural', '#fa-v-binaural');
        bindSl('#fa-sl-noise', 'noise', '#fa-v-noise');

        container.querySelector('#fa-reset-mixer').addEventListener('click', () => {
            prefs.levels = { ...DEFAULT_PREFS.levels };
            ['master', 'pulse', 'drone', 'binaural', 'noise'].forEach(k => {
                const v = Math.round(prefs.levels[k] * 100);
                const sl = container.querySelector(`#fa-sl-${k}`);
                const vl = container.querySelector(`#fa-v-${k}`);
                if (sl) sl.value = v;
                if (vl) vl.textContent = `${v}%`;
                engine.setLevel(k, prefs.levels[k]);
            });
            savePrefs(prefs);
        });

        container.querySelector('#fa-auto-timer').addEventListener('change', (e) => {
            prefs.autoWithTimer = e.target.checked;
            savePrefs(prefs);
        });

        syncUI();
    }

    // Xuất API chuẩn ra window.FocusAudio để focus.html gọi
    window.FocusAudio = {
        mount({ container, glCanvas, waveCanvas, onPlayChange }) {
            hostEl = container;
            onPlayChangeCb = onPlayChange;
            engine = new EndelAudioEngine(prefs);
            if (glCanvas && waveCanvas) {
                visualizer = new EndelVisualizer(glCanvas, waveCanvas, engine, prefs.viz);
            }
            if (container) renderAudioUI(container);
        },
        setWaveVisible(enabled) {
            if (visualizer) visualizer.setVisible(enabled);
        },
        async onTimerState(running) {
            if (!prefs.autoWithTimer || !engine) return;
            try {
                if (running && !engine.isPlaying) await engine.start();
                else if (!running && engine.isPlaying) engine.pause();
                syncUI();
            } catch {}
        }
    };
})();
