import { SoundType } from '../types';

export function preferredSound(saved: string | null, visible: readonly string[]): SoundType {
    const valid = visible.filter((id): id is SoundType => Object.values(SoundType).includes(id as SoundType));
    return valid.find(id => id === saved) ?? valid[0] ?? SoundType.WHITE_NOISE;
}

export function adjacentSound(current: string | null, visible: readonly string[], direction: 1 | -1): SoundType {
    const valid = visible.filter((id): id is SoundType => Object.values(SoundType).includes(id as SoundType));
    if (!valid.length) return SoundType.WHITE_NOISE;
    const index = valid.findIndex(id => id === current);
    if (index < 0) return direction === 1 ? valid[0] : valid[valid.length - 1];
    return valid[(index + direction + valid.length) % valid.length];
}
