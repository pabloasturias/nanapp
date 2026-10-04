const fs = require('fs');
const path = require('path');

const toolsDir = 'C:/Users/Pablo/Desktop/nanapp/components/tools';
const files = fs.readdirSync(toolsDir).filter(f => f.endsWith('.tsx'));

files.forEach(file => {
    const filePath = path.join(toolsDir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Skip if it doesn't use t()
    if (!content.includes('t(')) return;

    let modified = false;

    // Add import if missing
    if (!content.includes('useLanguage')) {
        const importStatement = "import { useLanguage } from '../../services/LanguageContext';\n";
        // Insert after first import
        content = content.replace(/^(import.*?;?\n)/m, `$1${importStatement}`);
        modified = true;
    }

    // Add const { t } = useLanguage(); inside the component if missing
    if (!content.includes('const { t } = useLanguage()')) {
        // Find the component definition
        const componentRegex = /(const \w+\s*=\s*(?:React\.FC<.*?>)?\s*\([^)]*\)\s*(?::\s*[^=]+)?\s*=>\s*\{)/;
        
        if (componentRegex.test(content)) {
            content = content.replace(componentRegex, `$1\n    const { t } = useLanguage();`);
            modified = true;
        } else {
            // function syntax fallback
            const fnRegex = /(export (?:default )?function \w+\s*\([^)]*\)\s*\{)/;
            if (fnRegex.test(content)) {
                content = content.replace(fnRegex, `$1\n    const { t } = useLanguage();`);
                modified = true;
            }
        }
    }

    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Fixed ${file}`);
    }
});
