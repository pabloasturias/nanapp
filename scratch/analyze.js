const fs = require('fs');
const path = require('path');

// 1. Load translations and find missing keys
function getTranslationsData() {
    const translationsPath = path.resolve('services/translations.ts');
    const content = fs.readFileSync(translationsPath, 'utf8');
    
    // Convert translations.ts into require-able JS by stripping types and exports
    let jsContent = content
        .replace(/export type Language =[^;]+;/g, '')
        .replace(/export const translations/g, 'const translations')
        .trim();
    jsContent += '\nmodule.exports = { translations };';
    
    const tempFile = path.resolve('scratch/temp_translations.cjs');
    fs.writeFileSync(tempFile, jsContent, 'utf8');
    
    let translations;
    try {
        const tempModule = require(tempFile);
        translations = tempModule.translations;
    } finally {
        if (fs.existsSync(tempFile)) {
            fs.unlinkSync(tempFile);
        }
    }
    
    const languages = ['es', 'en', 'fr', 'de', 'it', 'pt'];
    
    // Find all unique keys
    const allKeysSet = new Set();
    for (const lang of languages) {
        if (translations[lang]) {
            Object.keys(translations[lang]).forEach(key => allKeysSet.add(key));
        }
    }
    const allKeys = Array.from(allKeysSet);
    
    // Find missing keys for each language
    const missingKeys = {};
    for (const lang of languages) {
        missingKeys[lang] = [];
        const langKeys = new Set(Object.keys(translations[lang] || {}));
        for (const key of allKeys) {
            if (!langKeys.has(key)) {
                missingKeys[lang].push(key);
            }
        }
    }
    
    return { allKeys, missingKeys, translations };
}

const { allKeys, missingKeys, translations } = getTranslationsData();
const allKeysSet = new Set(allKeys);

// 2. Scan TSX files for hardcoded strings
const hardcodedStrings = [];

function suggestKey(text) {
    // Convert text to snake_case, alphanumeric only
    let clean = text
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/[^a-z0-9\s-_]/g, '') // remove special chars
        .trim()
        .replace(/[\s-_]+/g, '_'); // replace spaces/dashes with underscore
    
    // Limit length
    if (clean.length > 30) {
        clean = clean.substring(0, 30).replace(/_$/, '');
    }
    return clean || 'text_key';
}

function isTailwindOrClassName(str) {
    // Heuristic: CSS class list
    if (str.split(' ').every(word => {
        return /^(flex|grid|hidden|block|inline|w-|h-|p-|m-|bg-|text-|border-|rounded-|shadow-|hover:|focus:|active:|transition-|duration-|ease-|opacity-|z-|top-|left-|right-|bottom-|justify-|items-|gap-|space-|col-|row-|font-|tracking-|leading-|overflow-|select-|pointer-|cursor-)/.test(word) ||
               /^(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black|transparent|current|inherit)/.test(word);
    })) {
        return true;
    }
    return false;
}

function isLikelyTranslationKey(str) {
    return allKeysSet.has(str);
}

