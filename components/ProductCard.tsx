import React from 'react';
import { Heart,ChevronRight,ExternalLink } from 'lucide-react';
import type { Product } from '../types';
import { productAppearance } from './products/catalogAppearance';
import { PRODUCT_CATEGORIES,productIntent,productLink } from '../services/productCatalog';

export const ProductCard: React.FC<{ product: Product; saved: boolean; disabled?: boolean; onSave: () => void; onOpen: () => void }> = ({ product, saved, disabled, onSave, onOpen }) => {
 const link = productLink(product), appearance = productAppearance(product.category);
 return <article className="rounded-3xl border border-white/10 bg-slate-900/50 p-4 space-y-3">
  <div className="flex items-start gap-2">
   <button type="button" onClick={onOpen} aria-label={'Ver detalles de ' + product.name} className="flex-1 min-w-0 text-left">
    <span className={"inline-flex rounded-full border px-2 py-1 text-[10px] uppercase tracking-[.1em] mb-2 "+appearance.badge}>{PRODUCT_CATEGORIES[product.category] ?? product.category}</span>
    <h3 className="text-lg leading-snug text-orange-50 font-medium">{product.name}</h3>
   </button>
   <button type="button" disabled={disabled} aria-pressed={saved} aria-label={(saved ? 'Quitar de guardados: ' : 'Guardar producto: ') + product.name} onClick={onSave} className="shrink-0 w-11 h-11 grid place-items-center rounded-full text-orange-100/80 disabled:opacity-40"><Heart size={19} fill={saved ? 'currentColor' : 'none'} /></button>
  </div>
  <p className="text-sm text-slate-300 leading-relaxed">{productIntent(product)}</p>
  <div className="flex items-center justify-between gap-3 pt-1">
   <button type="button" onClick={onOpen} className={"min-h-11 flex gap-1 items-center text-xs "+appearance.accent}>Ver detalles<ChevronRight size={14} /></button>
   {link ? <a href={link.href} target="_blank" rel="sponsored noopener noreferrer" aria-label={link.label + ': ' + product.name} className="min-h-11 rounded-full bg-orange-100 px-4 py-2 text-sm text-slate-950 font-medium flex items-center justify-center gap-2"><span>{link.label}</span><ExternalLink size={14} className="shrink-0" /></a> : <p className="text-xs text-slate-400">Enlace no disponible</p>}
  </div>
 </article>;
};
