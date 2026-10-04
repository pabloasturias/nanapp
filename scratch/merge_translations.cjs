const fs = require('fs');
const path = require('path');

const transPath = path.join(__dirname, '../services/translations.ts');
let code = fs.readFileSync(transPath, 'utf8');

// Convert TypeScript export to CommonJS module
code = code.replace(/export type Language =[^;]+;/, '');
code = code.replace(/export const translations\s*(:\s*[^=]+)?\s*=/, 'const translations =');
code = code + '\nmodule.exports = { translations };';

const tempPath = path.join(__dirname, 'temp_translations.cjs');
fs.writeFileSync(tempPath, code, 'utf8');

try {
    const { translations } = require(tempPath);
    const languages = ['es', 'en', 'fr', 'de', 'it', 'pt'];
    
    // Read translations from completed folder and merge
    const completedDir = path.join(__dirname, 'translations_completed');
    if (!fs.existsSync(completedDir)) {
        console.error('Completed translations directory does not exist.');
        process.exit(1);
    }
    
    for (const lang of languages) {
        const langFilePath = path.join(completedDir, `${lang}.json`);
        if (fs.existsSync(langFilePath)) {
            const newTrans = JSON.parse(fs.readFileSync(langFilePath, 'utf8'));
            console.log(`Merging ${Object.keys(newTrans).length} translations for [${lang}]`);
            
            translations[lang] = translations[lang] || {};
            for (const [key, value] of Object.entries(newTrans)) {
                translations[lang][key] = value;
            }
        } else {
            console.log(`No translation file found for [${lang}], skipping.`);
        }
    }
    
    // Sort keys alphabetically for each language to keep it neat (optional, let's keep es reference ordering if possible, or just alphabetical)
    // Actually, sorting alphabetically makes it very clean to compare. Let's do alphabetical sort of keys!
    const formattedTranslations = {};
    for (const lang of languages) {
        formattedTranslations[lang] = {};
        const sortedKeys = Object.keys(translations[lang]).sort();
        for (const key of sortedKeys) {
            formattedTranslations[lang][key] = translations[lang][key];
        }
    }
    
    // Output as TypeScript
    let outCode = `export type Language = 'es' | 'en' | 'fr' | 'de' | 'it' | 'pt';\n\n`;
    outCode += `export const translations: Record<Language, Record<string, string>> = {\n`;
    
    for (const lang of languages) {
        outCode += `  ${lang}: {\n`;
        for (const [key, val] of Object.entries(formattedTranslations[lang])) {
            // Escape quotes and backslashes in value
            const escapedVal = val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
            outCode += `    ${key}: "${escapedVal}",\n`;
        }
        outCode += `  },\n`;
    }
    outCode += `};\n`;
    
    fs.writeFileSync(transPath, outCode, 'utf8');
    console.log('Successfully updated services/translations.ts');
    
} catch (err) {
    console.error('Error merging translations:', err);
} finally {
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}
