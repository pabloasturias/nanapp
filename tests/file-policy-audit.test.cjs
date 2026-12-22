const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const installedJdk = [process.env.JAVA_HOME, 'C:/Program Files/Android/Android Studio/jbr']
    .find(value => value && fs.existsSync(path.join(value, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac')));
const javac = installedJdk ? path.join(installedJdk, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac') : 'javac';
const java = installedJdk ? path.join(installedJdk, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';

test('document exports reject private-provider aliases and non-document URIs without blocking external providers', t => {
    if (spawnSync(javac, ['-version'], { encoding: 'utf8', timeout: 15000 }).status !== 0) {
        t.skip('A JDK is needed for the isolated Java policy test. No Android build is run.');
        return;
    }
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nanapp-export-policy-'));
    try {
        const harness = path.join(directory, 'FileExportPolicyHarness.java');
        fs.writeFileSync(harness, `package com.pabloasturias.nanapp;
public class FileExportPolicyHarness {
    public static void main(String[] args) {
        String app="com.pabloasturias.nanapp";
        if (!FileExportPolicy.acceptsDestination("content", "com.android.providers.downloads.documents", app)) throw new AssertionError("Downloads rejected");
        if (!FileExportPolicy.acceptsDestination("content", "com.google.android.apps.docs.storage", app)) throw new AssertionError("External documents rejected");
        if (!FileExportPolicy.acceptsDestination("content", "10@com.android.providers.downloads.documents", app)) throw new AssertionError("Work profile documents rejected");
        for (String authority:new String[]{null,"",app+".fileprovider","0@"+app+".fileprovider","10@COM.PABLOASTURIAS.NANAPP.fileprovider","0@"}) {
            if (FileExportPolicy.acceptsDestination("content", authority, app)) throw new AssertionError("Private/invalid authority accepted: "+authority);
        }
        for (String scheme:new String[]{null,"file","http","https",""}) {
            if (FileExportPolicy.acceptsDestination(scheme,"com.android.providers.downloads.documents",app)) throw new AssertionError("Non-document scheme accepted: "+scheme);
        }
    }
}`);
        const compiled = spawnSync(javac, ['-encoding', 'UTF-8', '-d', directory,
            path.join(root, 'android/app/src/main/java/com/pabloasturias/nanapp/FileExportPolicy.java'), harness],
            { encoding: 'utf8', timeout: 55000 });
        assert.equal(compiled.status, 0, compiled.stderr || compiled.error?.message);
        const result = spawnSync(java, ['-cp', directory, 'com.pabloasturias.nanapp.FileExportPolicyHarness'],
            { encoding: 'utf8', timeout: 15000 });
        assert.equal(result.status, 0, result.stderr || result.error?.message);
    } finally {
        // Only remove the fresh directory that this test created inside the OS temp directory.
        const resolved = path.resolve(directory), allowed = path.resolve(os.tmpdir()) + path.sep;
        assert.ok(resolved.startsWith(allowed) && path.basename(resolved).startsWith('nanapp-export-policy-'));
        fs.rmSync(resolved, { recursive: true, force: true });
    }
});

test('only prepared exports and Capacitor camera pictures can receive FileProvider grants', () => {
    const configuration = fs.readFileSync(path.join(root, 'android/app/src/main/res/xml/file_paths.xml'), 'utf8');
    const entries = [...configuration.matchAll(/<(cache-path|files-path|external-files-path|external-path|root-path)\b[^>]*path="([^"]*)"/g)]
        .map(match => ({ type: match[1], path: match[2] }));
    assert.deepEqual(entries, [
        { type: 'cache-path', path: 'keepsakes/' },
        { type: 'external-files-path', path: 'Pictures/' },
    ]);
});
