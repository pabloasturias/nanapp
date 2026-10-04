const fs = require('fs');
const path = require('path');

const transPath = path.join(__dirname, '../services/translations.ts');
let code = fs.readFileSync(transPath, 'utf8');

code = code.replace(/export type Language =[^;]+;/, '');
code = code.replace(/export const translations =/, 'const translations =');
code = code + '\nmodule.exports = { translations };';

const tempPath = path.join(__dirname, 'temp_translations.cjs');
fs.writeFileSync(tempPath, code, 'utf8');

try {
    const { translations } = require(tempPath);
    const languages = Object.keys(translations);
    
    // Find all unique keys across all languages to get a master list of keys
    const allKeys = new Set();
    for (const lang of languages) {
        Object.keys(translations[lang]).forEach(k => allKeys.add(k));
    }
    console.log(`Total unique keys across all languages: ${allKeys.size}`);
    
    const missingReport = {};
    
    for (const lang of languages) {
        const langKeys = Object.keys(translations[lang]);
        const missing = [];
        
        for (const key of allKeys) {
            if (!(key in translations[lang])) {
                missing.push(key);
            }
        }
        
        missingReport[lang] = {
            totalKeys: langKeys.length,
            missingCount: missing.length,
            missingKeys: missing
        };
        
        console.log(`Language [${lang}]: ${langKeys.length} keys. Missing from master keys list: ${missing.length}`);
    }
    
    fs.writeFileSync(path.join(__dirname, 'missing_report_master.json'), JSON.stringify(missingReport, null, 2), 'utf8');
    console.log('Master missing translations report written to scratch/missing_report_master.json');
    
} catch (err) {
    console.error('Error executing check:', err);
} finally {
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}
