const fs = require('fs');

const file = 'c:/Users/Pablo/Desktop/nanapp/services/hooks/useAudioEngine.ts';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('@capacitor-community/keep-awake')) {
    content = content.replace("import { SOUNDS }", "import { KeepAwake } from '@capacitor-community/keep-awake';\nimport { SOUNDS }");
    content = content.replace("engineRef.current.play(sound);", "engineRef.current.play(sound);\n    try { KeepAwake.keepAwake(); } catch(e){}");
    content = content.replace("setIsPaused(true);", "setIsPaused(true);\n    try { KeepAwake.allowSleep(); } catch(e){}");
    content = content.replace("setCurrentSound(null);", "setCurrentSound(null);\n    try { KeepAwake.allowSleep(); } catch(e){}");
    fs.writeFileSync(file, content, 'utf8');
}
console.log("KeepAwake applied!");
