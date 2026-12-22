/** Missing and old days do not describe the caregiver's present state. */
export function recentMoodEntries<T extends {timestamp:number;score:number}>(logs:readonly T[],now=Date.now()):T[]{
    return logs.filter(log=>Number.isFinite(log.timestamp)&&log.timestamp>=now-7*86400000&&log.timestamp<=now).sort((a,b)=>a.timestamp-b.timestamp);
}
