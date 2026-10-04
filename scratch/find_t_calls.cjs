const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
            results.push(file);
        }
    });
    return results;
}

const files = walk(path.join(__dirname, '../components'));
files.push(path.join(__dirname, '../App.tsx'));
files.push(path.join(__dirname, '../index.tsx'));

const badFiles = [];

files.forEach(file => {
    const code = fs.readFileSync(file, 'utf8');
    try {
        const ast = babel.parseSync(code, {
            filename: file,
            presets: ['@babel/preset-typescript', '@babel/preset-react']
        });
        
        babel.traverse(ast, {
            CallExpression(path) {
                if (path.node.callee.name === 't') {
                    // Check if it's inside a function or component
                    const functionParent = path.getFunctionParent();
                    if (!functionParent) {
                        badFiles.push({
                            file: file,
                            line: path.node.loc.start.line
                        });
                    }
                }
            }
        });
    } catch(e) {
        // Ignore parse errors for now
    }
});

console.log("BAD FILES:", badFiles);
