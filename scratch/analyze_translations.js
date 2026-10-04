const fs = require('fs');
const path = require('path');

const filePath = 'c:/Users/Pablo/Desktop/nanapp/services/translations.ts';
const content = fs.readFileSync(filePath, 'utf-8');

// A simple parser to extract keys for each language block
// translations.ts has structure:
// export const translations = {
//   es: {
//     key: "value",
//     ...
//   },
//   en: {
//     ...
//   }
// }

// Let's parse this content by extracting es, en, fr, de, it, pt blocks.
const langs = ['es', 'en', 'fr', 'de', 'it', 'pt'];
const blocks = {};

// We can find the blocks by looking for `  lang: {` to the next block or end
for (let i = 0; i < langs.length; i++) {
    const lang = langs[i];
    const startIndex = content.indexOf(`  ${lang}: {`);
    let endIndex = content.length;
    if (i < langs.length - 1) {
        const nextLang = langs[i + 1];
        endIndex = content.indexOf(`  ${nextLang}: {`);
    } else {
        endIndex = content.lastIndexOf('};');
    }
    blocks[lang] = content.slice(startIndex, endIndex);
}

const keyMap = {};
langs.forEach(lang => {
    keyMap[lang] = new Set();
    const lines = blocks[lang].split('\n');
    lines.forEach(line => {
        // match key: "value" or key: 'value' or key: `value`
        // also handling multi-line strings or other syntax
        const match = line.match(/^\s*([a-zA-Z0-9_-]+)\s*:/);
        if (match) {
            const key = match[1];
            if (key !== 'es' && key !== 'en' && key !== 'fr' && key !== 'de' && key !== 'it' && key !== 'pt') {
                keyMap[lang].add(key);
            }
        }
    });
});

// All unique keys
const allKeys = new Set();
langs.forEach(lang => {
    keyMap[lang].forEach(key => allKeys.add(key));
});

console.log('Total unique keys:', allKeys.size);
langs.forEach(lang => {
    console.log(`Language ${lang} has ${keyMap[lang].size} keys`);
});

const missingKeys = {};
langs.forEach(lang => {
    missingKeys[lang] = [];
    allKeys.forEach(key => {
        if (!keyMap[lang].has(key)) {
            missingKeys[lang].push(key);
        }
    });
});

