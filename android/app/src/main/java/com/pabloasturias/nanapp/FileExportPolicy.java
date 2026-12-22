package com.pabloasturias.nanapp;

/** The document picker must not overwrite a private file through our own provider. */
final class FileExportPolicy {
    private FileExportPolicy() {}

    static boolean acceptsDestination(String scheme, String authority, String applicationId) {
        if (!"content".equals(scheme) || authority == null || authority.isEmpty()) return false;
        // Android content authorities can include a user ID, e.g. 0@authority.
        String provider = authority.substring(authority.lastIndexOf('@') + 1);
        return !provider.isEmpty() && !provider.equalsIgnoreCase(applicationId + ".fileprovider");
    }
}
