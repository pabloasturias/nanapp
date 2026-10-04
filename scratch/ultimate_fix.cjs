const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function fixAll() {
    console.log("Running TSC to find errors...");
    let output = '';
    try {
        execSync('cmd.exe /c npx tsc --noEmit', { cwd: path.join(__dirname, '..'), encoding: 'utf-8' });
    } catch (e) {
        output = e.stdout;
    }

    const lines = output.split('\n');
    const fileSet = new Set();

    for (const line of lines) {
        const match = line.match(/^([a-zA-Z0-9_\-/\\]+\.tsx)/);
        if (match) {
            fileSet.add(match[1].replace(/\\/g, '/'));
        }
    }

    console.log(`Found ${fileSet.size} files with TS errors.`);

    for (const file of fileSet) {
        const filePath = path.join(__dirname, '..', file);
        if (!fs.existsSync(filePath)) continue;
        
        let content = fs.readFileSync(filePath, 'utf-8');
        
        // 1. Remove duplicate imports of useLanguage
        const linesArr = content.split('\n');
        let useLanguageImportCount = 0;
        const newLines = [];
        
        for (let i = 0; i < linesArr.length; i++) {
            if (linesArr[i].includes('useLanguage') && linesArr[i].includes('import')) {
                if (useLanguageImportCount > 0) {
                    continue; // Skip duplicate
                }
                useLanguageImportCount++;
            }
            newLines.push(linesArr[i]);
        }
        content = newLines.join('\n');
        
        // 2. Inject const { t } = useLanguage(); inside React components if missing
        const componentRegex = /((?:export\s+)?const\s+[A-Z][a-zA-Z0-9_]*\s*(?::\s*React\.FC[^=]*)?\s*=\s*(?:<[^>]+>\s*)?\([^)]*\)\s*(?::\s*[^=]+)?\s*=>\s*{)/g;
        content = content.replace(componentRegex, (match) => {
            const next100Chars = content.substring(content.indexOf(match), content.indexOf(match) + 200);
            if (next100Chars.includes('const { t }')) return match;
            return match + '\n    const { t } = useLanguage();';
        });
        
        const functionRegex = /((?:export\s+)?function\s+[A-Z][a-zA-Z0-9_]*\s*\([^)]*\)\s*{)/g;
        content = content.replace(functionRegex, (match) => {
            const next100Chars = content.substring(content.indexOf(match), content.indexOf(match) + 200);
            if (next100Chars.includes('const { t }')) return match;
            return match + '\n    const { t } = useLanguage();';
        });

        // Some specific fixes
        if (file.includes('VaccinesWidget.tsx')) {
            content = content.replace(/t\('reaction'\)/g, "'reaction'");
        }
        if (file.includes('ToolsView.tsx')) {
            content = content.replace(/{ id: 'diaper',/g, "{ id: 'diapers',");
            content = content.replace(/{ id: 'routine',/g, "{ id: 'routines',");
            content = content.replace(/{ id: 'endocrine',/g, "{ id: 'endocrine_info',");
            content = content.replace(/{ id: 'mama',/g, "{ id: 'mama',"); // Wait, mama is not in ToolId?
            
            content = content.replace(/case 'diaper':/g, "case 'diapers':");
            content = content.replace(/case 'routine':/g, "case 'routines':");
            content = content.replace(/case 'endocrine':/g, "case 'endocrine_info':");
        }
        
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log(`Fixed ${file}`);
    }
}

fixAll();
