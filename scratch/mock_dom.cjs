const fs = require('fs');
const path = require('path');

// Mock browser environment
global.window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false }),
    history: { pushState: () => {}, back: () => {} },
    location: { reload: () => {}, href: '' }
};
global.document = {
    createElement: () => ({ relList: { supports: () => false } }),
    querySelectorAll: () => [],
    getElementById: () => ({}),
    addEventListener: () => {},
};
global.navigator = { userAgent: 'node', language: 'es-ES' };
global.location = global.window.location;
global.self = global;
global.MutationObserver = class { observe() {} disconnect() {} };
global.requestAnimationFrame = () => {};

const distDir = path.join(__dirname, '../dist/assets');
const files = fs.readdirSync(distDir);
const mainJs = files.find(f => f.startsWith('index-') && f.endsWith('.js'));

if (mainJs) {
    try {
        require(path.join(distDir, mainJs));
        console.log("SUCCESS: Bundle loaded without top-level errors.");
    } catch (e) {
        console.error("CRASH:", e);
    }
} else {
    console.log("No main js file found.");
}
