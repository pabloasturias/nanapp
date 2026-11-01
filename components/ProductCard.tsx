import React from 'react';
import { Heart,ChevronRight,ExternalLink } from 'lucide-react';
import type { Product } from '../types';
import { PRODUCT_CATEGORIES,productIntent,productLink } from '../services/productCatalog';
import { CatalogArtwork } from './products/CatalogArtwork';
export const ProductCard:React.FC<{product:Product;saved:boolean;disabled?:boolean;onSave:()=>void;onOpen:()=>void}>=({product,saved,disabled,onSave,onOpen})=>{
 const link=productLink(product);
 return <article className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900 flex flex-col">
  <div className="relative"><button type="button" aria-label={'Ver detalles de '+product.name} onClick={onOpen} className="w-full block"><CatalogArtwork category={product.category}/></button><button type="button" disabled={disabled} aria-pressed={saved} aria-label={(saved?'Quitar de guardados: ':'Guardar producto: ')+product.name} onClick={onSave} className="absolute top-2 right-2 w-11 h-11 grid place-items-center rounded-full bg-slate-950/65 text-orange-100 border border-white/10 disabled:opacity-40"><Heart size={18} fill={saved?'currentColor':'none'}/></button></div>
  <div className="p-4 flex flex-col flex-1 gap-3"><p className="text-[10px] text-orange-100/65 uppercase tracking-[.13em]">{PRODUCT_CATEGORIES[product.category]??product.category}</p><button type="button" onClick={onOpen} className="text-left text-base leading-snug text-orange-50 font-medium">{product.name}</button><p className="text-sm text-slate-400 leading-relaxed flex-1">{productIntent(product)}</p><button type="button" onClick={onOpen} className="flex gap-1 items-center text-xs text-slate-300 py-2">Qué mirar antes de elegir<ChevronRight size={14}/></button>{link?<a href={link.href} target="_blank" rel="sponsored noopener noreferrer" aria-label={link.label+': '+product.name} className="app-button-primary w-full text-sm flex items-center justify-center gap-2"><span className="min-w-0">{link.label}</span><ExternalLink size={14} className="shrink-0"/></a>:<p className="text-xs text-slate-400">Enlace no disponible</p>}</div>
 </article>;
};
