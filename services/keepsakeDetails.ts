export const KEEPSAKE_PHRASES = [
    { id: 'nanas', label: 'Estas nanas', text: 'No recordarás estas nanas. Yo recordaré toda la vida cómo te abrazaba.' },
    { id: 'brazos', label: 'En mis brazos', text: 'Un día ya no cabrás en mis brazos. Pero siempre cabrás en mi abrazo.' },
    { id: 'querer', label: 'Aprender a querer', text: 'Mientras tú aprendías a dormir, yo aprendía cuánto se puede querer.' },
    { id: 'mundo', label: 'Mi mundo', text: 'Yo te enseñaré el mundo. Tú me has enseñado lo que significa tenerlo todo.' },
    { id: 'instante', label: 'Este instante', text: 'Si pudiera guardar un instante para siempre, sería este: tú, cerquita de mí.' },
] as const;

// Conventional tropical date ranges, for a decorative keepsake, not an astronomical chart.
// https://www.astrogit.com/blog/zodiac-sign-dates (traditional calendar dates).
const SIGNS = [
    { from: 120, name: 'Acuario', element: 'Aire', wish: 'Que nunca te falte cielo para soñar.' },
    { from: 219, name: 'Piscis', element: 'Agua', wish: 'Que siempre encuentres un abrazo donde volver.' },
    { from: 321, name: 'Aries', element: 'Fuego', wish: 'Que la vida cuide esa luz que traes contigo.' },
    { from: 420, name: 'Tauro', element: 'Tierra', wish: 'Que tus raíces sean amor y tus días, descubrimientos.' },
    { from: 521, name: 'Géminis', element: 'Aire', wish: 'Que el mundo nunca deje de sorprenderte.' },
    { from: 621, name: 'Cáncer', element: 'Agua', wish: 'Que siempre sepas que aquí está tu hogar.' },
    { from: 723, name: 'Leo', element: 'Fuego', wish: 'Que tu luz encuentre mil maneras de brillar.' },
    { from: 823, name: 'Virgo', element: 'Tierra', wish: 'Que encuentres belleza en las cosas pequeñas.' },
    { from: 923, name: 'Libra', element: 'Aire', wish: 'Que la vida te regale tanta ternura como traes.' },
    { from: 1023, name: 'Escorpio', element: 'Agua', wish: 'Que todo lo que sientas encuentre un abrazo.' },
    { from: 1122, name: 'Sagitario', element: 'Fuego', wish: 'Que cada paso te acerque a algo que ames.' },
    { from: 1222, name: 'Capricornio', element: 'Tierra', wish: 'Que crezcas a tu ritmo, con amor en cada paso.' },
] as const;

export function babyZodiac(timestamp: number) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return null;
    const day = (date.getMonth() + 1) * 100 + date.getDate();
    return [...SIGNS].reverse().find(sign => day >= sign.from) ?? SIGNS[11];
}

/** Keep every character, including a long unbroken name or a pasted dedication. */
export function wrapKeepsakeText(value: string, limit = 36): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of value.trim().split(/\s+/u).filter(Boolean)) {
        if (line && Array.from(`${line} ${word}`).length > limit) { lines.push(line); line = ''; }
        const characters = Array.from(word);
        while (characters.length > limit) {
            if (line) { lines.push(line); line = ''; }
            lines.push(characters.splice(0, limit).join(''));
        }
        const rest = characters.join('');
        if (rest) line = line ? `${line} ${rest}` : rest;
    }
    if (line) lines.push(line);
    return lines;
}
