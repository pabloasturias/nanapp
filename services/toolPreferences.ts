import type { ToolId } from '../components/tools/types';

export const ALL_TOOL_IDS: ToolId[] = ['baby_story','growth','milestones','first_words','teething','breastfeeding','bottle','pumping','diapers','sleep','solids','routines','reminders','mama'];
// Keep setup version: previous preferences are filtered, never reset unnecessarily.
export const TOOL_SETUP_VERSION = '3';
export const isAvailableTool = (id: unknown): id is ToolId => typeof id === 'string' && ALL_TOOL_IDS.includes(id as ToolId);

export function readToolPreferences(saved: string | null, version: string | null): {active: ToolId[];unavailable:boolean} {
    try {
        const parsed=saved===null?null:JSON.parse(saved);
        if(parsed!==null&&(!Array.isArray(parsed)||parsed.some(id=>typeof id!=='string')))throw new Error('Invalid tool list');
        // One-time opt-in of the complete library requested for this release.
        return {active:version!==TOOL_SETUP_VERSION||parsed===null?[...ALL_TOOL_IDS]:ALL_TOOL_IDS.filter(id=>parsed.includes(id)),unavailable:false};
    }catch{return {active:[...ALL_TOOL_IDS],unavailable:true};}
}
