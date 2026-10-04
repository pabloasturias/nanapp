const fs = require('fs');
const path = require('path');

const transPath = path.join(__dirname, '../services/translations.ts');
let code = fs.readFileSync(transPath, 'utf8');

// Convert TypeScript export to CommonJS module so we can require/eval it easily
// Strip the type definition
code = code.replace(/export type Language =[^;]+;/, '');
code = code.replace(/export const translations =/, 'const translations =');
code = code + '\nmodule.exports = { translations };';

// Write temp file
const tempPath = path.join(__dirname, 'temp_translations.js');
fs.writeFileSync(tempPath, code, 'utf8');

try {
    const { translations } = require(tempPath);
    
    const languages = Object.keys(translations);
    console.log('Supported languages:', languages);
    
    // Use 'es' as the reference source language since it is the primary language
    const referenceLang = 'es';
    const refKeys = Object.keys(translations[referenceLang]);
    console.log(`Reference language (${referenceLang}) has ${refKeys.length} keys.`);
    
    const missingReport = {};
    
    for (const lang of languages) {
        if (lang === referenceLang) continue;
        const langKeys = Object.keys(translations[lang]);
        
        const missing = [];
        const identical = []; // equal to source language, maybe untranslated
        
        for (const key of refKeys) {
            if (!(key in translations[lang])) {
                missing.push(key);
            } else if (translations[lang][key] === translations[referenceLang][key] && translations[referenceLang][key].length > 0) {
                // Ignore keys that are naturally identical (e.g. acronyms, numbers, or specific words like TOG, BLW)
                const val = translations[referenceLang][key];
                if (!['TOG', 'BLW', 'RCP', 'CPR', 'Amazon', 'Nanapp', 'v4.1 · Final', '30 compresiones / 2 ventilaciones'].includes(val)) {
                    identical.push(key);
                }
            }
        }
        
        missingReport[lang] = {
            totalKeys: langKeys.length,
            missingCount: missing.length,
            missingKeys: missing,
            identicalCount: identical.length,
            identicalKeys: identical
        };
        
        console.log(`Language [${lang}]: ${langKeys.length} keys. Missing: ${missing.length}. Identical to ES (potential untranslated): ${identical.length}`);
    }
    
    fs.writeFileSync(path.join(__dirname, 'missing_report.json'), JSON.stringify(missingReport, null, 2), 'utf8');
    console.log('Missing translations report written to scratch/missing_report.json');
    
} catch (err) {
    console.error('Error executing check:', err);
} finally {
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}