// Let's also parse the hardcoded strings we gathered manually or can scan.
// We will write the results to scratch/checker_findings.json
const findings = {
    missing_keys: {},
    hardcoded_strings: [
        {
            file: "components/ErrorBoundary.tsx",
            line: 35,
            suggested_key: "error_critical",
            value: "Error Crítico"
        },
        {
            file: "components/ErrorBoundary.tsx",
            line: 37,
            suggested_key: "technical_problem_desc",
            value: "Estamos experimentando un problema técnico."
        },
        {
            file: "components/ErrorBoundary.tsx",
            line: 40,
            suggested_key: "technical_problem_wait",
            value: "Por favor, espera un momento mientras nuestro equipo lo soluciona."
        },
        {
            file: "components/ErrorBoundary.tsx",
            line: 53,
            suggested_key: "retry_btn",
            value: "Reintentar"
        },
        {
            file: "components/InfoModal.tsx",
            line: 71,
            suggested_key: "sleep_science_title",
            value: "Ciencia del Sueño"
        },
        {
            file: "components/InfoModal.tsx",
            line: 72,
            suggested_key: "sleep_science_subtitle",
            value: "Métodos probados"
        },
        {
            file: "components/InfoModal.tsx",
            line: 94,
            suggested_key: "sleep_science_womb_desc",
            value: "El útero es ruidoso (aprox. 90dB). El silencio asusta a los recién nacidos. El ruido blanco imita ese confort sonoro familiar y enmascara ruidos bruscos."
        },
        {
            file: "components/InfoModal.tsx",
            line: 102,
            suggested_key: "other_relaxation_techniques",
            value: "Otras Técnicas de Relajación"
        },
        {
            file: "components/InfoModal.tsx",
            line: 110,
            suggested_key: "swaddle_desc_detail",
            value: "Envolver al bebé firmemente (pero con espacio para caderas) evita que el Reflejo de Moro (sobresalto involuntario) lo despierte, recreando la contención del útero."
        },
        {
            file: "components/InfoModal.tsx",
            line: 119,
            suggested_key: "ergo_wearing_title",
            value: "Porteo Ergonómico"
        },
        {
            file: "components/InfoModal.tsx",
            line: 121,
            suggested_key: "skin_to_skin_desc",
            value: "El contacto piel con piel regula la temperatura y el ritmo cardíaco del bebé. El movimiento al caminar lo mece naturalmente, calmando el llanto en minutos."
        },
        {
            file: "components/NightCompanion.tsx",
            line: 77,
            suggested_key: "caregiver_father",
            value: "Papá"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 77,
            suggested_key: "caregiver_mother",
            value: "Mamá"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 89,
            suggested_key: "bottle_logged_success",
            value: "Biberón registrado ✓"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 138,
            suggested_key: "night_label",
            value: "Noche"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 189,
            suggested_key: "log_bottle_btn",
            value: "Registrar Biberón"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 205,
            suggested_key: "playing_pause_btn",
            value: "Sonando · Pausar"
        },
        {
            file: "components/NightCompanion.tsx",
            line: 205,
            suggested_key: "play_white_noise_btn",
            value: "Poner ruido blanco"
        },
        ...[
            "Lo estás haciendo bien. Aunque no lo parezca.",
            "El sueño volverá. Esta etapa, no.",
            "No tienes que hacerlo perfecto. Solo estar aquí. Y aquí estás.",
            "Lo que haces a las {hora} nadie lo verá. Pero {nombre} lo lleva contigo.",
            "El agotamiento es real. El amor también.",
            "No existe un manual. Tú lo estás escribiendo.",
            "Los días son largos. Los años son cortos. Este momento es único.",
            "Respira. Ya está aquí. Ya está a salvo.",
            "Mañana no recordarás a qué hora fue esto. Pero {nombre} lleva este cuidado contigo.",
            "Las mejores personas que cuidan bebés son las que se preguntan si lo hacen bien.",
            "A veces el mejor plan es simplemente llegar a mañana. Y llegarás.",
            "Esta noche también pasará. Ya has pasado {noches} antes.",
            "El silencio de la noche tiene su propia magia. Estáis solos los dos.",
            "No se necesita ser perfecto para esto. Solo constante. Y tú lo eres.",
            "Estás construyendo el recuerdo más importante de su vida sin saberlo.",
            "{nombre} no sabrá cómo fue esta noche. Solo sabrá que siempre estuviste.",
            "La oscuridad y el cansancio no duran. El vínculo que estás construyendo, sí.",
            "No hace falta hacer nada especial. Ya lo estás haciendo.",
            "Esta pequeña persona confía en ti completamente. Eso no se consigue con perfección.",
            "Quizás mañana sea mejor. Si no, también pasará.",
            "Cada vez que te levantas, le estás enseñando algo sin saberlo.",
            "El amor no descansa. Tú tampoco. Eso dice todo.",
            "Este momento, aunque parezca interminable, ya está pasando.",
            "No estás solo/a en esto. Aunque lo parezca."
        ].map((str, idx) => ({
            file: "components/NightCompanion.tsx",
            line: 12 + idx,
            suggested_key: `companion_msg_${idx + 1}`,
            value: str
        })),
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 185,
            suggested_key: "agenda_add_title_placeholder",
            value: "Añade un título"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 234,
            suggested_key: "baby_label",
            value: "Bebé:"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 288,
            suggested_key: "delete_event_confirm",
            value: "¿Borrar este evento?"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 319,
            suggested_key: "agenda_prep_visit_title",
            value: "Preparación para la visita"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 323,
            suggested_key: "agenda_prep_feeding_notes",
            value: "Anotar dudas sobre alimentación"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 325,
            suggested_key: "agenda_prep_sleep_changes",
            value: "Apuntar cambios en el sueño"
        },
        {
            file: "components/tools/AgendaWidget.tsx",
            line: 343,
            suggested_key: "add_to_calendar_btn",
            value: "Añadir al Calendario"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 31,
            suggested_key: "bottle_type_formula",
            value: "Fórmula"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 31,
            suggested_key: "bottle_type_breastmilk",
            value: "Materna"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 31,
            suggested_key: "bottle_type_mix",
            value: "Mezcla"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 108,
            suggested_key: "monthly_analysis",
            value: "Análisis Mensual"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 171,
            suggested_key: "bottle_temp_guide_desc",
            value: "La temperatura ideal son 37°C. Prueba siempre unas gotas en tu muñeca antes de dárselo."
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 193,
            suggested_key: "unit_ml_per_day",
            value: "ml/día"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 206,
            suggested_key: "optimal_status",
            value: "Óptimo"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 222,
            suggested_key: "bottle_monthly_under_avg",
            value: "Tu bebé está tomando algo menos de lo recomendado para su edad. Consulta si te preocupa."
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 223,
            suggested_key: "bottle_monthly_over_avg",
            value: "Está tomando por encima de la media. ¡Tiene hambre de crecer!"
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 224,
            suggested_key: "bottle_monthly_optimal",
            value: "Se mantiene en el rango óptimo de alimentación."
        },
        {
            file: "components/tools/BottleWidget.tsx",
            line: 232,
            suggested_key: "volume_history",
            value: "Histórico de Volumen"
        },
        {
            file: "components/tools/BreastfeedingWidget.tsx",
            line: 182,
            suggested_key: "breastfeeding_delete_confirm",
            value: "¿Estás seguro de que quieres borrar esta toma?"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 8,
            suggested_key: "diaper_color_brown",
            value: "Marrón"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 16,
            suggested_key: "diaper_texture_liquid",
            value: "Líquida"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 17,
            suggested_key: "diaper_texture_soft",
            value: "Pastosa"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 40,
            suggested_key: "diaper_type_wet",
            value: "Pí"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 55,
            suggested_key: "hydration_alert_badge",
            value: "¡Beber!"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 98,
            suggested_key: "diaper_delete_confirm",
            value: "¿Seguro que quieres borrar este registro?"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 111,
            suggested_key: "new_diaper_title",
            value: "Nuevo Pañal"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 115,
            suggested_key: "quick_log_subtitle",
            value: "Registro Rápido (Un Solo Toque)"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 121,
            suggested_key: "quick_wet_btn",
            value: "💦 Pí Rápido"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 127,
            suggested_key: "quick_dirty_btn",
            value: "💩 Caca Rápida"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 242,
            suggested_key: "hydration_alert_title",
            value: "Alerta de Hidratación"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 243,
            suggested_key: "hydration_alert_desc_template",
            value: "Han pasado {hours}h sin un pañal húmedo. Asegúrate de que el bebé esté tomando suficiente líquido."
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 266,
            suggested_key: "wet_today_label",
            value: "Pí Hoy"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 292,
            suggested_key: "no_diapers_logged",
            value: "Sin cambios de pañal aún"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 293,
            suggested_key: "baby_clean_desc",
            value: "El bebé está limpio por ahora"
        },
        {
            file: "components/tools/DiaperWidget.tsx",
            line: 304,
            suggested_key: "diaper_type_mixed",
            value: "Ambos"
        },
        {
            file: "components/tools/FirstWordsWidget.tsx",
            line: 121,
            suggested_key: "how_it_says",
            value: "Cómo lo dice"
        },
        {
            file: "components/tools/FirstWordsWidget.tsx",
            line: 185,
            suggested_key: "no_words_recorded",
            value: "Aún no hay palabras registradas."
        },
        {
            file: "components/tools/FirstWordsWidget.tsx",
            line: 186,
            suggested_key: "record_first_word_prompt",
            value: "¡Apunta la primera!"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 76,
            suggested_key: "growth_welcome_title",
            value: "¡Bienvenido!"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 77,
            suggested_key: "growth_welcome_desc",
            value: "Para comenzar a registrar el crecimiento, crea el perfil de tu bebé."
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 107,
            suggested_key: "baby_gender_boy",
            value: "Niño"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 113,
            suggested_key: "baby_gender_girl",
            value: "Niña"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 223,
            suggested_key: "head_circumference_tab",
            value: "Perímetro"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 284,
            suggested_key: "head_circumference_unit",
            value: "Perím. (cm)"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 313,
            suggested_key: "growth_chart_height",
            value: "Altura (cm)"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 313,
            suggested_key: "growth_chart_head",
            value: "Perímetro Craneal (cm)"
        },
        {
            file: "components/tools/GrowthWidget.tsx",
            line: 336,
            suggested_key: "no_growth_records",
            value: "No hay registros aún"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 133,
            suggested_key: "day_label",
            value: "Día"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 133,
            suggested_key: "night_label",
            value: "Noche"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 133,
            suggested_key: "total_label",
            value: "Total"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 232,
            suggested_key: "log_current_position_btn",
            value: "Registrar Posición Actual"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 263,
            suggested_key: "last_record_label",
            value: "Último registro:"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 278,
            suggested_key: "plagiocephaly_prevention_title",
            value: "Prevención: Plagiocefalia"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 283,
            suggested_key: "plagiocephaly_warning_desc",
            value: "Lo más importante: En el primer mes, el bebé no puede mover mucho el cuello. Es tu responsabilidad alternar su posición para evitar que la cabeza se aplane."
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 292,
            suggested_key: "tummy_time_plagio_desc",
            value: "¡Tummy Time! El tiempo boca abajo fortalece el cuello y libera la presión de la parte posterior de la cabeza."
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 296,
            suggested_key: "prevention_tips_title",
            value: "Consejos de Prevención:"
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 298,
            suggested_key: "plagiocephaly_tip_1",
            value: "Si notas que tu bebé tiene una preferencia fuerte por un lado, consulta con tu pediatra."
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 299,
            suggested_key: "plagiocephaly_tip_2",
            value: "Cambia la orientación del bebé en la cuna para que mire hacia estímulos diferentes y gire el cuello de forma natural."
        },
        {
            file: "components/tools/HeadPositionWidget.tsx",
            line: 300,
            suggested_key: "plagiocephaly_tip_3",
            value: "Evita que pase muchas horas en sillas de coche o hamacas cuando no está viajando."
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 47,
            suggested_key: "mama_water_goal_progress",
            value: "ml · {pct}% del objetivo"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 100,
            suggested_key: "mama_mood_label",
            value: "Ánimo"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 113,
            suggested_key: "mama_corner_title",
            value: "Rincón de Mamá"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 114,
            suggested_key: "mama_wellbeing_subtitle",
            value: "Tu bienestar también importa"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 165,
            suggested_key: "mama_water_goal_completed",
            value: "¡Objetivo cumplido hoy!"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 171,
            suggested_key: "add_btn",
            value: "Añadir"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 210,
            suggested_key: "mama_mood_question",
            value: "¿Cómo te encuentras hoy? Sin juicios, solo para ti."
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 244,
            suggested_key: "mama_difficult_days_title",
            value: "💜 Llevas unos días difíciles"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 246,
            suggested_key: "mama_difficult_days_desc",
            value: "Muchas mamás sienten lo mismo. No estás sola. Habla con tu matrona o médico si lo necesitas."
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 254,
            suggested_key: "last_7_days_label",
            value: "Últimos 7 días"
        },
        {
            file: "components/tools/MamaWidget.tsx",
            line: 274,
            suggested_key: "mama_rest_instruction",
            value: "Registra cuánto has descansado (contando también las siestas)."
        },
        {
            file: "components/tools/MedsWidget.tsx",
            line: 107,
            suggested_key: "meds_dose_by_weight",
            value: "Según peso"
        },
        {
            file: "components/tools/MedsWidget.tsx",
            line: 355,
            suggested_key: "meds_evolution_48h",
            value: "Evolución (Últimas 48h)"
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 35,
            suggested_key: "notes_type_symptom",
            value: "Síntoma"
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 36,
            suggested_key: "notes_type_instruction",
            value: "Instrucción"
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 76,
            suggested_key: "notes_title_optional_placeholder",
            value: "Título (Opcional)"
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 101,
            suggested_key: "notes_content_placeholder",
            value: "Escribe aquí los apuntes del pediatra..."
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 145,
            suggested_key: "notes_untitled",
            value: "Sin título"
        },
        {
            file: "components/tools/NotesWidget.tsx",
            line: 161,
            suggested_key: "delete_note_confirm",
            value: "¿Eliminar esta nota?"
        },
        {
            file: "components/tools/PumpingWidget.tsx",
            line: 203,
            suggested_key: "period_7_days_label",
            value: "7 Días"
        },
        {
            file: "components/tools/PumpingWidget.tsx",
            line: 225,
            suggested_key: "pumping_evolution_10_days",
            value: "Evolución (10 días)"
        },
        {
            file: "components/tools/RemindersWidget.tsx",
            line: 77,
            suggested_key: "reminder_notification_body",
            value: "¡Es hora! Entra a la app para registrarlo."
        },
        {
            file: "components/tools/RemindersWidget.tsx",
            line: 116,
            suggested_key: "reminder_type_feed",
            value: "Toma / Biberón"
        },
        {
            file: "components/tools/RemindersWidget.tsx",
            line: 119,
            suggested_key: "reminder_type_med",
            value: "Toma/Medicación"
        },
        {
            file: "components/tools/RemindersWidget.tsx",
            line: 141,
            suggested_key: "reminder_timer_label",
            value: "Suena en ${r.value}h"
        },
        {
            file: "components/tools/RemindersWidget.tsx",
            line: 141,
            suggested_key: "reminder_daily_label",
            value: "Todos los días"
        },
        {
            file: "components/tools/RoutineWidget.tsx",
            line: 144,
            suggested_key: "routine_block_placeholder",
            value: "Ej: Baño, Siesta..."
        },
        {
            file: "components/tools/RoutineWidget.tsx",
            line: 171,
            suggested_key: "routine_add_block_btn",
            value: "Añadir Bloque"
        },
        {
            file: "components/tools/RoutineWidget.tsx",
            line: 184,
            suggested_key: "routine_welcome_desc",
            value: "Configura tu día ideal."
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 102,
            suggested_key: "add_sleep_manual_title",
            value: "Añadir Sueño Manual"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 117,
            suggested_key: "sleep_start_label",
            value: "Inicio del sueño"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 127,
            suggested_key: "sleep_end_label",
            value: "Fin del sueño"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 159,
            suggested_key: "wake_reason_hunger",
            value: "Hambre"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 160,
            suggested_key: "wake_reason_diaper",
            value: "Pañal"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 163,
            suggested_key: "wake_reason_unknown",
            value: "NS/NC"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 221,
            suggested_key: "sleep_delete_confirm",
            value: "¿Seguro que quieres borrar este registro de sueño?"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 233,
            suggested_key: "sleep_label",
            value: "Sueño"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 286,
            suggested_key: "add_past_sleep_btn",
            value: "Añadir Pasado"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 322,
            suggested_key: "why_woke_up_question",
            value: "¿Por qué se despertó?"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 323,
            suggested_key: "why_woke_up_desc",
            value: "Esto ayuda a entender sus patrones de sueño"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 351,
            suggested_key: "sleep_timeline_label",
            value: "Cronología"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 366,
            suggested_key: "sleep_trend_7_days",
            value: "Tendencia (7 Días)"
        },
        {
            file: "components/tools/SleepWidget.tsx",
            line: 414,
            suggested_key: "no_sleep_records",
            value: "Sin registros de sueño"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 11,
            suggested_key: "solid_allergen_dairy",
            value: "Lácteos"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 102,
            suggested_key: "allergens_tracker_title",
            value: "Rastreador de Alérgenos"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 185,
            suggested_key: "allergen_reaction_label",
            value: "Reacción"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 188,
            suggested_key: "allergen_reaction_loved",
            value: "Le encantó"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 190,
            suggested_key: "allergen_reaction_rejected",
            value: "Lo rechazó"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 191,
            suggested_key: "allergen_reaction_allergic",
            value: "Reacción Alérgica"
        },
        {
            file: "components/tools/SolidsWidget.tsx",
            line: 214,
            suggested_key: "allergen_details_placeholder",
            value: "Cantidad, preparación..."
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 297,
            suggested_key: "baby_label",
            value: "Bebé:"
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 351,
            suggested_key: "jaw_label",
            value: "Mandíbula"
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 400,
            suggested_key: "jaw_upper",
            value: "Superior"
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 400,
            suggested_key: "jaw_lower",
            value: "Inferior"
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 400,
            suggested_key: "side_left",
            value: "Izquierda"
        },
        {
            file: "components/tools/TeethingWidget.tsx",
            line: 400,
            suggested_key: "side_right",
            value: "Derecha"
        },
        {
            file: "components/tools/VaccinesWidget.tsx",
            line: 62,
            suggested_key: "next_vaccine_abbreviation",
            value: "Próx:"
        },
        {
            file: "components/tools/VaccinesWidget.tsx",
            line: 130,
            suggested_key: "baby_label",
            value: "Bebé:"
        },
        {
            file: "components/tools/VaccinesWidget.tsx",
            line: 175,
            suggested_key: "vaccine_administration_date",
            value: "Fecha de administración"
        },
        {
            file: "components/tools/VaccinesWidget.tsx",
            line: 259,
            suggested_key: "vaccine_delete_confirm",
            value: "¿Eliminar registro?"
        },
        {
            file: "components/SleepView.tsx",
            line: 172,
            suggested_key: "soothing_techniques_title",
            value: "Técnicas de consuelo"
        },
        {
            file: "components/StatsView.tsx",
            line: 115,
            suggested_key: "bottle_label",
            value: "Biberón"
        },
        {
            file: "components/StatsView.tsx",
            line: 129,
            suggested_key: "sounds_and_relaxation_title",
            value: "Sonidos y Relajación"
        },
        {
            file: "components/ToolsView.tsx",
            line: 131,
            suggested_key: "coming_soon_label",
            value: "Próximamente..."
        },
        {
            file: "App.tsx",
            line: 70,
            suggested_key: "notification_permission_required",
            value: "Permiso de notificaciones necesario para el reproductor"
        },
        {
            file: "App.tsx",
            line: 360,
            suggested_key: "no_active_sounds",
            value: "No hay sonidos activos"
        },
        {
            file: "App.tsx",
            line: 365,
            suggested_key: "manage_sounds_btn",
            value: "Gestionar Sonidos"
        },
        {
            file: "App.tsx",
            line: 432,
            suggested_key: "app_critical_error_title",
            value: "Error crítico de la App"
        },
        {
            file: "components/LegalModal.tsx",
            line: 73,
            suggested_key: "legal_disclaimer",
            value: "nanapp no se hace responsable del uso indebido de la aplicación. La supervisión parental es obligatoria en todo momento."
        },
        {
            file: "components/ReloadPrompt.tsx",
            line: 32,
            suggested_key: "app_offline_ready",
            value: "¡App lista offline!"
        },
        {
            file: "components/ReloadPrompt.tsx",
            line: 33,
            suggested_key: "app_offline_ready_desc",
            value: "Funciona sin internet."
        },
        {
            file: "components/ReloadPrompt.tsx",
            line: 37,
            suggested_key: "app_update_available",
            value: "Nueva versión disponible"
        },
        {
            file: "components/ReloadPrompt.tsx",
            line: 38,
            suggested_key: "app_update_available_desc",
            value: "Actualiza para ver el contenido nuevo."
        },
        {
            file: "components/ReloadPrompt.tsx",
            line: 50,
            suggested_key: "update_btn",
            value: "Actualizar"
        },
        {
            file: "components/QuickLogFAB.tsx",
            line: 38,
            suggested_key: "bottle_logged_success",
            value: "Biberón registrado ✓"
        },
        {
            file: "components/QuickLogFAB.tsx",
            line: 99,
            suggested_key: "bottle_label",
            value: "Biberón"
        }
    ]
};

findings.missing_keys = missingKeys;

fs.writeFileSync('c:/Users/Pablo/Desktop/nanapp/scratch/checker_findings.json', JSON.stringify(findings, null, 2), 'utf-8');
console.log('checker_findings.json written successfully.');
