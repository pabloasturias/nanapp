const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function loader(mocks = {}) {
    const cache = new Map();
    function load(relative) {
        const filename = path.resolve(__dirname, '..', relative);
        if (cache.has(filename)) return cache.get(filename).exports;
        const mod = new Module(filename, module);
        mod.filename = filename;
        mod.paths = Module._nodeModulePaths(path.dirname(filename));
        cache.set(filename, mod);
        const normalRequire = mod.require.bind(mod);
        mod.require = request => {
            if (Object.hasOwn(mocks, request)) return mocks[request];
            if (request.startsWith('.')) {
                const candidate = path.resolve(path.dirname(filename), request) + '.ts';
                if (fs.existsSync(candidate)) return load(path.relative(path.resolve(__dirname, '..'), candidate));
            }
            return normalRequire(request);
        };
        mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, filename);
        return mod.exports;
    }
    return load;
}
const { readFamily, removeProfile, persistFamily } = loader()('services/babyProfiles.ts');
const { parseLogs, selectLogs, hoursSinceLastWet } = loader()('services/toolLogs.ts');
const { parseBottleAmount, feedingToday, bottleHistory } = loader()('services/feedingSummary.ts');
const { readStatistics, addAudioSession } = loader()('services/audioStatistics.ts');
const baby = id => ({ id, name: id, birthDate: 0, gender: 'unknown' });

test('bottle entry accepts decimal amounts but rejects missing, zero and invalid amounts', () => {
    assert.equal(parseBottleAmount(' 60 '), 60);
    assert.equal(parseBottleAmount('2,5'), 2.5);
    assert.equal(parseBottleAmount('2.5'), 2.5);
    for (const value of ['', ' ', '0', '-1', 'NaN', 'Infinity', '1e3', '1,2,3', '120ml']) {
        assert.equal(parseBottleAmount(value), null);
    }
});

test('daily feeding totals isolate profiles, convert ounces and exclude water, yesterday and future', () => {
    const now = new Date(2026, 9, 11, 12).getTime();
    const logs = [
        { timestamp: now, babyId: 'a', amount: 60, unit: 'ml', type: 'formula' },
        { timestamp: now - 1000, babyId: 'a', amount: 2, unit: 'oz', type: 'mixed' },
        { timestamp: now, babyId: 'a', amount: 100, unit: 'ml', type: 'water' },
        { timestamp: now, babyId: 'b', amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now, amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now - 86400000, babyId: 'a', amount: 500, unit: 'ml', type: 'formula' },
        { timestamp: now + 1000, babyId: 'a', amount: 500, unit: 'ml', type: 'formula' },
    ];
    const bf = [{ timestamp: now }, { timestamp: now + 1 }, { timestamp: now - 86400000 }];
    assert.deepEqual(feedingToday(selectLogs(logs, 'a'), bf, now), { bfToday: 1, bottleToday: 119 });
    assert.equal(feedingToday(selectLogs(logs, 'b'), [], now).bottleToday, 500);
});

test('bottle history uses chronological local calendar days, preserves empty days and midnight boundaries', () => {
    const now = new Date(2026, 9, 26, 12).getTime(); // Includes Madrid daylight saving change.
    const today = new Date(2026, 9, 26).getTime();
    const yesterday = new Date(2026, 9, 25).getTime();
    const logs = [
        {timestamp: today, amount: 120, unit: 'ml', type: 'formula'},
        {timestamp: yesterday, amount: 60, unit: 'ml', type: 'formula'},
        {timestamp: today - 1, amount: 30, unit: 'ml', type: 'mixed'},
        {timestamp: now + 1, amount: 999, unit: 'ml', type: 'formula'},
    ];
    const history = bottleHistory(logs, 3, now);
    assert.deepEqual(history.map(day => day.totalMl), [0, 90, 120]);
    assert.deepEqual(history.map(day => day.count), [0, 2, 1]);
    assert.equal(history[2].timestamp, today);
    assert.equal(bottleHistory([], 14, now).length, 14);
    assert.equal(bottleHistory([], 14, now).every(day => day.totalMl === 0), true);
});

