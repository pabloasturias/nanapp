import React from 'react';
import { motion } from 'framer-motion';

export const BrandLoader: React.FC = () => {
    return (
        <div className="fixed inset-0 z-[10000] bg-[#0B0F19] flex flex-col items-center justify-center overflow-hidden">
            <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="relative flex flex-col items-center"
            >
                {/* Logo Principal que coincide con el Splash */}
                <div className="w-32 h-32 mb-8 relative">
                    <img 
                        src="/app_logo.png" 
                        alt="Nanapp Logo" 
                        className="w-full h-full object-contain"
                    />
                    
                    {/* El efecto de dibujo (SVG Animado) que ya tenías en el CSS */}
                    <div className="absolute inset-0 -m-4">
                        <svg viewBox="0 0 100 100" className="w-[125%] h-[125%]">
                            <path
                                d="M50 10 C 20 10, 10 40, 10 50 C 10 70, 30 90, 50 90 C 70 90, 90 70, 90 50 C 90 40, 80 10, 50 10"
                                className="baby-icon-path draw-outline"
                            />
                        </svg>
                    </div>
                </div>

                {/* Texto de carga elegante */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                    className="flex flex-col items-center"
                >
                    <h2 className="text-2xl font-bold text-orange-50 tracking-[0.2em] uppercase font-['Outfit'] mb-1">
                        nanapp
                    </h2>
                    <div className="h-[1px] w-12 bg-gradient-to-r from-transparent via-orange-300/50 to-transparent" />
                </motion.div>
            </motion.div>
        </div>
    );
};
