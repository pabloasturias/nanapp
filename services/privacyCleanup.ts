import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativeAudio } from './nativeAudio';

// Device schedules do not belong to an imported family snapshot. Cancel them
// before replacing data; importing a reminder never silently schedules it.
export async function cancelNativeReminders(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') return;
    const {notifications}=await LocalNotifications.getPending();
    if (notifications.length) await LocalNotifications.cancel({notifications:notifications.map(({id})=>({id}))});
    await LocalNotifications.removeAllDeliveredNotifications();
}

// Called both by explicit erasure and before mounting after an interrupted erasure.
export async function cleanNativePersonalData(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') {
        if (typeof window !== 'undefined') {window.dispatchEvent(new Event('nanapp_stop_audio'));window.dispatchEvent(new Event('nanapp_stop_recording'));}
        return;
    }
    await NativeAudio.eraseLocalData();
    await cancelNativeReminders();
}
