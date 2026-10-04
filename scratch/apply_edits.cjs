const fs = require('fs');

const toolCalls = JSON.parse(fs.readFileSync('scratch/tool_calls.json', 'utf8'));

let successCount = 0;

toolCalls.forEach(tc => {
  let content = fs.readFileSync(tc.TargetFile, 'utf8');
  let lines = content.split('\n');
  
  tc.ReplacementChunks.forEach(chunk => {
    // In chunks, we have TargetContent and ReplacementContent
    // Since lines can shift, replacing the exact string is safer.
    // Replace the first occurrence of TargetContent or just do a string replace.
    // The TargetContent might contain \n at the end.
    let target = chunk.TargetContent.trimEnd();
    let replacement = chunk.ReplacementContent.trimEnd();
    
    // We can also just replace line by line using StartLine
    let lineIdx = chunk.StartLine - 1;
    if (lines[lineIdx] && lines[lineIdx].includes(target.trim())) {
      lines[lineIdx] = replacement;
    } else {
      // fallback to global replace if it doesn't match exactly
      for(let i=0; i<lines.length; i++) {
        if (lines[i].includes(target.trim())) {
          lines[i] = replacement;
          break;
        }
      }
    }
  });

  fs.writeFileSync(tc.TargetFile, lines.join('\n'));
  successCount++;
});

console.log("Successfully updated files: " + successCount);
