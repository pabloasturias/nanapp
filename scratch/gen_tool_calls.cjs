const fs = require('fs');

const findings = JSON.parse(fs.readFileSync('scratch/checker_findings.json', 'utf8'));
const files = {};
findings.hardcoded_strings.forEach(s => {
  if (s.file === 'components/ErrorBoundary.tsx') return;
  if (!files[s.file]) files[s.file] = [];
  files[s.file].push(s);
});

let toolCalls = [];

Object.keys(files).forEach(file => {
  const fullPath = file;
  let content = fs.readFileSync(fullPath, 'utf8');
  let lines = content.split('\n');
  
  // 1. Add import
  let importIndex = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('import ')) importIndex = i;
  }
  const importPath = file.includes('/') ? (file.includes('tools/') ? '../../services/LanguageContext' : '../services/LanguageContext') : './services/LanguageContext';
  
  let chunks = [];
  chunks.push({
    StartLine: importIndex + 1,
    EndLine: importIndex + 1,
    TargetContent: lines[importIndex] + '\n',
    ReplacementContent: lines[importIndex] + '\nimport { useLanguage } from \'' + importPath + '\';\n',
    AllowMultiple: false
  });

  // 2. Add hook
  let compLineIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if ((lines[i].includes('export const ') || lines[i].includes('export function ') || lines[i].includes('export default function')) && (lines[i].includes('=>') || lines[i].includes(') {') || lines[i+1]?.includes('=>'))) {
      compLineIndex = i;
      break;
    }
  }

  if (compLineIndex !== -1) {
    let hookIndex = compLineIndex;
    while (!lines[hookIndex].includes('{')) {
      hookIndex++;
    }
    chunks.push({
      StartLine: hookIndex + 1,
      EndLine: hookIndex + 1,
      TargetContent: lines[hookIndex] + '\n',
      ReplacementContent: lines[hookIndex] + '\n  const { t } = useLanguage();\n',
      AllowMultiple: false
    });
  }

  // 3. Replacements
  files[file].forEach(s => {
    let lineIdx = s.line - 1;
    let targetLine = lines[lineIdx];
    if (targetLine === undefined) return;
    
    // Replace text in JSX >Value< or =\"Value\" or ='Value'
    let val = s.value;
    let replacementLine = targetLine;
    
    if (replacementLine.includes(`>$\{val}<`)) {
      replacementLine = replacementLine.replace(`>$\{val}<`, `>{t('${s.suggested_key}')}<`);
    } else if (replacementLine.includes(`"${val}"`)) {
      replacementLine = replacementLine.replace(`"${val}"`, `{t('${s.suggested_key}')}`);
    } else if (replacementLine.includes(`'${val}'`)) {
      replacementLine = replacementLine.replace(`'${val}'`, `{t('${s.suggested_key}')}`);
    } else if (replacementLine.includes(val)) {
      // It might be a template literal or standalone text
      // if it's text between elements
      let escapedVal = val.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      let regexJSX = new RegExp(`>(\\s*)${escapedVal}(\\s*)<`);
      if (regexJSX.test(replacementLine)) {
        replacementLine = replacementLine.replace(regexJSX, `>$1{t('${s.suggested_key}')}$2<`);
      } else {
        replacementLine = replacementLine.replace(val, `{t('${s.suggested_key}')}`);
      }
    }

    chunks.push({
      StartLine: s.line,
      EndLine: s.line,
      TargetContent: targetLine + '\n',
      ReplacementContent: replacementLine + '\n',
      AllowMultiple: true
    });
  });

  toolCalls.push({
    TargetFile: "c:/Users/Pablo/Desktop/nanapp/" + file,
    Instruction: "Replace hardcoded strings with useLanguage translations",
    Description: "Replace hardcoded strings with useLanguage translations",
    ReplacementChunks: chunks
  });
});

fs.writeFileSync('scratch/tool_calls.json', JSON.stringify(toolCalls, null, 2));
console.log("Wrote scratch/tool_calls.json");
