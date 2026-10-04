const fs = require('fs');
const path = 'c:/Users/Pablo/Desktop/nanapp/index.css';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('.amoled-black')) {
  content = content.replace(
    'background-color: var(--color-sleep-bg);\r\n}',
    'background-color: var(--color-sleep-bg);\r\n}\r\n\r\n.amoled-black {\r\n    --color-sleep-bg: #000000;\r\n    background-color: #000000 !important;\r\n}\r\n\r\n.amoled-black .bg-slate-950 {\r\n    background-color: #000000 !important;\r\n}'
  );
  
  // also handle \n
  content = content.replace(
    'background-color: var(--color-sleep-bg);\n}',
    'background-color: var(--color-sleep-bg);\n}\n\n.amoled-black {\n    --color-sleep-bg: #000000;\n    background-color: #000000 !important;\n}\n\n.amoled-black .bg-slate-950 {\n    background-color: #000000 !important;\n}'
  );
  
  fs.writeFileSync(path, content, 'utf8');
  console.log("CSS patched");
}
