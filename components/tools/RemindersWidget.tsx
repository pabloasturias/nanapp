import React, { useState, useEffect } from 'react';
import { Bell, Clock, AlertTriangle, CheckCircle, Trash2, Check } from 'lucide-react';
import { useLanguage } from '../../services/LanguageContext';
import { NativeStorage } from '../../services/StorageService';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App as CapacitorApp } from '@capacitor/app';

interface Reminder {
    id: number;
    title: string;
    body: string;
    type: 'diario' | 'horas';
    value: number; // hours or timestamp
    active: boolean;
}

export const RemindersDashboard: React.FC = () => {
  const { t } = useLanguage();
    return (
        <div className="flex items-center gap-1.5 text-slate-300 h-full">
            <Bell size={12} className="opacity-50" />
            <span className="truncate">{t('tab_tools')} - Alertas</span>
        </div>
    );
};

export const RemindersFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [permissionGranted, setPermissionGranted] = useState(false);

    useEffect(() => {
        const load = () => {
            const data = NativeStorage.getItem('nanapp_reminders');
            if (data) setReminders(JSON.parse(data));
        };
        load();
        
        const checkPerms = async () => {
            try {
                if ((window as any).Capacitor?.isNative) {
                    const permStatus = await LocalNotifications.checkPermissions();
                    if (permStatus.display === 'granted') {
                        setPermissionGranted(true);
                    } else {
                        const req = await LocalNotifications.requestPermissions();
                        if (req.display === 'granted') setPermissionGranted(true);
                    }
                }
            } catch (e) { console.log(e); }
        };
        checkPerms();
    }, []);

    const save = (newR: Reminder[]) => {
        setReminders(newR);
        NativeStorage.setItem('nanapp_reminders', JSON.stringify(newR));
    };

    const addReminder = async (type: 'diario' | 'horas', value: number, title: string) => {
        const id = Math.floor(Math.random() * 100000);
        
        if (permissionGranted && (window as any).Capacitor?.isNative) {
            try {
                let scheduleAt;
                if (type === 'horas') {
                    scheduleAt = new Date(Date.now() + value * 60 * 60 * 1000);
                } else {
                    // Diario (cada 24h)
                    scheduleAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
                }

                await LocalNotifications.schedule({
                    notifications: [
                        {
                            title: title,
                            body: t('reminder_notification_body'),
                            id: id,
                            schedule: { at: scheduleAt, allowWhileIdle: true },
                            sound: null,
                            attachments: null,
                            actionTypeId: "",
                            extra: null
                        }
                    ]
                });
            } catch (e) {
                console.error("Error scheduling", e);
            }
        }

        save([...reminders, { id, title, body: '', type, value, active: true }]);
    };

    const removeReminder = async (id: number) => {
        if (permissionGranted && (window as any).Capacitor?.isNative) {
            try {
                await LocalNotifications.cancel({ notifications: [{ id }] });
            } catch (e) {}
        }
        save(reminders.filter(r => r.id !== id));
    };

    return (
        <div className="h-full flex flex-col bg-slate-950 p-4 overflow-y-auto">
            {!permissionGranted && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex items-start gap-3 mb-4">
                    <AlertTriangle className="text-amber-400 mt-0.5" size={20} />
                    <p className="text-sm text-amber-200">
                        Para recibir alertas con la app cerrada, necesitas aceptar los permisos de notificaciones de Android.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-6">
                <button onClick={() => addReminder('horas', 3, t('reminder_type_feed'))} className="p-4 bg-slate-800 rounded-2xl flex flex-col items-center gap-2 border border-slate-700 hover:bg-slate-700 transition">
                    <Clock size={24} className="text-blue-400" />
                    <span className="text-sm font-bold">Dentro de 3 horas</span>
                    <span className="text-xs text-slate-400">{t('reminder_type_med')}</span>
                </button>
                <button onClick={() => addReminder('diario', 24, 'Rutina Diaria')} className="p-4 bg-slate-800 rounded-2xl flex flex-col items-center gap-2 border border-slate-700 hover:bg-slate-700 transition">
                    <Bell size={24} className="text-teal-400" />
                    <span className="text-sm font-bold">Aviso Diario</span>
                    <span className="text-xs text-slate-400">Recordatorio</span>
                </button>
            </div>

            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Alertas Programadas</h3>
            <div className="space-y-3 flex-1">
                {reminders.length === 0 ? (
                    <div className="text-center py-10 opacity-50">
                        <CheckCircle size={32} className="mx-auto mb-2 text-slate-500" />
                        <p className="text-sm text-slate-400">No hay alarmas activas</p>
                    </div>
                ) : (
                    reminders.map(r => (
                        <div key={r.id} className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 flex items-center justify-between">
                            <div>
                                <h4 className="font-bold text-slate-200">{r.title}</h4>
                                <p className="text-xs text-slate-400 mt-1">
                                    {r.type === 'horas' ? `{t('reminder_timer_label')}` : 'Todos los días'}
                                </p>
                            </div>
                            <button onClick={() => removeReminder(r.id)} className="p-2 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
