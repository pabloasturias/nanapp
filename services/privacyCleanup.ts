import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativeAudio } from './nativeAudio';

// Called both by explicit erasure and before mounting after an interrupted erasure.
export async function cleanNativePersonalData(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('nanapp_stop_audio'));
        return;
    }
    await NativeAudio.eraseLocalData();
    const {notifications}=await LocalNotifications.getPending();
    if (notifications.length) await LocalNotifications.cancel({notifications:notifications.map(({id})=>({id}))});
    await LocalNotifications.removeAllDeliveredNotifications();
}
