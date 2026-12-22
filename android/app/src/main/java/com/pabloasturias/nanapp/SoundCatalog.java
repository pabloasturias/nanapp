package com.pabloasturias.nanapp;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Locale;

final class SoundCatalog {
    private static final String[] IDS = {"WHITE_NOISE","WAVES","BROWN_NOISE","HEARTBEAT","SHUSH","RAIN","OCEAN","HAIR_DRYER","FOREST","FAN","TRAIN","CAT_PURR","STREAM","LULLABY","FIREPLACE","NIGHT_CRICKETS","PARENT_VOICE"};
    private static final String[] LABELS = {"Ruido Blanco","Ruido Rosa","Ruido Marrón","Latidos","Shhh Rítmico","Lluvia","Fondo Marino","Secador","Bosque","Ventilador","Tren","Ronroneo","Arroyo","Caja de Música","Fuego","Grillos","Tu voz"};
    static String file(String id) {
        return Arrays.asList(IDS).contains(id) ? id.toLowerCase(Locale.ROOT) + ".wav" : null;
    }
    static String label(String file) {
        if (file != null) for (int i = 0; i < IDS.length; i++) if (file.equals(file(IDS[i]))) return LABELS[i];
        return "Tus nanas";
    }
    static ArrayList<String> defaults() {
        ArrayList<String> queue = new ArrayList<>();
        for (String id : new String[]{"WHITE_NOISE","RAIN","BROWN_NOISE","OCEAN","HAIR_DRYER","SHUSH","WAVES","LULLABY"}) queue.add(file(id));
        return queue;
    }
}
