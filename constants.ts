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
    description: 'Un latido lento y repetitivo'
  },
  {
    id: SoundType.SHUSH,
    label: 'Shhh Rítmico',
    Icon: ShushIcon,
    description: 'Un susurro que se repite con suavidad'
  },
  {
    id: SoundType.RAIN,
    label: 'Lluvia',
    Icon: CloudRain,
    description: 'Tormenta constante'
  },
  {
    id: SoundType.OCEAN,
    label: 'Fondo Marino',
    Icon: Waves,
    description: 'Ambiente sintético con un vaivén suave'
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
    description: 'Naturaleza y pájaros suaves'
  },
  {
    id: SoundType.FAN,
    label: 'Ventilador',
    Icon: Fan,
    description: 'Zumbido de aire blanco'
  },
  {
    id: SoundType.TRAIN,
    label: 'Tren',
    Icon: TrainFront,
    description: 'Un traqueteo rítmico de síntesis'
  },
  {
    id: SoundType.CAT_PURR,
    label: 'Ronroneo',
    Icon: PawPrint,
    description: 'Vibración felina relajante'
  },
  {
    id: SoundType.STREAM,
    label: 'Arroyo',
    Icon: Droplets,
    description: 'Ambiente sintético de agua y burbujas'
  },
  {
    id: SoundType.LULLABY,
    label: 'Caja de Música',
    Icon: Music,
    description: 'Melodía suave para relajar'
  },
  {
    id: SoundType.FIREPLACE,
    label: 'Fuego',
    Icon: Flame,
    description: 'Crepitar de madera cálida'
  },
  {
    id: SoundType.NIGHT_CRICKETS,
    label: 'Grillos',
    Icon: Moon,
    description: 'Ambiente sintético con pulsos agudos'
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
