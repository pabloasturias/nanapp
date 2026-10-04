const fs = require('fs');
const path = require('path');

const transPath = path.join(__dirname, '../services/translations.ts');
let code = fs.readFileSync(transPath, 'utf8');

// Convert TypeScript export to CommonJS module
code = code.replace(/export type Language =[^;]+;/, '');
code = code.replace(/export const translations =/, 'const translations =');
code = code + '\nmodule.exports = { translations };';

const tempPath = path.join(__dirname, 'temp_translations.cjs');
fs.writeFileSync(tempPath, code, 'utf8');

try {
    const { translations } = require(tempPath);
    const findings = JSON.parse(fs.readFileSync(path.join(__dirname, 'checker_findings.json'), 'utf8'));
    
    const languages = ['es', 'en', 'fr', 'de', 'it', 'pt'];
    
    // 1. Gather all unique keys currently in translations.ts
    const allKeys = new Set();
    for (const lang of languages) {
        Object.keys(translations[lang] || {}).forEach(k => allKeys.add(k));
    }
    
    // 2. Add the suggested keys from hardcoded strings
    const hardcodedMap = {}; // key -> source text (es)
    findings.hardcoded_strings.forEach(item => {
        // Skip NightCompanion as it is a dead file
        if (item.file.includes('NightCompanion')) return;
        
        allKeys.add(item.suggested_key);
        hardcodedMap[item.suggested_key] = item.value;
    });
    
    // 3. Create the translation work map
    // For each language, find what keys are missing, and get their source text
    // The source text can be from translations['es'], translations['en'], or hardcodedMap
    const workMap = {};
    for (const lang of languages) {
        workMap[lang] = {};
        
        for (const key of allKeys) {
            const hasTranslation = translations[lang] && (key in translations[lang]);
            if (!hasTranslation) {
                // Determine the best source text
                let srcText = '';
                if (translations['es'] && translations['es'][key]) {
                    srcText = translations['es'][key];
                } else if (translations['en'] && translations['en'][key]) {
                    srcText = translations['en'][key];
                } else if (hardcodedMap[key]) {
                    srcText = hardcodedMap[key];
                } else {
                    // Look in other languages as fallback
                    for (const l of languages) {
                        if (translations[l] && translations[l][key]) {
                            srcText = translations[l][key];
                            break;
                        }
                    }
                }
                
                if (srcText) {
                    workMap[lang][key] = srcText;
                } else {
                    console.warn(`No source text found for key: ${key}`);
                }
            }
        }
    }
    
    fs.writeFileSync(path.join(__dirname, 'translation_work.json'), JSON.stringify(workMap, null, 2), 'utf8');
    
    // Print summary
    console.log('--- Translation Work Summary ---');
    for (const lang of languages) {
        const count = Object.keys(workMap[lang]).length;
        console.log(`Language [${lang}]: Needs ${count} translations.`);
    }
    console.log('Work file written to scratch/translation_work.json');
    
} catch (err) {
    console.error('Error preparing work:', err);
} finally {
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}
