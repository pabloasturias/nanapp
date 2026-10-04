const fs = require('fs');
const path = require('path');

// Execute tsc to get the list of errors
const { execSync } = require('child_process');

let output = '';
try {
    execSync('npx.cmd tsc --noEmit', { cwd: __dirname, encoding: 'utf-8' });
} catch (e) {
    output = e.stdout;
}

const lines = output.split('\n');
const fileSet = new Set();

for (const line of lines) {
    const match = line.match(/^([a-zA-Z0-9_\-/\\]+\.tsx)/);
    if (match) {
        fileSet.add(match[1]);
    }
}

console.log(`Found ${fileSet.size} files to fix.`);

for (const file of fileSet) {
    const filePath = path.join(__dirname, file);
    if (!fs.existsSync(filePath)) continue;
    
    let content = fs.readFileSync(filePath, 'utf-8');
    
    // 1. Remove duplicate imports of useLanguage
    const lines = content.split('\n');
    let useLanguageImportCount = 0;
    const newLines = [];
    
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('useLanguage') && lines[i].includes('import')) {
            if (useLanguageImportCount > 0) {
                // skip duplicate
                continue;
            }
            useLanguageImportCount++;
        }
        newLines.push(lines[i]);
    }
    content = newLines.join('\n');
    
    // 2. Inject `const { t } = useLanguage();` into components that use `t(` but don't have it defined
    // We will find `export const X: React.FC... = (...) => {` or `const X = () => {`
    // and if the component uses `t(`, we inject `const { t } = useLanguage();`
    
    // A simple regex to find component declarations that use arrow functions
    const componentRegex = /((?:export\s+)?const\s+[A-Z][a-zA-Z0-9_]*\s*(?::\s*React\.FC[^=]*)?\s*=\s*(?:<[^>]+>\s*)?\([^)]*\)\s*(?::\s*[^=]+)?\s*=>\s*{)/g;
    
    content = content.replace(componentRegex, (match) => {
        return match + '\n    const { t } = useLanguage();';
    });
    
    // Also handle `export function X() {`
    const functionRegex = /((?:export\s+)?function\s+[A-Z][a-zA-Z0-9_]*\s*\([^)]*\)\s*{)/g;
    content = content.replace(functionRegex, (match) => {
        return match + '\n    const { t } = useLanguage();';
    });
    
    // Write back
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Fixed ${file}`);
}

console.log("Done.");