test('audio sessions do not mutate earlier snapshots or round every short session to a minute', () => {
    const previous = readStatistics(null);
    const next = addAudioSession(previous, 30, 'RAIN');
    const later = addAudioSession(next, 30, 'RAIN');
    assert.equal(later.totalPlayTimeMinutes, 1);
    assert.equal(later.totalSessions, 2);
    assert.deepEqual(previous.soundUsage, {});
    assert.equal(next.soundUsage.RAIN, 0.5);
    for (const seconds of [0, 9, -1, NaN, Infinity]) assert.equal(addAudioSession(later, seconds, 'RAIN'), later);
});

test('existing audio totals remain readable; malformed totals are preserved by rejecting writes', () => {
    const saved = { totalSessions: 4, totalPlayTimeMinutes: 15, mostUsedSound: 'RAIN', soundUsage: { RAIN: 15 } };
    assert.deepEqual(readStatistics(JSON.stringify(saved)), saved);
    for (const raw of ['{', '{}', 'null', JSON.stringify({ ...saved, totalPlayTimeMinutes: -1 })]) {
        assert.throws(() => readStatistics(raw));
    }
});

test('audio statistics consumers append to the latest shared totals', () => {
    const storage = mirror();
    global.window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
    const { useStatistics } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useStatistics.ts');
    const first = useStatistics();
    const second = useStatistics();
    first.logSession(60, 'RAIN');
    second.logSession(120, 'OCEAN');
    assert.equal(useStatistics().stats.totalSessions, 2);
    assert.equal(useStatistics().stats.totalPlayTimeMinutes, 3);
    assert.equal(useStatistics().stats.mostUsedSound, 'OCEAN');
    storage.setItem('nanapp_stats', '{broken');
    assert.equal(first.logSession(60, 'RAIN'), false);
    assert.equal(useStatistics().unavailable, true);
    assert.equal(storage.getItem('nanapp_stats'), '{broken');
    delete global.window;
});

