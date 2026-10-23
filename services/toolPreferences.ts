import type { ToolId } from '../components/tools/types';

export const ALL_TOOL_IDS: ToolId[] = ['baby_story','growth','milestones','first_words','teething','breastfeeding','bottle','pumping','diapers','sleep','solids','routines','meds','medical_agenda','vaccines','pediatrician_notes','head_position','reminders','endocrine_info','mama'];
export const TOOL_SETUP_VERSION = '3';

export function readToolPreferences(saved: string | null, version: string | null): {active: ToolId[];unavailable:boolean} {
    try {
        const parsed=saved===null?null:JSON.parse(saved);
        if(parsed!==null&&(!Array.isArray(parsed)||parsed.some(id=>typeof id!=='string')))throw new Error('Invalid tool list');
        // One-time opt-in of the complete library requested for this release.
        return {active:version!==TOOL_SETUP_VERSION||parsed===null?[...ALL_TOOL_IDS]:ALL_TOOL_IDS.filter(id=>parsed.includes(id)),unavailable:false};
    }catch{return {active:[...ALL_TOOL_IDS],unavailable:true};}
}
