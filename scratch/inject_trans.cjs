const fs = require('fs');

const file = 'c:/Users/Pablo/Desktop/nanapp/services/translations.ts';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('tool_reminders')) {
    content = content.replace(/HEARTBEAT: "Heartbeat",/g, 'HEARTBEAT: "Heartbeat",\n    tool_reminders: "Alerts & Reminders",');
    content = content.replace(/HEARTBEAT: "Latido",/g, 'HEARTBEAT: "Latido",\n    tool_reminders: "Alertas y Avisos",');
    content = content.replace(/HEARTBEAT: "Battito cardiaco",/g, 'HEARTBEAT: "Battito cardiaco",\n    tool_reminders: "Allarmi e Avvisi",');
    content = content.replace(/HEARTBEAT: "Batimento",/g, 'HEARTBEAT: "Batimento",\n    tool_reminders: "Alertas e Avisos",');
    fs.writeFileSync(file, content, 'utf8');
}
console.log("Translations added!");
