const fs = require('fs');
const path = require('path');

const logOutput = `
components/tools/BottleWidget.tsx(225,73): error TS2304: Cannot find name 't'.
components/tools/BreastfeedingWidget.tsx(5,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/FirstWordsWidget.tsx(5,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/GrowthWidget.tsx(78,68): error TS2304: Cannot find name 't'.
components/tools/HeadPositionWidget.tsx(6,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/MamaWidget.tsx(102,52): error TS2304: Cannot find name 't'.
components/tools/MedsWidget.tsx(109,54): error TS2304: Cannot find name 't'.
components/tools/NotesWidget.tsx(37,33): error TS2304: Cannot find name 't'.
components/tools/PumpingWidget.tsx(146,110): error TS2304: Cannot find name 't'.
components/tools/RemindersWidget.tsx(3,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/RoutineWidget.tsx(5,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/SleepWidget.tsx(7,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/TeethingWidget.tsx(5,10): error TS2300: Duplicate identifier 'useLanguage'.
components/tools/VaccinesWidget.tsx(132,96): error TS2304: Cannot find name 't'.
components/ToolsView.tsx(3,10): error TS2300: Duplicate identifier 'useLanguage'.
`;

const lines = logOutput.split('\n');
const fileSet = new Set();
for (const line of lines) {
    const match = line.match(/^([a-zA-Z0-9_\-/\\]+\.tsx)/);
    if (match) fileSet.add(match[1]);
}

for (const file of fileSet) {
    const filePath = path.join(__dirname, '..', file);
    if (!fs.existsSync(filePath)) continue;
    
    let content = fs.readFileSync(filePath, 'utf-8');
    
    const cLines = content.split('\n');
    let useLanguageImportCount = 0;
    const newLines = [];
    
    for (let i = 0; i < cLines.length; i++) {
        if (cLines[i].includes('useLanguage') && cLines[i].includes('import')) {
            if (useLanguageImportCount > 0) continue;
            useLanguageImportCount++;
        }
        newLines.push(cLines[i]);
    }
    content = newLines.join('\n');
    
    const componentRegex = /((?:export\s+)?const\s+[A-Z][a-zA-Z0-9_]*\s*(?::\s*React\.FC[^=]*)?\s*=\s*(?:<[^>]+>\s*)?\([^)]*\)\s*(?::\s*[^=]+)?\s*=>\s*{)/g;
    content = content.replace(componentRegex, (match) => {
        if (content.substring(content.indexOf(match), content.indexOf(match) + 200).includes('const { t }')) return match;
        return match + '\n    const { t } = useLanguage();';
    });
    
    const functionRegex = /((?:export\s+)?function\s+[A-Z][a-zA-Z0-9_]*\s*\([^)]*\)\s*{)/g;
    content = content.replace(functionRegex, (match) => {
        if (content.substring(content.indexOf(match), content.indexOf(match) + 200).includes('const { t }')) return match;
        return match + '\n    const { t } = useLanguage();';
    });
    
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Fixed ${file}`);
}
