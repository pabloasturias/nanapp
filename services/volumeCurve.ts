// Matches the +8 dB offline masters. The lower 40% retains its previous output;
// the upper range opens progressively to the new maximum on both players.
export const MASTER_GAIN_DB = 8;
export const MASTER_GAIN = 10 ** (MASTER_GAIN_DB / 20);
const QUIET_RANGE = .4;
export function playbackVolume(value:number):number {
    if(!Number.isFinite(value))return 0;
    const position=Math.max(0,Math.min(1,value));
    if(position<=QUIET_RANGE)return position/MASTER_GAIN;
    return Math.min(1,QUIET_RANGE/MASTER_GAIN*(MASTER_GAIN/QUIET_RANGE)**((position-QUIET_RANGE)/(1-QUIET_RANGE)));
}