function mirror(seed = {}) {
    const data = new Map(Object.entries(seed));
    return {
        get length() { return data.size; },
        key: index => [...data.keys()][index] ?? null,
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key),
    };
}
test('deleting the last profile remains deleted after reopening', () => {
    const storage = mirror();
    persistFamily(storage, { babies: [baby('a')], activeBabyId: 'a' });
    persistFamily(storage, removeProfile(readFamily(storage.getItem('nanapp_babies'), 'a'), 'a'));
    assert.deepEqual(readFamily(storage.getItem('nanapp_babies'), storage.getItem('nanapp_active_baby')),
        { babies: [], activeBabyId: null });
});
test('deleting selected profile selects another without deleting its records', () => {
    assert.deepEqual(removeProfile({ babies: [baby('a'), baby('b')], activeBabyId: 'a' }, 'a'),
        { babies: [baby('b')], activeBabyId: 'b' });
});
test('deleting an unselected profile preserves selection', () => {
    assert.equal(removeProfile({ babies: [baby('a'), baby('b')], activeBabyId: 'b' }, 'a').activeBabyId, 'b');
});
test('missing active selection recovers to an existing profile', () => {
    assert.equal(readFamily(JSON.stringify([baby('a')]), 'missing').activeBabyId, 'a');
});
test('corrupt or duplicate profiles are rejected instead of replaced with empty data', () => {
    for (const value of ['{', '{}', '[null]', JSON.stringify([baby('a'), baby('a')])]) {
        assert.throws(() => readFamily(value, null));
    }
});
test('each baby has its own records and unassigned history stays separate', () => {
    const logs = [{ timestamp: 1, babyId: 'a' }, { timestamp: 2, babyId: 'b' }, { timestamp: 3 }];
    assert.deepEqual(selectLogs(logs, 'a'), [logs[0]]);
    assert.deepEqual(selectLogs(logs, 'b'), [logs[1]]);
    assert.deepEqual(selectLogs(logs, null), [logs[2]]);
    assert.equal(selectLogs(logs, undefined).length, 3);
});
test('manual entries sort by actual date, not insertion order', () => {
    assert.deepEqual(parseLogs('[{"timestamp":5},{"timestamp":10},{"timestamp":0}]').map(l => l.timestamp), [10,5,0]);
});
test('invalid histories cannot silently turn into empty lists', () => {
    for (const value of ['{', '{}', '[{"timestamp":"yesterday"}]']) assert.throws(() => parseLogs(value));
});
test('missing wet records mean unknown, not 24 hours', () => {
    assert.equal(hoursSinceLastWet([]), null);
    assert.equal(hoursSinceLastWet([{ timestamp: 0, type: 'dirty' }]), null);
});
test('last wet record is calculated from the latest wet or mixed record', () => {
    assert.equal(hoursSinceLastWet([{timestamp: 0, type: 'wet'}, {timestamp: 3600000, type: 'mixed'}], 7200000), 1);
    assert.equal(hoursSinceLastWet([{timestamp: 8000000, type: 'wet'}], 7200000), 0);
});
test('native storage fallback retains the local mirror when the bridge fails', async () => {
    global.localStorage = mirror({ sample: 'kept' });
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: { keys: async () => { throw Error('offline'); } } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await storage.init();
    assert.equal(storage.getItem('sample'), 'kept');
});
test('native writes stay ordered and flush waits until remove is persisted', async () => {
    global.localStorage = mirror();
    const calls = [];
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: {
        keys: async () => ({ keys: [] }),
        set: async ({value}) => { await new Promise(resolve => setTimeout(resolve, value === 'first' ? 15 : 0)); calls.push(value); },
        remove: async () => { calls.push('removed'); },
    } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await storage.init();
    storage.setItem('k', 'first');
    storage.setItem('k', 'second');
    storage.removeItem('k');
    await storage.flush();
    assert.deepEqual(calls, ['first','second','removed']);
    assert.equal(storage.getItem('k'), null);
});
test('failed persistence is observable and a successful retry clears it', async () => {
    global.localStorage = mirror();
    let fail = true;
    const { SyncStorage } = loader({ '@capacitor/preferences': { Preferences: {
        keys: async () => ({ keys: [] }),
        set: async () => { if (fail) throw Error('disk full'); },
    } } })('services/StorageService.ts');
    const storage = new SyncStorage();
    await storage.init();
    storage.setItem('k', 'value');
    await assert.rejects(storage.flush());
    fail = false;
    storage.setItem('k', 'value');
    await storage.flush();
});
// Exercise the hook's mutation callbacks without a renderer. This verifies shared data behavior;
// component mounting, StrictMode and UI navigation still require the browser smoke test.
test('two hook consumers preserve concurrent additions and scoped mutations', () => {
    const storage = mirror();
    const events = [];
    global.window = { dispatchEvent: event => events.push(event.detail), addEventListener() {}, removeEventListener() {} };
    const { useToolData } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useToolData.ts');
    const a = useToolData('diapers', {babyId:'a'});
    const b = useToolData('diapers', {babyId:'b'});
    a.addLog({timestamp: 0, type:'wet'});
    b.addLog({timestamp: 1, type:'dirty'});
    assert.equal(JSON.parse(storage.getItem('dw_tool_data_diapers')).length, 2);
    a.updateLatestLog({type:'mixed'});
    assert.equal(useToolData('diapers', {babyId:'b'}).logs[0].type, 'dirty');
    a.removeLog(() => true);
    assert.deepEqual(useToolData('diapers', {babyId:'b'}).logs.map(l => l.timestamp), [1]);
    assert.equal(events.length, 4);
    delete global.window;
});
test('a stale callback cannot overwrite an unreadable stored history', () => {
    const storage = mirror();
    const { useToolData } = loader({
        '../StorageService': { NativeStorage: storage },
        react: { useCallback: fn => fn, useMemo: fn => fn(), useSyncExternalStore: (_subscribe, get) => get() },
    })('services/hooks/useToolData.ts');
    const hook = useToolData('diapers');
    storage.setItem('dw_tool_data_diapers', '{broken');
    assert.throws(() => hook.addLog({type:'wet'}));
    assert.equal(storage.getItem('dw_tool_data_diapers'), '{broken');
});
