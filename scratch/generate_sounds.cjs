const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION = 10; // seconds
const NUM_SAMPLES = SAMPLE_RATE * DURATION;

const SOUNDS_DIR = path.join(__dirname, '../public/sounds');
if (!fs.existsSync(SOUNDS_DIR)) {
    fs.mkdirSync(SOUNDS_DIR, { recursive: true });
}

function writeWav(filename, channelData) {
    const numChannels = 1;
    const byteRate = SAMPLE_RATE * numChannels * 2;
    const blockAlign = numChannels * 2;
    const buffer = Buffer.alloc(44 + channelData.length * 2);

    // RIFF chunk descriptor
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + channelData.length * 2, 4);
    buffer.write('WAVE', 8);

    // fmt sub-chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
    buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
    buffer.writeUInt16LE(numChannels, 22); // NumChannels
    buffer.writeUInt32LE(SAMPLE_RATE, 24); // SampleRate
    buffer.writeUInt32LE(byteRate, 28); // ByteRate
    buffer.writeUInt16LE(blockAlign, 32); // BlockAlign
    buffer.writeUInt16LE(16, 34); // BitsPerSample

    // data sub-chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(channelData.length * 2, 40);

    // Write PCM data
    let offset = 44;
    for (let i = 0; i < channelData.length; i++) {
        let val = channelData[i];
        if (val > 1) val = 1;
        if (val < -1) val = -1;
        buffer.writeInt16LE(val * 0x7FFF, offset);
        offset += 2;
    }

    fs.writeFileSync(path.join(SOUNDS_DIR, filename), buffer);
    console.log(`Generated ${filename}`);
}

// 1. White Noise
const white = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) white[i] = Math.random() * 2 - 1;
writeWav('white_noise.wav', white);

// 2. Pink Noise (approx)
const pink = new Float32Array(NUM_SAMPLES);
let b0=0, b1=0, b2=0, b3=0, b4=0, b5=0, b6=0;
for (let i = 0; i < NUM_SAMPLES; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168981;
    let out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
    out *= 0.11;
    b6 = w * 0.115926;
    pink[i] = out;
}
writeWav('pink_noise.wav', pink);
writeWav('waves.wav', pink); // Use pink for waves for now

// 3. Brown Noise
const brown = new Float32Array(NUM_SAMPLES);
let lastOut = 0;
for (let i = 0; i < NUM_SAMPLES; i++) {
    const w = Math.random() * 2 - 1;
    let out = (lastOut + (0.02 * w)) / 1.02;
    lastOut = out;
    brown[i] = out * 3.5;
}
writeWav('brown_noise.wav', brown);
writeWav('train.wav', brown); // Use brown for train for now

// 4. Rain (Filtered pink with some spikes)
const rain = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    let out = pink[i] * 0.8;
    if (Math.random() > 0.999) out += (Math.random() * 2 - 1) * 0.5; // drops
    rain[i] = out;
}
writeWav('rain.wav', rain);
writeWav('ocean.wav', rain);
writeWav('stream.wav', rain);

// 5. Fireplace (Brown noise with crackles)
const fireplace = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    let out = brown[i] * 0.5;
    if (Math.random() > 0.9995) out += (Math.random() * 2 - 1) * 0.8; // crackle
    fireplace[i] = out;
}
writeWav('fireplace.wav', fireplace);

// 6. Hair Dryer / Fan (Filtered brown)
writeWav('hair_dryer.wav', brown);
writeWav('fan.wav', brown);

// 7. Shush (Pink noise with envelope)
const shush = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    const envelope = (Math.sin(t * Math.PI * 2 / 2.5) + 1) * 0.5; // 2.5s cycle
    shush[i] = pink[i] * envelope;
}
writeWav('shush.wav', shush);

// 8. Cat Purr (Amplitude modulated brown)
const purr = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    const envelope = (Math.sin(t * Math.PI * 2 * 25) + 1) * 0.5; // 25Hz rumble
    purr[i] = brown[i] * envelope * 0.8;
}
writeWav('cat_purr.wav', purr);

// 9. Lullaby (Simple sine melody)
const lullaby = new Float32Array(NUM_SAMPLES);
const notes = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    const noteIdx = Math.floor(t / 2) % notes.length;
    const freq = notes[noteIdx];
    // envelope
    const localT = t % 2;
    const envelope = Math.max(0, 1 - localT / 1.8);
    lullaby[i] = Math.sin(t * Math.PI * 2 * freq) * envelope * 0.2;
}
writeWav('lullaby.wav', lullaby);

// 10. Heartbeat
const heartbeat = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    const localT = t % 1.2;
    let envelope = 0;
    if (localT < 0.1) envelope = Math.max(0, 1 - localT / 0.1);
    else if (localT > 0.3 && localT < 0.45) envelope = Math.max(0, 1 - (localT - 0.3) / 0.15) * 0.5;
    
    // Low frequency sine burst
    heartbeat[i] = Math.sin(localT * Math.PI * 2 * 60) * envelope;
}
writeWav('heartbeat.wav', heartbeat);

// 11. Forest / Crickets (Pink noise + high freq sine chirps)
const forest = new Float32Array(NUM_SAMPLES);
for (let i = 0; i < NUM_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    let out = pink[i] * 0.3; // wind
    // crickets
    if (t % 1.5 < 0.1) {
        out += Math.sin(t * Math.PI * 2 * 4500) * 0.1;
    }
    // birds
    if (t % 2.0 < 0.15 && Math.sin(t) > 0) {
        out += Math.sin(t * Math.PI * 2 * 2500) * 0.1;
    }
    forest[i] = out;
}
writeWav('forest.wav', forest);
writeWav('night_crickets.wav', forest);

console.log('All files generated successfully.');
