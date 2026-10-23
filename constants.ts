import { SoundType, SoundOption, TimerOption } from './types';
import { ShushIcon } from './components/icons/SoundIcons';
import { CloudRain, Wind, Waves, Disc, Volume2, Music, Zap, TrainFront, PawPrint, Flame, Trees, Moon, Droplets, Fan, Heart, Speaker, Car, Activity } from 'lucide-react';

export const SOUNDS: SoundOption[] = [
  {
    id: SoundType.WHITE_NOISE,
    label: 'Ruido Blanco',
    Icon: Volume2,
    description: 'Un fondo continuo, suave y uniforme'
  },
  {
    id: SoundType.WAVES,
    label: 'Ruido Rosa',
    Icon: Zap, // Or a better icon for Pink Noise
    description: 'Sonido suave y equilibrado'
  },
  {
    id: SoundType.BROWN_NOISE,
    label: 'Ruido Marrón',
    Icon: Speaker,
    description: 'Un sonido envolvente, profundo y grave'
  },
  {
    id: SoundType.HEARTBEAT,
    label: 'Útero Materno',
    Icon: Heart,
    description: 'Latidos dobles, suaves y regulares'
  },
  {
    id: SoundType.SHUSH,
    label: 'Shhh Rítmico',
    Icon: ShushIcon,
    description: 'Un shhh largo que entra y se aleja despacio'
  },
  {
    id: SoundType.RAIN,
    label: 'Lluvia',
    Icon: CloudRain,
    description: 'Lluvia uniforme, sin truenos ni golpes fuertes'
  },
  {
    id: SoundType.OCEAN,
    label: 'Fondo Marino',
    Icon: Waves,
    description: 'Oleaje sintético que crece y se aleja despacio'
  },
  {
    id: SoundType.HAIR_DRYER,
    label: 'Secador',
    Icon: Wind,
    description: 'Zumbido sintético amplio y continuo'
  },
  {
    id: SoundType.FOREST,
    label: 'Bosque',
    Icon: Trees,
    description: 'Hojas y pájaros en un ambiente sintético suave'
  },
  {
    id: SoundType.FAN,
    label: 'Ventilador',
    Icon: Fan,
    description: 'Aire continuo con un zumbido redondo y suave'
  },
  {
    id: SoundType.TRAIN,
    label: 'Tren',
    Icon: TrainFront,
    description: 'Traqueteo sintético suave sobre un fondo grave'
  },
  {
    id: SoundType.CAT_PURR,
    label: 'Ronroneo',
    Icon: PawPrint,
    description: 'Un ronroneo sintético grave y mullido'
  },
  {
    id: SoundType.STREAM,
    label: 'Arroyo',
    Icon: Droplets,
    description: 'Agua sintética que corre de forma continua'
  },
  {
    id: SoundType.LULLABY,
    label: 'Caja de Música',
    Icon: Music,
    description: 'Una melodía original de campanillas suaves'
  },
  {
    id: SoundType.FIREPLACE,
    label: 'Fuego',
    Icon: Flame,
    description: 'Un crepitar sintético suave, sin chasquidos bruscos'
  },
  {
    id: SoundType.NIGHT_CRICKETS,
    label: 'Grillos',
    Icon: Moon,
    description: 'Grillos sintéticos discretos sobre un fondo suave'
  }
];

export const TIMER_OPTIONS: TimerOption[] = [
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 45, label: '45 min' },
  { minutes: 60, label: '1 hora' },
  { minutes: 120, label: '2 horas' },
  { minutes: 0, label: '∞' }
];
