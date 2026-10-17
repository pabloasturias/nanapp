import React from 'react';

/** A steady wash of light: no random particles or perpetual motion during listening. */
export const Visualizer: React.FC<{isActive:boolean;type:'calm'|'pulse'}> = ({isActive}) => <div aria-hidden="true"
    className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${isActive?'opacity-100':'opacity-30'}`}
    style={{background:'radial-gradient(ellipse at 85% 15%, rgba(177,148,106,.09), transparent 55%), radial-gradient(ellipse at 15% 85%, rgba(95,117,150,.08), transparent 60%)'}}/>;
