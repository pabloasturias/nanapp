const fs = require('fs');
const path = require('path');

const directoryToSearch = path.resolve(__dirname, '../');

function walk(dir, done) {
    let results = [];
    fs.readdir(dir, function(err, list) {
        if (err) return done(err);
        let pending = list.length;
        if (!pending) return done(null, results);
        list.forEach(function(file) {
            file = path.resolve(dir, file);
            fs.stat(file, function(err, stat) {
                if (stat && stat.isDirectory()) {
                    if (!file.includes('node_modules') && !file.includes('.git') && !file.includes('dist')) {
                        walk(file, function(err, res) {
                            results = results.concat(res);
                            if (!--pending) done(null, results);
                        });
                    } else {
                        if (!--pending) done(null, results);
                    }
                } else {
                    if (file.endsWith('.ts') || file.endsWith('.tsx')) {
                        results.push(file);
                    }
                    if (!--pending) done(null, results);
                }
            });
        });
    });
}

walk(directoryToSearch, function(err, results) {
    if (err) throw err;
    let modifiedCount = 0;
    
    results.forEach(file => {
        // Skip NativeStorage itself and the GoogleDriveService (let GoogleDriveService continue using localStorage for backup as we kept the mirror)
        if (file.includes('StorageService.ts') || file.includes('GoogleDriveService.ts') || file.includes('App.tsx')) return;
        
        let content = fs.readFileSync(file, 'utf8');
        
        // Let's replace ONLY if we see localStorage
        if (content.includes('localStorage.getItem') || content.includes('localStorage.setItem') || content.includes('localStorage.removeItem')) {
            // Figure out the relative path to services/StorageService.ts
            let relativePath = path.relative(path.dirname(file), path.join(directoryToSearch, 'services/StorageService.ts')).replace(/\\/g, '/');
            if (!relativePath.startsWith('.')) relativePath = './' + relativePath;
            // remove .ts
            relativePath = relativePath.replace('.ts', '');
            
            // Add import if not exists
            if (!content.includes('NativeStorage')) {
                const importStatement = `import { NativeStorage } from '${relativePath}';\n`;
                // Add it after the last import
                const lastImportIndex = content.lastIndexOf('import ');
                if (lastImportIndex !== -1) {
                    const endOfLastImport = content.indexOf('\\n', lastImportIndex);
                    content = content.substring(0, endOfLastImport + 1) + importStatement + content.substring(endOfLastImport + 1);
                } else {
                    content = importStatement + content;
                }
            }
            
            content = content.replace(/localStorage\.getItem/g, 'NativeStorage.getItem');
            content = content.replace(/localStorage\.setItem/g, 'NativeStorage.setItem');
            content = content.replace(/localStorage\.removeItem/g, 'NativeStorage.removeItem');
            
            fs.writeFileSync(file, content, 'utf8');
            modifiedCount++;
            console.log("Updated", file);
        }
    });
    
    console.log("Migration complete. Files modified:", modifiedCount);
});
