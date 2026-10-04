const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'translation_work.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

console.log("Languages present in translation_work.json:");
for (const lang of Object.keys(data)) {
    if (lang === 'Created At' || lang === 'Completed At' || lang === 'File Path' || lang === 'Total Lines' || lang === 'Total Bytes') {
        continue;
    }
    console.log(`- ${lang}: ${Object.keys(data[lang]).length} keys`);
    // Print first 3 keys as examples
    const keys = Object.keys(data[lang]);
    console.log("  Examples:");
    for (let i = 0; i < Math.min(3, keys.length); i++) {
        console.log(`    ${keys[i]}: "${data[lang][keys[i]]}"`);
    }
}