function isExcludedString(str) {
    str = str.trim();
    if (!str) return true;
    if (str.length < 2) return true;
    
    // Check if it's just numbers and symbols
    if (/^[0-9\s\-_.:,;+*#%&!?()/[\]{}|<>="']+$/.test(str)) return true;
    
    // Check if SVG path or similar data
    if (/^[MmLlHhVvCcSsQqTtAaZz0-9\s,.-]{15,}$/.test(str) && (str.startsWith('M') || str.startsWith('m'))) return true;
    
    // Check if Tailwind class or CSS style
    if (isTailwindOrClassName(str)) return true;
    
    // Check if it is a translation key
    if (isLikelyTranslationKey(str)) return true;
    
    // Check if it's a file path, route, mime type, etc.
    if (/^(\/|\.\/|\.\.\/|http|https|image\/|audio\/|video\/|text\/|application\/)/.test(str)) return true;
    if (/\.(png|jpg|jpeg|gif|svg|mp3|wav|json|ts|tsx|js|jsx|css|woff2?|ttf|eot)$/i.test(str)) return true;
    
    // Check if it's a font name
    if (['Inter', 'Outfit', 'Quicksand', 'sans-serif', 'monospace'].includes(str)) return true;
    
    // Icon names
    if (['lucide', 'feather'].includes(str.toLowerCase())) return true;
    
    // Lucide Icon names (camelCase or single word lowercase names)
    if (/^[a-zA-Z]{3,20}$/.test(str) && !str.includes(' ')) {
        // e.g. "center", "active", "vertical", etc.
        // We might filter out some actual single words, but we can do checks
    }

    return false;
}

function scanFile(filePath) {
    const relativePath = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    // We want to detect:
    // 1. JSX text: >Text Here< or text between tags
    // 2. JSX attributes: placeholder="...", title="...", label="...", desc="...", description="..."
    // 3. String literals in JS that look like user-facing text (e.g. alert('...'), toast.error('...'), confirm('...'), etc.)
    
    lines.forEach((lineText, index) => {
        const lineNumber = index + 1;
        
        // Skip comment lines
        const trimmed = lineText.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
            return;
        }
        
        // Skip import lines
        if (trimmed.startsWith('import ') || trimmed.includes('from \'') || trimmed.includes('from "')) {
            return;
        }

        // 1. Extract JSX Text (e.g. <h3>Error</h3> or <div>Some text</div>)
        // Match content between tags. Let's find >Text<
        // We look for text that has letters and isn't a code expression (not starting with {)
        let jsxTextMatch;
        const jsxTextRegex = />([^<>{]+)</g;
        while ((jsxTextMatch = jsxTextRegex.exec(lineText)) !== null) {
            const rawText = jsxTextMatch[1].trim();
            if (rawText && !isExcludedString(rawText) && /[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(rawText)) {
                hardcodedStrings.push({
                    file: relativePath,
                    line: lineNumber,
                    value: rawText,
                    suggested_key: suggestKey(rawText)
                });
            }
        }
        
        // 2. Extract specific JSX attribute strings
        let attrMatch;
        const attrRegex = /\b(placeholder|title|label|desc|description|subtitle|text)\s*=\s*(?:"([^"]+)"|'([^']+)')/g;
        while ((attrMatch = attrRegex.exec(lineText)) !== null) {
            const val = attrMatch[2] || attrMatch[3];
            if (val && !isExcludedString(val) && /[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(val)) {
                hardcodedStrings.push({
                    file: relativePath,
                    line: lineNumber,
                    value: val,
                    suggested_key: suggestKey(val)
                });
            }
        }

        // 3. Extract toast / alert / confirm strings or other strings
        // E.g. alert("some message"), toast.error("message"), toast.success("message")
        let alertMatch;
        const alertRegex = /\b(alert|confirm|toast|toast\.error|toast\.success|toast\.info)\s*\(\s*(?:"([^"]+)"|'([^']+)'|`([^`]+)`)/g;
        while ((alertMatch = alertRegex.exec(lineText)) !== null) {
            const val = alertMatch[2] || alertMatch[3] || alertMatch[4];
            if (val && !isExcludedString(val) && /[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(val)) {
                hardcodedStrings.push({
                    file: relativePath,
                    line: lineNumber,
                    value: val,
                    suggested_key: suggestKey(val)
                });
            }
        }
    });
}

function walkDir(dir) {
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
            if (file !== 'node_modules' && file !== '.git' && file !== 'scratch') {
                walkDir(fullPath);
            }
        } else {
            if (/\.(tsx|ts)$/.test(file) && !file.endsWith('.d.ts')) {
                scanFile(fullPath);
            }
        }
    });
}

// Walk through components directory
const componentsDir = path.resolve('components');
if (fs.existsSync(componentsDir)) {
    walkDir(componentsDir);
}

// Scan App.tsx
const appPath = path.resolve('App.tsx');
if (fs.existsSync(appPath)) {
    scanFile(appPath);
}

// Deduplicate findings by (file, line, value)
const uniqueFindings = [];
const seenFindings = new Set();
for (const item of hardcodedStrings) {
    const key = `${item.file}:${item.line}:${item.value}`;
    if (!seenFindings.has(key)) {
        seenFindings.add(key);
        uniqueFindings.push(item);
    }
}

// Write the findings to checker_findings.json
const findings = {
    missing_keys_per_language: missingKeys,
    hardcoded_strings: uniqueFindings
};

const outputPath = path.resolve('scratch/checker_findings.json');
fs.writeFileSync(outputPath, JSON.stringify(findings, null, 2), 'utf8');

console.log(`Successfully completed analysis!`);
console.log(`Missing keys counted per language:`);
for (const lang of Object.keys(missingKeys)) {
    console.log(`- ${lang}: ${missingKeys[lang].length} missing keys`);
}
console.log(`Hardcoded strings found: ${uniqueFindings.length}`);
console.log(`Results saved to ${outputPath}`);
