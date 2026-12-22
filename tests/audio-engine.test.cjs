const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const { EventEmitter } = require('node:events');
const ts = require('typescript');

function setup() {
    const sounds = [], timers = new Map(); let clock = 0, nextTimer = 1;
    class FakeHowl extends EventEmitter {
        constructor(options) { super(); this.options = options; this.level = options.volume; this.running = false; this.fades = []; this.playRequests = 0; this.unloaded = false; sounds.push(this); }
        play() { this.playRequests++; return 1; }
        start() { this.running = true; this.emit('play'); }
        playing() { return this.running; }
        pause() { this.running = false; return this; }
        volume(value) { if (value === undefined) return this.level; this.level = value; return this; }
        fade(from, to, duration) { this.fades.push({ from, to, duration }); this.level = to; return this; }
        off() { this.removeAllListeners(); return this; }
        stop() { this.running = false; return this; }
        unload() { this.unloaded = true; return this; }
    }
    const filename = path.resolve(__dirname, '../services/audioEngine.ts');
    const mod = new Module(filename, module);
    mod.require = request => request === 'howler' ? { Howl: FakeHowl } : { SoundType: { HEARTBEAT: 'HEARTBEAT' } };
    mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, filename);
    const originalSet = global.setTimeout, originalClear = global.clearTimeout, originalNow = Date.now;
    global.setTimeout = (callback, delay) => { const id = nextTimer++; timers.set(id, { callback, at: clock + delay }); return id; };
    global.clearTimeout = id => timers.delete(id); Date.now = () => clock;
    return {
        AudioEngine: mod.exports.AudioEngine, sounds, timers,
        advance(milliseconds) { clock += milliseconds; for (const [id, timer] of [...timers]) if (timer.at <= clock) { timers.delete(id); timer.callback(); } },
        cleanup() { global.setTimeout = originalSet; global.clearTimeout = originalClear; Date.now = originalNow; },
    };
}

test('a changing preview keeps the old nana until the replacement actually starts', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); const rain = env.sounds[0]; rain.start();
        assert.equal(rain.options.html5, false); assert.equal(rain.options.loop, true);
        engine.play('OCEAN'); const ocean = env.sounds[1];
        assert.equal(rain.playing(), true); assert.equal(rain.unloaded, false); assert.equal(env.timers.size, 0);
        ocean.start(); assert.equal(rain.fades.at(-1).to, 0); assert.equal(ocean.fades.at(-1).to, .5);
        env.advance(1500); assert.equal(rain.unloaded, true); assert.equal(ocean.playing(), true);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('rapid selections release pending tracks and only the last selection can take over', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); env.sounds[0].start();
        engine.play('OCEAN'); engine.play('FAN');
        assert.equal(env.sounds[1].unloaded, true); assert.equal(env.sounds[0].playing(), true);
        env.sounds[1].emit('play'); assert.equal(env.timers.size, 0);
        env.sounds[2].start(); env.advance(1600);
        assert.equal(env.sounds[0].unloaded, true); assert.equal(env.sounds[2].playing(), true);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('a failed incoming track preserves the playing nana and reports the real fallback', () => {
    const env = setup(), errors = [];
    try {
        const engine = new env.AudioEngine((...error) => errors.push(error));
        engine.play('RAIN'); env.sounds[0].start(); engine.play('OCEAN'); env.sounds[1].emit('loaderror');
        assert.deepEqual(errors, [['OCEAN', 'RAIN']]); assert.equal(env.sounds[0].playing(), true); assert.equal(env.sounds[1].unloaded, true);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('pause and continue reuse the same decoded track instead of restarting a new file', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('LULLABY'); const music = env.sounds[0]; music.start();
        engine.pause(); assert.equal(music.playing(), false); assert.equal(music.unloaded, false);
        engine.play('LULLABY'); music.start();
        assert.equal(env.sounds.length, 1); assert.equal(music.playRequests, 2);
        engine.play('LULLABY'); assert.equal(music.playRequests, 2);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('stopping immediately also kills earlier fade tails and all pending unload timers', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); env.sounds[0].start();
        engine.play('FAN'); env.sounds[1].start(); engine.play('OCEAN');
        engine.stopAll(false); env.advance(5000);
        assert.ok(env.sounds.every(sound => sound.unloaded && !sound.playing())); assert.equal(env.timers.size, 0);
    } finally { env.cleanup(); }
});

test('mute silences fade tails as well as the active track', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); const rain = env.sounds[0]; rain.start();
        engine.play('OCEAN'); env.sounds[1].start();
        // Model the intermediate level of a real in-progress fade.
        rain.level = .25;
        engine.toggleMute(true);
        assert.equal(rain.fades.at(-1).from, 0); assert.equal(env.sounds[1].fades.at(-1).to, 0);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('toggling the heartbeat off and on cannot unload the new layer from an old timeout', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); env.sounds[0].start();
        engine.toggleHeartbeatLayer(true); const first = env.sounds[1]; first.start();
        engine.toggleHeartbeatLayer(false); engine.toggleHeartbeatLayer(true); const second = env.sounds[2]; second.start();
        env.advance(1600); assert.equal(first.unloaded, true); assert.equal(second.playing(), true);
        assert.equal(second.fades.at(-1).to, .11); engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('a failed resume is reported instead of leaving the interface claiming playback', () => {
    const env = setup(), errors = [];
    try {
        const engine = new env.AudioEngine((...error) => errors.push(error));
        engine.play('RAIN'); env.sounds[0].start(); engine.pause();
        engine.play('RAIN'); env.sounds[0].emit('playerror');
        assert.deepEqual(errors, [['RAIN', null]]); engine.stopAll(false);
    } finally { env.cleanup(); }
});

test('starting a new nana shortens an old timer-finish tail rather than mixing for ten seconds', () => {
    const env = setup();
    try {
        const engine = new env.AudioEngine(); engine.play('RAIN'); const rain = env.sounds[0]; rain.start();
        engine.stopAll(true, true); assert.equal(rain.fades.at(-1).duration, 10000);
        engine.play('FAN'); env.sounds[1].start();
        env.advance(1500); assert.equal(rain.unloaded, true); assert.equal(env.sounds[1].playing(), true);
        engine.stopAll(false);
    } finally { env.cleanup(); }
});


test('saved voices use their own source and changing voice never resumes the previous recording',()=>{
 const env=setup();try{const engine=new env.AudioEngine();engine.play('PARENT_VOICE','data:audio/mp4;base64,AAAA');const first=env.sounds[0];first.start();assert.equal(first.options.src[0],'data:audio/mp4;base64,AAAA');engine.pause();engine.play('PARENT_VOICE','data:audio/mp4;base64,AAAA');assert.equal(env.sounds.length,1);first.start();engine.play('PARENT_VOICE','data:audio/mp4;base64,BBBB');assert.equal(env.sounds.length,2);env.sounds[1].start();assert.equal(first.fades.at(-1).to,0);engine.stopAll(false);}finally{env.cleanup();}
});


test('voice identity changes only after the replacement actually starts',()=>{
 const env=setup(),started=[];try{const engine=new env.AudioEngine(undefined,(sound,source)=>started.push({sound,source}));engine.play('PARENT_VOICE','data:audio/mp4;base64,AAAA');assert.equal(started.length,0);env.sounds[0].start();assert.equal(started[0].source,'data:audio/mp4;base64,AAAA');engine.play('PARENT_VOICE','data:audio/mp4;base64,BBBB');env.sounds[1].emit('loaderror');assert.equal(started.length,1);assert.equal(env.sounds[0].playing(),true);engine.stopAll(false);}finally{env.cleanup();}
});
