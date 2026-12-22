const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const jdk = process.env.JAVA_HOME || 'C:/Program Files/Android/Android Studio/jbr';
const java = path.join(jdk, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
const javac = path.join(jdk, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac');
const root = path.resolve(__dirname, '..');
let directory;
const cases = ['volume', 'timer', 'sound', 'missing', 'replacement', 'invalid', 'interruption', 'clear'];

test.before(() => {
    assert.ok(fs.existsSync(javac), 'A local JDK is required for the native contract regression tests.');
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nanapp-android-audit-'));
    const source = path.join(directory, 'NativePlaybackPolicyAudit.java');
    fs.writeFileSync(source, `package com.pabloasturias.nanapp;
import java.io.*;
import java.nio.file.*;
import java.util.*;
public final class NativePlaybackPolicyAudit {
    interface Throwing { void run() throws Exception; }
    static void check(boolean value) { if (!value) throw new AssertionError(); }
    static void rejects(Throwing action) throws Exception { boolean rejected=false; try { action.run(); } catch (IllegalArgumentException | IOException expected) { rejected=true; } check(rejected); }
    public static void main(String[] args) throws Exception {
        File audio = new File(args[1], "parent_voice.wav");
        byte[] first = new byte[]{1,2,3}, second = new byte[]{4,5,6};
        switch (args[0]) {
            case "volume":
                for (float value : new float[]{0f,.2f,1f}) NativePlaybackPolicy.requireVolume(value);
                for (float value : new float[]{-.01f,1.01f,Float.NaN,Float.NEGATIVE_INFINITY,Float.POSITIVE_INFINITY}) rejects(() -> NativePlaybackPolicy.requireVolume(value));
                break;
            case "timer":
                for (Double value : new Double[]{null,0d,.1d,900d,43200d}) NativePlaybackPolicy.requireTimer(value);
                for (double value : new double[]{-1d,-.1d,43201d,Double.NaN,Double.NEGATIVE_INFINITY,Double.POSITIVE_INFINITY}) rejects(() -> NativePlaybackPolicy.requireTimer(value));
                break;
            case "sound":
                for (String id : new String[]{"WHITE_NOISE","WAVES","BROWN_NOISE","HEARTBEAT","SHUSH","RAIN","OCEAN","HAIR_DRYER","FOREST","FAN","TRAIN","CAT_PURR","STREAM","LULLABY","FIREPLACE","NIGHT_CRICKETS","PARENT_VOICE"}) NativePlaybackPolicy.requireSound(SoundCatalog.file(id));
                for (String file : new String[]{null,"",".wav","../white_noise.wav","WHITE_NOISE.wav","https://example.com/audio.wav","other.wav"}) rejects(() -> NativePlaybackPolicy.requireSound(file));
                break;
            case "missing":
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                Files.write(audio.toPath(),first);
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,null));
                break;
            case "replacement":
                NativePlaybackPolicy.prepareVoice(audio,"voice-one",first);
                check(NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-two"));
                NativePlaybackPolicy.prepareVoice(audio,"voice-two",second);
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-two"));
                check(Arrays.equals(Files.readAllBytes(audio.toPath()),second));
                break;
            case "invalid":
                NativePlaybackPolicy.prepareVoice(audio,"voice-one",first);
                rejects(() -> NativePlaybackPolicy.prepareVoice(audio,"../invalid",second));
                rejects(() -> NativePlaybackPolicy.prepareVoice(audio,null,second));
                rejects(() -> NativePlaybackPolicy.prepareVoice(audio,"voice-two",new byte[0]));
                rejects(() -> NativePlaybackPolicy.prepareVoice(audio,"voice-two",new byte[500001]));
                check(NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(Arrays.equals(Files.readAllBytes(audio.toPath()),first));
                break;
            case "interruption":
                NativePlaybackPolicy.prepareVoice(audio,"voice-one",first);
                NativePlaybackPolicy.clearVoiceIdentity(audio);
                Files.write(audio.toPath(),second);
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-two"));
                Files.writeString(new File(audio.getPath()+".id").toPath(),"voice-two-corrupt");
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-two"));
                break;
            case "clear":
                NativePlaybackPolicy.prepareVoice(audio,"voice-one",first);
                NativePlaybackPolicy.clearVoiceIdentity(audio);
                NativePlaybackPolicy.clearVoiceIdentity(audio);
                check(!NativePlaybackPolicy.preparedVoiceMatches(audio,"voice-one"));
                check(audio.isFile());
                break;
            default: throw new AssertionError("Unknown audit case");
        }
    }
}`);
    const native = path.join(root, 'android/app/src/main/java/com/pabloasturias/nanapp');
    const result = spawnSync(javac, ['-d', directory, path.join(native, 'SoundCatalog.java'), path.join(native, 'NativePlaybackPolicy.java'), source], {encoding:'utf8',timeout:60000,windowsHide:true});
    assert.equal(result.status, 0, result.stderr || result.error?.message);
});

for (const name of cases) test(`Android playback boundary: ${name}`, () => {
    const sandbox = fs.mkdtempSync(path.join(directory, 'case-'));
    const result = spawnSync(java, ['-cp', directory, 'com.pabloasturias.nanapp.NativePlaybackPolicyAudit', name, sandbox], {encoding:'utf8',timeout:10000,windowsHide:true});
    assert.equal(result.status, 0, result.stderr || result.error?.message);
});

test.after(() => {
    if (!directory) return;
    const target = path.resolve(directory);
    assert.equal(path.dirname(target), path.resolve(os.tmpdir()));
    assert.ok(path.basename(target).startsWith('nanapp-android-audit-'));
    fs.rmSync(target, {recursive:true,force:true});
});
