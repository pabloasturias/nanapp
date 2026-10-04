const fs = require('fs');

const path = require('path');
const toolsViewPath = path.join(__dirname, '..', 'components', 'ToolsView.tsx');

let content = fs.readFileSync(toolsViewPath, 'utf-8');

const replacement = `const TOOLS_CONFIG: ToolDefinition[] = [
    { id: 'breastfeeding', icon: Baby, translationKey: 'tool_breastfeeding', color: 'text-pink-400', bgColor: 'bg-pink-500/10' },
    { id: 'bottle', icon: GlassWater, translationKey: 'tool_bottle', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
    { id: 'meds', icon: Pill, translationKey: 'tool_meds', color: 'text-red-400', bgColor: 'bg-red-500/10' },
    { id: 'medical_agenda', icon: Calendar, translationKey: 'tool_medical_agenda', color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
    { id: 'growth', icon: Ruler, translationKey: 'tool_growth', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { id: 'sleep', icon: Moon, translationKey: 'tool_sleep', color: 'text-indigo-400', bgColor: 'bg-indigo-500/10' },
    { id: 'diapers', icon: Layers, translationKey: 'tool_diaper', color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
    { id: 'solids', icon: Utensils, translationKey: 'tool_solids', color: 'text-orange-400', bgColor: 'bg-orange-500/10' },
    { id: 'pumping', icon: Droplets, translationKey: 'tool_pumping', color: 'text-violet-400', bgColor: 'bg-violet-500/10' },
    { id: 'first_words', icon: Mic, translationKey: 'tool_first_words', color: 'text-fuchsia-400', bgColor: 'bg-fuchsia-500/10' },
    { id: 'teething', icon: Smile, translationKey: 'tool_teething', color: 'text-rose-400', bgColor: 'bg-rose-500/10' },
    { id: 'vaccines', icon: Syringe, translationKey: 'tool_vaccines', color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
    { id: 'milestones', icon: Trophy, translationKey: 'tool_milestones', color: 'text-yellow-400', bgColor: 'bg-yellow-500/10' },
    { id: 'head_position', icon: RotateCcw, translationKey: 'tool_head_position', color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
    { id: 'routines', icon: Timer, translationKey: 'tool_routine', color: 'text-teal-400', bgColor: 'bg-teal-500/10' },
    { id: 'endocrine_info', icon: ShieldCheck, translationKey: 'tool_endocrine', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { id: 'mama', icon: Heart, translationKey: 'tool_mama', color: 'text-pink-400', bgColor: 'bg-pink-500/10' },
    { id: 'pediatrician_notes', icon: FileText, translationKey: 'tool_pediatrician_notes', color: 'text-slate-400', bgColor: 'bg-slate-500/10' },
    { id: 'reminders', icon: Bell, translationKey: 'tool_reminders', color: 'text-teal-400', bgColor: 'bg-teal-500/10' },
];

export const ToolsView`;

content = content.replace('const TOOLS_CONFIG: ToolDefinition[] = [\n\nexport const ToolsView', replacement);

fs.writeFileSync(toolsViewPath, content, 'utf-8');
console.log("Restored ToolsView.tsx array");
