const fs = require('fs');
const path = require('path');

const langs = ['es', 'en', 'fr', 'de', 'it', 'pt'];
const basePath = 'C:/Users/Pablo/Desktop/nanapp';

langs.forEach(lang => {
    try {
        const originalPath = path.join(basePath, 'data/products', `${lang}.json`);
        const newPath = path.join(basePath, 'scratch', `new_products_${lang}.json`);
        
        const originalData = JSON.parse(fs.readFileSync(originalPath, 'utf8'));
        const newData = JSON.parse(fs.readFileSync(newPath, 'utf8'));
        
        const combined = [...originalData, ...newData];
        fs.writeFileSync(originalPath, JSON.stringify(combined, null, 2));
        console.log(`Merged ${lang}.json: total items = ${combined.length}`);
    } catch (e) {
        console.error(`Error merging ${lang}:`, e);
    }
});
