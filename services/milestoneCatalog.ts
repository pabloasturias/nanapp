export const FAMILY_MEMORY_IDS=['earrings','first_trip','favorite_toy'];
import type { MilestoneLog } from '../components/tools/types';

export const MILESTONE_OPTIONS = [
  {
    "id": "smile",
    "label": "Sonrisa Social"
  },
  {
    "id": "head_up",
    "label": "Sostiene la cabeza firme"
  },
  {
    "id": "roll",
    "label": "Se da la vuelta (boca abajo a arriba)"
  },
  {
    "id": "sit",
    "label": "Se mantiene sentado sin apoyo"
  },
  {
    "id": "crawl",
    "label": "Gatea"
  },
  {
    "id": "stand",
    "label": "Se pone de pie agarrándose"
  },
  {
    "id": "walk",
    "label": "Camina solo"
  },
  {
    "id": "first_word",
    "label": "Primera palabra con sentido"
  },
  {
    "id": "eye_contact",
    "label": "Mantiene contacto visual"
  },
  {
    "id": "sounds",
    "label": "Emite sonidos guturales"
  },
  {
    "id": "lift_head_prone",
    "label": "Levanta cabeza boca abajo"
  },
  {
    "id": "track_object",
    "label": "Sigue objetos con la vista"
  },
  {
    "id": "earrings",
    "label": "Puesta de pendientes"
  },
  {
    "id": "first_trip",
    "label": "Mi primer viaje"
  },
  {
    "id": "favorite_toy",
    "label": "Mi primer objeto de apego"
  },
  {
    "id": "hands_open",
    "label": "Manos abiertas la mayoría del tiempo"
  },
  {
    "id": "grab_object",
    "label": "Agarra objetos (sonajero)"
  },
  {
    "id": "push_legs",
    "label": "Empuja con las piernas"
  },
  {
    "id": "coo",
    "label": "Gorjeos y \"Ajo\""
  },
  {
    "id": "roll_back",
    "label": "Se da la vuelta (boca arriba a abajo)"
  },
  {
    "id": "laugh",
    "label": "Ríe a carcajadas"
  },
  {
    "id": "feet_mouth",
    "label": "Se lleva los pies a la boca"
  },
  {
    "id": "reach_both",
    "label": "Alcanza objetos con ambas manos"
  },
  {
    "id": "sit_support",
    "label": "Se sienta con apoyo"
  },
  {
    "id": "crawl_commando",
    "label": "Reptar (arrastrarse)"
  },
  {
    "id": "transfer_hand",
    "label": "Pasa objetos de una mano a otra"
  },
  {
    "id": "babbles",
    "label": "Balbucea (ba-ba, ma-ma)"
  },
  {
    "id": "stranger_anxiety",
    "label": "Extraña a desconocidos"
  },
  {
    "id": "peekaboo",
    "label": "Juega al \"Cu-cu tras\""
  },
  {
    "id": "cruise",
    "label": "Camina agarrado a muebles"
  },
  {
    "id": "pincer",
    "label": "Pinza fina (índice y pulgar)"
  },
  {
    "id": "wave",
    "label": "Dice adiós con la mano"
  },
  {
    "id": "point",
    "label": "Señala para pedir"
  },
  {
    "id": "drink_cup",
    "label": "Bebe de un vaso"
  },
  {
    "id": "stack_blocks",
    "label": "Apila dos bloques"
  },
  {
    "id": "follow_command",
    "label": "Sigue indicaciones sencillas"
  },
  {
    "id": "run_clumsy",
    "label": "Empieza a correr"
  },
  {
    "id": "run",
    "label": "Corre con más soltura"
  },
  {
    "id": "kick_ball",
    "label": "Chuta una pelota"
  },
  {
    "id": "combine_words",
    "label": "Junta dos palabras"
  },
  {
    "id": "eat_spoon",
    "label": "Come con cuchara"
  },
  {
    "id": "stairs",
    "label": "Sube escaleras"
  },
  {
    "id": "tantrums",
    "label": "Muestra rabietas (independencia)"
  },
  {
    "id": "jump",
    "label": "Salta con ambos pies"
  },
  {
    "id": "sentences",
    "label": "Frases de 3+ palabras"
  },
  {
    "id": "dress_self",
    "label": "Se viste solo (prendas sencillas)"
  },
  {
    "id": "tricycle",
    "label": "Pedalea triciclo"
  },
  {
    "id": "circle",
    "label": "Copia un círculo"
  },
  {
    "id": "hop",
    "label": "Salta a la pata coja"
  },
  {
    "id": "draw_person",
    "label": "Dibuja una persona (2-4 partes)"
  },
  {
    "id": "scissors",
    "label": "Usa tijeras"
  },
  {
    "id": "story",
    "label": "Cuenta partes de una historia"
  },
  {
    "id": "toilet",
    "label": "Control de esfínteres (día)"
  }
];

export function milestoneTitle(log:MilestoneLog):string {
    return log.title?.trim() || MILESTONE_OPTIONS.find(item=>item.id===log.milestoneId)?.label || log.note?.trim() || 'Una primera vez';
}
