const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

test('the bounded native export accommodates the encrypted envelope of a validated 20 MB backup',()=>{
    const {MAX_EXPORT_BYTES}=loadExport('android',{})('services/preparedFile.ts');
    assert.ok(MAX_EXPORT_BYTES>=Math.ceil(20_000_000*4/3)+1024);
    const native=fs.readFileSync(path.resolve(__dirname,'../android/app/src/main/java/com/pabloasturias/nanapp/NanappFilesPlugin.java'),'utf8');
    assert.match(native,/MAX_FILE_BYTES = 32 \* 1024 \* 1024/);
});

function loadExport(platform, bridge) {
    const cache = new Map();
    function load(file) {
        const filename = path.resolve(__dirname, '..', file);
        if (cache.has(filename)) return cache.get(filename).exports;
        const mod = new Module(filename, module);
        cache.set(filename, mod);
        mod.require = request => request === '@capacitor/core'
            ? { Capacitor: { getPlatform: () => platform }, registerPlugin: () => bridge }
            : load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(filename), request + '.ts')));
        mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, filename);
        return mod.exports;
    }
    return load;
}

function fakeBridge({ failChunk = false, cancelled = false } = {}) {
    const calls = [], chunks = [];
    return {
        calls, chunks,
        async beginFile(options) { calls.push(['begin', options]); return { token: 'temporary-token' }; },
        async appendFile(options) {
            calls.push(['append', options]);
            if (failChunk) throw new Error('Storage full');
            assert.equal(options.offset, chunks.reduce((sum, value) => sum + value.length, 0));
            chunks.push(Buffer.from(options.base64, 'base64'));
        },
        async discardFile(options) { calls.push(['discard', options]); },
        async saveFile(options) { calls.push(['save', options]); return { cancelled }; },
        async shareFile(options) { calls.push(['share', options]); },
    };
}

test('Android save transfers exact bytes in bounded chunks and opens picker with only small metadata', async () => {
    const bridge = fakeBridge();
    const data = Uint8Array.from({ length: 350_003 }, (_, index) => index % 256);
    const { saveFile } = loadExport('android', bridge)('services/fileExport.ts');
    assert.deepEqual(await saveFile('recuerdo.png', 'image/png', data), { cancelled: false });
    assert.deepEqual(Buffer.concat(bridge.chunks), Buffer.from(data));
    assert.ok(bridge.chunks.every(chunk => chunk.length <= 96 * 1024));
    const options = bridge.calls.find(([method]) => method === 'save')[1];
    assert.deepEqual(options, { name: 'recuerdo.png', mime: 'image/png', token: 'temporary-token', size: data.length });
    assert.ok(JSON.stringify(options).length < 256);
    assert.equal(bridge.calls.at(-1)[0], 'discard');
});

test('cancelled document picker is reported as cancelled and temporary bytes are discarded', async () => {
    const bridge = fakeBridge({ cancelled: true });
    const { saveFile } = loadExport('android', bridge)('services/fileExport.ts');
    assert.deepEqual(await saveFile('recuerdo.pdf', 'application/pdf', new Uint8Array([1, 2])), { cancelled: true });
    assert.equal(bridge.calls.at(-1)[0], 'discard');
});

test('failed chunk never opens a picker, cleans up and preserves the original error', async () => {
    const bridge = fakeBridge({ failChunk: true });
    const { saveFile } = loadExport('android', bridge)('services/fileExport.ts');
    await assert.rejects(saveFile('recuerdo.png', 'image/png', new Uint8Array([1])), /Storage full/);
    assert.equal(bridge.calls.some(([method]) => method === 'save'), false);
    assert.equal(bridge.calls.at(-1)[0], 'discard');
});

test('native sharing also uses prepared files and no image payload in the chooser call', async () => {
    const bridge = fakeBridge();
    const { shareFile } = loadExport('android', bridge)('services/fileExport.ts');
    assert.deepEqual(await shareFile('recuerdo.png', 'image/png', new Uint8Array([2, 4, 8])), { shared: true, cancelled: false });
    assert.equal(Object.hasOwn(bridge.calls.find(([method]) => method === 'share')[1], 'base64'), false);
    assert.equal(bridge.calls.at(-1)[0], 'discard');
});

test('a document provider failure is not reported as saved and still cleans the staged file', async () => {
    const bridge = fakeBridge();
    bridge.saveFile = async () => { throw new Error('Document provider failed'); };
    const { saveFile } = loadExport('android', bridge)('services/fileExport.ts');
    await assert.rejects(saveFile('recuerdo.png', 'image/png', new Uint8Array([1, 2])), /Document provider failed/);
    assert.equal(bridge.calls.at(-1)[0], 'discard');
});

test('a cleanup failure does not turn a successfully saved document into a failed export', async () => {
    const bridge = fakeBridge();
    bridge.discardFile = async () => { throw new Error('Cleanup failed'); };
    const { saveFile } = loadExport('android', bridge)('services/fileExport.ts');
    assert.deepEqual(await saveFile('recuerdo.png', 'image/png', new Uint8Array([1])), { cancelled: false });
});

test('empty and oversized exports are rejected before creating native temporary files', async () => {
    const bridge = fakeBridge();
    const { withPreparedFile, MAX_EXPORT_BYTES } = loadExport('android', bridge)('services/preparedFile.ts');
    for (const data of [new Uint8Array(), new Uint8Array(MAX_EXPORT_BYTES + 1)]) {
        await assert.rejects(withPreparedFile(bridge, data, async () => {}));
    }
    assert.equal(bridge.calls.length, 0);
});

test('PNG rendering directly uses social dimensions without a second large canvas', async () => {
    const previousDocument = global.document, previousImage = global.Image;
    const canvases = [];
    global.document = { fonts: { ready: Promise.resolve() }, createElement(tag) {
        assert.equal(tag, 'canvas');
        const canvas = { width: 0, height: 0, getContext: () => ({ drawImage() {} }) };
        canvases.push(canvas); return canvas;
    } };
    global.Image = class {
        naturalWidth = 1080; naturalHeight = 1920;
        set src(value) { if (value) queueMicrotask(() => this.onload()); }
    };
    try {
        const { svgToCanvas } = loadExport('web', {})('services/keepsakeExport.ts');
        const canvas = await svgToCanvas('<svg/>', 1080);
        assert.equal(canvas.width, 1080); assert.equal(canvas.height, 1920);
        assert.equal(canvases.length, 1);
    } finally { global.document = previousDocument; global.Image = previousImage; }
});
