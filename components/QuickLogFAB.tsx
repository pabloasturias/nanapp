import React from 'react';
import { GlassWater, Plus } from 'lucide-react';

// The shortcut opens the same form as the tool, so a tap never creates a default feeding.
export const QuickLogFAB: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
    <button type="button" onClick={onOpen} aria-label="Registrar un biberón"
        style={{bottom:'calc(6rem + env(safe-area-inset-bottom, 0px) + var(--nanapp-player-space, 0px))'}}
        className="fixed right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-2xl bg-orange-100 text-slate-950 font-semibold shadow-xl">
        <Plus size={18} /><GlassWater size={18} /><span>Biberón</span>
    </button>
);
