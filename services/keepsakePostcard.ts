import type { KeepsakeOptions } from './keepsake';
import { escapeXml } from './keepsake';
import { babyZodiac, wrapKeepsakeText } from './keepsakeDetails';
import { summarizeSounds } from './soundHistory';

export interface PostcardOptions extends KeepsakeOptions {
    layout: 'post' | 'story';
    showZodiac: boolean;
    showBirthDate: boolean;
    showListening: boolean;
    photo?: string;
    photoPosition?: number;
}

const text = (y: number, value: string, size: number, extra = '') => `<text x="540" y="${y}" text-anchor="middle" font-size="${size}" ${extra}>${escapeXml(value)}</text>`;
const star = (x: number, y: number, size: number) => `<path d="M${x} ${y-size}Q${x} ${y} ${x+size} ${y}Q${x} ${y} ${x} ${y+size}Q${x} ${y} ${x-size} ${y}Q${x} ${y} ${x} ${y-size}Z" fill="#ac926a"/>`;

export function postcardSvg(options: PostcardOptions): string {
    const story = options.layout === 'story';
    const height = story ? 1920 : 1350;
    const name = options.showName ? options.baby.name : 'Nuestro bebé';
    const zodiac = options.showZodiac ? babyZodiac(options.baby.birthDate) : null;
    const summary = summarizeSounds(options.sessions, options.baby.id, options.start, options.end);
    // Only the raster image produced locally by prepareKeepsakePhoto is embeddable.
    const photo = options.photo && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(options.photo) ? options.photo : '';
    const photoY = story ? 375 : 208, photoW = story ? 500 : 350, photoH = story ? 520 : 350;
    const photoX = (1080-photoW)/2;
    const heroY = story ? 641 : 380;
    const nameY = story ? 1024 : 687;
    const quoteY = story ? 1268 : 870;
    const footerY = story ? 1600 : 1139;
    const dedication = options.dedication.trim().slice(0, 120);
    const lines = wrapKeepsakeText(dedication, 35);
    const quoteLineHeight = Math.min(47, 142 / Math.max(1, lines.length - 1));
    const quoteSize = Math.min(39, quoteLineHeight * 0.83);
    const nameSize = Math.max(34, Math.min(100, 1200 / Math.max(1, Array.from(name).length)));
    const stars = [[197,263,9],[866,228,6],[820,537,12],[206,619,6],[306,185,4],[904,426,4]].map(([x,y,r])=>star(x,y+(story?225:0),r)).join('');
    const ornament = `<g fill="none" stroke="#c5b59c" stroke-width="1.5" opacity=".65">
        <path d="M79 ${height-185}Q170 ${height-255} 132 ${height-365}M122 ${height-280}Q72 ${height-298} 87 ${height-325}Q119 ${height-330} 130 ${height-302}M134 ${height-319}Q172 ${height-347} 180 ${height-319}Q174 ${height-292} 135 ${height-297}"/>
        <path d="M1001 205Q910 275 948 385M958 300Q1008 318 993 345Q961 350 950 322M946 339Q908 367 900 339Q906 312 945 317"/>
        </g>`;
    const hero = photo ? `<defs><clipPath id="portrait"><rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" rx="${photoW/2}"/></clipPath></defs>
        <rect x="${photoX-13}" y="${photoY-13}" width="${photoW+26}" height="${photoH+26}" rx="${photoW/2+13}" fill="none" stroke="#c4b194"/>
        <image href="${photo}" x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" preserveAspectRatio="xMid${options.photoPosition === 0 ? 'YMin' : options.photoPosition === 100 ? 'YMax' : 'YMid'} slice" clip-path="url(#portrait)"/>`
        : `<g transform="translate(540 ${heroY}) scale(${story ? 1.45 : 1})">
            <circle r="156" fill="#eee5d7"/><circle r="175" fill="none" stroke="#cfbfa6" stroke-width="1"/>
            <path d="M-220 72Q0 160 218 -80M-218 92Q0 176 223 -60" fill="none" stroke="#d9cbb7" stroke-width="1.2"/>
            <circle cx="-9" cy="-8" r="83" fill="#b89a6a"/><circle cx="22" cy="-36" r="76" fill="#eee5d7"/>
            ${star(89,27,14)}${star(60,-100,7)}${star(-96,89,8)}
            <path d="M-25 139Q0 121 25 139" fill="none" stroke="#b89a6a" stroke-width="1.5"/>
        </g>`;
    const favorite = summary.favorite ? options.soundName(summary.favorite) : '';
    const minutes = Math.round(summary.seconds / 60);
    const listening = options.showListening && summary.sessions ? `<path d="M264 ${footerY-64}H816" stroke="#d7c9b4"/>
        ${text(footerY-24,'LA BANDA SONORA DE ESTOS DÍAS',16,'letter-spacing="3" fill="#8a765a"')}
        ${text(footerY+19,favorite,Math.max(25,Math.min(38,1100/Math.max(1,favorite.length))),'font-family="Georgia,serif"')}
        ${text(footerY+53,`${minutes} ${minutes===1?'minuto':'minutos'} de nana · ${summary.sessions} ${summary.sessions===1?'sesión':'sesiones'}`,19,'fill="#81776f"')}
        ${text(footerY+82,`${new Date(options.start).toLocaleDateString('es-ES',{month:'short',year:'numeric'})} - ${new Date(options.end-1).toLocaleDateString('es-ES',{month:'short',year:'numeric'})}`,15,'fill="#81776f"')}`
        : `<path d="M470 ${footerY-18}Q495 ${footerY-43} 520 ${footerY-18}T570 ${footerY-18}T620 ${footerY-18}" stroke="#b69d78" stroke-width="2" fill="none"/>
        ${text(footerY+39,'Pequeños sonidos. Un amor inmenso.',25,'font-family="Georgia,serif" font-style="italic" fill="#8a765a"')}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}">
        <defs><pattern id="paper" width="13" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="5" r=".6" fill="#b6a58b" opacity=".16"/></pattern></defs>
        <rect width="1080" height="${height}" fill="#f8f3ec"/><rect width="1080" height="${height}" fill="url(#paper)"/>
        <rect x="49" y="49" width="982" height="${height-98}" rx="240" fill="none" stroke="#d9cbb7"/>
        ${ornament}${stars}
        <g font-family="Arial,sans-serif" fill="#30364e">
        ${text(story?210:107,'N A N A P P',20,'fill="#8a765a"')}
        ${text(story?259:153,'UN PEDACITO DE NUESTRA HISTORIA',15,'letter-spacing="3" fill="#8a765a"')}
        ${hero}
        ${text(nameY-95,'Las nanas de',27,'font-family="Georgia,serif" font-style="italic" fill="#8a765a"')}
        ${text(nameY,name,nameSize,`font-family="Georgia,serif" ${Array.from(name).length>22?'textLength="800" lengthAdjust="spacingAndGlyphs"':''}`)}
        ${options.showBirthDate ? text(nameY+39,`Desde que llegaste · ${new Date(options.baby.birthDate).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}`,18,'fill="#81776f"') : ''}
        ${zodiac ? `${text(nameY+83,`${zodiac.name.toLocaleUpperCase('es-ES')} · ${zodiac.element.toLocaleUpperCase('es-ES')}`,16,'letter-spacing="3" fill="#8a765a"')}
        ${text(nameY+113,zodiac.wish,19,'font-family="Georgia,serif" font-style="italic" fill="#8a765a"')}` : ''}
        ${dedication ? `${text(quoteY,'“',68,'font-family="Georgia,serif" fill="#b69d78"')}
        ${lines.map((line,index)=>text(quoteY+32+index*quoteLineHeight,line,quoteSize,`font-family="Georgia,serif" ${Array.from(line).length>30?'textLength="794" lengthAdjust="spacingAndGlyphs"':''}`)).join('')}` : ''}
        ${listening}
        ${text(story?1756:1271,'UNA NANA. TODO UN MUNDO.',15,'letter-spacing="3" fill="#8a765a"')}
        </g></svg>`;
}
