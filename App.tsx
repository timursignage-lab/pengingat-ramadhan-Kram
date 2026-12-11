import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarDays, Clock, Settings, WifiOff } from 'lucide-react';
import { AlarmOverlayModal } from './components/AlarmOverlayModal';
import { HadithManagerView } from './components/HadithManagerView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScheduleView } from './components/ScheduleView';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { CITIES, DEFAULT_CITY } from './data/cities';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  ActiveAlarmAlert,
  AlarmPreferences,
  CityOption,
  FontSizeMode,
  HadithQuoteItem,
  PrayerKey,
} from './types';
import { alarmAudio } from './utils/alarmAudio';
import {
  addDaysToDateKey,
  computeKemenagSchedule,
  getCityDateKey,
} from './utils/kemenagSchedule';
import {
  getNotificationPermission,
  registerPeriodicAlarmCheck,
  requestAlarmNotificationPermission,
  ScheduledAlarmPayload,
  syncAlarmsToServiceWorker,
  triggerSystemNotification,
} from './utils/notificationManager';

type TabId = 'today' | 'schedule' | 'hadith' | 'settings';

const STORAGE_KEYS = {
  cityId: 'pr_city_id',
  ramadanStart: 'pr_ramadan_start',
  hadithList: 'pr_hadith_list',
  alarmPrefs: 'pr_alarm_prefs',
  fontSizeMode: 'pr_font_size',
};

const DEFAULT_ALARM_PREFS: AlarmPreferences = {
  sahurEnabled: true,
  imsakEnabled: true,
  subuhEnabled: true,
  dzuhurEnabled: true,
  asharEnabled: true,
  maghribEnabled: true,
  isyaEnabled: true,
  soundVolume: 0.85,
  keepAwakeMode: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [now, setNow] = useState<Date>(() => new Date());
  const isOnline = useOnlineStatus();

  const [cityId, setCityId] = useState<string>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.cityId, DEFAULT_CITY.id);
    return CITIES.some((c) => c.id === saved) ? saved : DEFAULT_CITY.id;
  });

  const [ramadanStartDate, setRamadanStartDate] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.ramadanStart, '2027-02-08')
  );

  const [hadithList, setHadithList] = useState<HadithQuoteItem[]>(() =>
    readStorage<HadithQuoteItem[]>(STORAGE_KEYS.hadithList, [])
  );

  const [alarmPrefs, setAlarmPrefs] = useState<AlarmPreferences>(() => ({
    ...DEFAULT_ALARM_PREFS,
    ...readStorage<Partial<AlarmPreferences>>(STORAGE_KEYS.alarmPrefs, {}),
  }));

  const [fontSizeMode, setFontSizeMode] = useState<FontSizeMode>(() =>
    readStorage<FontSizeMode>(STORAGE_KEYS.fontSizeMode, 'large')
  );

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());

  const [activeAlert, setActiveAlert] = useState<ActiveAlarmAlert | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const firedAlarmsRef = useRef<Set<string>>(new Set());
  const snoozedAlarmRef = useRef<{ triggerAt: number; alert: ActiveAlarmAlert } | null>(null);
  const wakeLockSentinelRef = useRef<{ release: () => Promise<void> } | null>(null);

  const selectedCity: CityOption = useMemo(
    () => CITIES.find((c) => c.id === cityId) ?? DEFAULT_CITY,
    [cityId]
  );

  // Simpan preferensi ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cityId, JSON.stringify(cityId));
    } catch {
      // Abaikan
    }
  }, [cityId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ramadanStart, JSON.stringify(ramadanStartDate));
    } catch {
      // Abaikan
    }
  }, [ramadanStartDate]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.hadithList, JSON.stringify(hadithList));
    } catch {
      // Abaikan
    }
  }, [hadithList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alarmPrefs, JSON.stringify(alarmPrefs));
    } catch {
      // Abaikan
    }
  }, [alarmPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fontSizeMode, JSON.stringify(fontSizeMode));
    } catch {
      // Abaikan
    }
  }, [fontSizeMode]);

  // Buka kunci audio pada interaksi pertama pengguna agar alarm suara dapat berbunyi otomatis
  useEffect(() => {
    const unlock = () => alarmAudio.unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Kelola Screen Wake Lock untuk Mode Siaga Sahur
  useEffect(() => {
    let cancelled = false;

    async function updateWakeLock() {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void>; addEventListener?: (ev: string, cb: () => void) => void }> };
      };

      if (alarmPrefs.keepAwakeMode && nav.wakeLock) {
        try {
          const sentinel = await nav.wakeLock.request('screen');
          if (cancelled) {
            void sentinel.release();
            return;
          }
          wakeLockSentinelRef.current = sentinel;
          setWakeLockActive(true);
          sentinel.addEventListener?.('release', () => {
            setWakeLockActive(false);
          });
        } catch {
          setWakeLockActive(false);
        }
      } else if (wakeLockSentinelRef.current) {
        try {
          await wakeLockSentinelRef.current.release();
        } catch {
          // Abaikan
        }
        wakeLockSentinelRef.current = null;
        setWakeLockActive(false);
      }
    }

    void updateWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && alarmPrefs.keepAwakeMode) {
        void updateWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [alarmPrefs.keepAwakeMode]);

  const todayDateKey = useMemo(
    () => getCityDateKey(now, selectedCity.ianaTz),
    [now, selectedCity.ianaTz]
  );

  const tomorrowDateKey = useMemo(() => addDaysToDateKey(todayDateKey, 1), [todayDateKey]);

  const todaySchedule = useMemo(
    () => computeKemenagSchedule(selectedCity, todayDateKey),
    [selectedCity, todayDateKey]
  );

  const tomorrowSchedule = useMemo(
    () => computeKemenagSchedule(selectedCity, tomorrowDateKey),
    [selectedCity, tomorrowDateKey]
  );

  const isAlarmKeyEnabled = useCallback(
    (key: PrayerKey): boolean => {
      switch (key) {
        case 'sahur':
          return alarmPrefs.sahurEnabled;
        case 'imsak':
          return alarmPrefs.imsakEnabled;
        case 'subuh':
          return alarmPrefs.subuhEnabled;
        case 'dzuhur':
          return alarmPrefs.dzuhurEnabled;
        case 'ashar':
          return alarmPrefs.asharEnabled;
        case 'maghrib':
          return alarmPrefs.maghribEnabled;
        case 'isya':
          return alarmPrefs.isyaEnabled;
        default:
          return false;
      }
    },
    [alarmPrefs]
  );

  // Sinkronkan daftar alarm hari ini & besok ke Service Worker
  useEffect(() => {
    const buildPayloads = (sched: typeof todaySchedule): ScheduledAlarmPayload[] =>
      sched.entries
        .filter((e) => e.isAlarmTarget && isAlarmKeyEnabled(e.key))
        .map((e) => ({
          id: `${sched.dateKey}-${e.key}-${selectedCity.id}`,
          title:
            e.key === 'sahur'
              ? 'Alarm Sahur'
              : e.key === 'maghrib'
                ? 'Waktunya Berbuka (Maghrib)'
                : `Waktu ${e.label}`,
          body:
            e.key === 'sahur'
              ? `60 menit sebelum Imsak (${e.timeStr} ${selectedCity.zone}) · ${selectedCity.name}`
              : `Telah masuk waktu ${e.label} (${e.timeStr} ${selectedCity.zone}) · ${selectedCity.name}`,
          triggerAt: e.date.getTime(),
          fired: e.date.getTime() < Date.now() - 60000,
        }));

    const combined = [...buildPayloads(todaySchedule), ...buildPayloads(tomorrowSchedule)];
    void syncAlarmsToServiceWorker(combined);
  }, [todaySchedule, tomorrowSchedule, selectedCity, isAlarmKeyEnabled]);

  // Detak 1 detik untuk hitung mundur & pengecekan alarm sahur/sholat
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = new Date();
      setNow(current);
      const currentMs = current.getTime();

      // Cek alarm tunda (snooze)
      if (snoozedAlarmRef.current && currentMs >= snoozedAlarmRef.current.triggerAt) {
        const snoozed = snoozedAlarmRef.current.alert;
        snoozedAlarmRef.current = null;
        setActiveAlert(snoozed);
        alarmAudio.startAlarm('sahur', alarmPrefs.soundVolume, true);
        void triggerSystemNotification(snoozed.title, snoozed.message, snoozed.id);
      }

      // Cek jadwal hari ini
      for (const entry of todaySchedule.entries) {
        if (!entry.isAlarmTarget || !isAlarmKeyEnabled(entry.key)) continue;
        const alarmId = `${todaySchedule.dateKey}-${entry.key}-${selectedCity.id}`;
        if (firedAlarmsRef.current.has(alarmId)) continue;

        const diffMs = currentMs - entry.date.getTime();
        if (diffMs >= 0 && diffMs < 45000) {
          firedAlarmsRef.current.add(alarmId);
          const isSahur = entry.key === 'sahur';
          const title = isSahur
            ? 'Waktunya Bangun Sahur'
            : entry.key === 'maghrib'
              ? 'Waktunya Berbuka Puasa (Maghrib)'
              : `Telah Masuk Waktu ${entry.label}`;
          const message = isSahur
            ? `Pengingat 60 menit sebelum Imsak untuk wilayah ${selectedCity.name} (${entry.timeStr} ${selectedCity.zone}).`
            : `Jadwal ${entry.label} wilayah ${selectedCity.name} pukul ${entry.timeStr} ${selectedCity.zone}.`;

          const alertObj: ActiveAlarmAlert = {
            id: alarmId,
            key: entry.key,
            title,
            message,
            timeStr: `${entry.timeStr} ${selectedCity.zone}`,
          };

          setActiveAlert(alertObj);
          alarmAudio.startAlarm(isSahur ? 'sahur' : 'sholat', alarmPrefs.soundVolume, isSahur);
          void triggerSystemNotification(title, message, alarmId);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [todaySchedule, selectedCity, alarmPrefs.soundVolume, isAlarmKeyEnabled]);

  const handleToggleAlarm = (key: PrayerKey) => {
    alarmAudio.unlockAudio();
    setAlarmPrefs((prev) => {
      switch (key) {
        case 'sahur':
          return { ...prev, sahurEnabled: !prev.sahurEnabled };
        case 'imsak':
          return { ...prev, imsakEnabled: !prev.imsakEnabled };
        case 'subuh':
          return { ...prev, subuhEnabled: !prev.subuhEnabled };
        case 'dzuhur':
          return { ...prev, dzuhurEnabled: !prev.dzuhurEnabled };
        case 'ashar':
          return { ...prev, asharEnabled: !prev.asharEnabled };
        case 'maghrib':
          return { ...prev, maghribEnabled: !prev.maghribEnabled };
        case 'isya':
          return { ...prev, isyaEnabled: !prev.isyaEnabled };
        default:
          return prev;
      }
    });
  };

  const handleRequestNotification = async () => {
    alarmAudio.unlockAudio();
    const res = await requestAlarmNotificationPermission();
    setNotificationPermission(res);
    if (res === 'granted') {
      await registerPeriodicAlarmCheck();
      await triggerSystemNotification(
        'Notifikasi Pengingat Ramadan Aktif',
        `Alarm sahur dan jadwal sholat wilayah ${selectedCity.name} siap berbunyi.`,
        'ramadan-test-perm'
      );
    }
  };

  const handleTestAlarm = (kind: 'sahur' | 'sholat') => {
    alarmAudio.unlockAudio();
    const isSahur = kind === 'sahur';
    const sahurTime = todaySchedule.entries.find((e) => e.key === 'sahur')?.timeStr ?? '03:20';
    const maghribTime = todaySchedule.entries.find((e) => e.key === 'maghrib')?.timeStr ?? '17:57';

    const alertObj: ActiveAlarmAlert = {
      id: `test-${kind}-${Date.now()}`,
      key: isSahur ? 'sahur' : 'maghrib',
      title: isSahur ? 'Simulasi Alarm Sahur' : 'Simulasi Notifikasi Sholat',
      message: isSahur
        ? `Ini contoh bunyi alarm sahur 60 menit sebelum Imsak (${sahurTime} ${selectedCity.zone}).`
        : `Ini contoh notifikasi waktu sholat / berbuka untuk ${selectedCity.name} (${maghribTime} ${selectedCity.zone}).`,
      timeStr: `${isSahur ? sahurTime : maghribTime} ${selectedCity.zone}`,
    };

    setActiveAlert(alertObj);
    alarmAudio.startAlarm(kind, alarmPrefs.soundVolume, isSahur);
    void triggerSystemNotification(alertObj.title, alertObj.message, alertObj.id);
  };

  const handleDismissAlarm = () => {
    alarmAudio.stopAlarm();
    setActiveAlert(null);
  };

  const handleSnoozeAlarm = () => {
    if (!activeAlert) return;
    alarmAudio.stopAlarm();
    snoozedAlarmRef.current = {
      triggerAt: Date.now() + 5 * 60 * 1000,
      alert: {
        ...activeAlert,
        id: `snooze-${Date.now()}`,
        title: 'Pengingat Sahur (Tunda 5 Menit)',
      },
    };
    setActiveAlert(null);
  };

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'today', label: 'Hari Ini', icon: Clock },
      { id: 'schedule', label: 'Jadwal', icon: CalendarDays },
      { id: 'hadith', label: 'Hadis', icon: BookOpen },
      { id: 'settings', label: 'Pengaturan', icon: Settings },
    ];

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 flex flex-col">
      {/* Top Bar: 3 Zona di Desktop, Ringkas 48px di Mobile */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 md:h-16 flex items-center justify-between gap-8">
          {/* Zona 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pengingat Ramadan
          </button>

          {/* Zona 2: Nav Links Desktop */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Menu utama">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] px-2 text-base font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-emerald-800 underline underline-offset-8 decoration-2'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zona 3: 1 Aksi Utama */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              compact
              fallback={
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="inline-flex items-center min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {selectedCity.name.replace('Kota ', '')} ({selectedCity.zone})
                </button>
              }
            />
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            city={selectedCity}
            schedule={todaySchedule}
            tomorrowSchedule={tomorrowSchedule}
            ramadanStartDate={ramadanStartDate}
            hadithList={hadithList}
            alarmPrefs={alarmPrefs}
            fontSizeMode={fontSizeMode}
            notificationPermission={notificationPermission}
            onRequestNotification={() => void handleRequestNotification()}
            onToggleAlarm={handleToggleAlarm}
            onOpenTab={setActiveTab}
            onTestAlarm={handleTestAlarm}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            selectedCity={selectedCity}
            onSelectCity={(city) => {
              setCityId(city.id);
              firedAlarmsRef.current.clear();
            }}
            ramadanStartDate={ramadanStartDate}
            todayDateKey={todayDateKey}
            fontSizeMode={fontSizeMode}
          />
        )}

        {activeTab === 'hadith' && (
          <HadithManagerView
            hadithList={hadithList}
            onSaveList={setHadithList}
            fontSizeMode={fontSizeMode}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            ramadanStartDate={ramadanStartDate}
            onChangeRamadanStartDate={setRamadanStartDate}
            todayDateKey={todayDateKey}
            selectedCity={selectedCity}
            fontSizeMode={fontSizeMode}
            onChangeFontSizeMode={setFontSizeMode}
            alarmPrefs={alarmPrefs}
            onToggleAlarm={handleToggleAlarm}
            onChangeVolume={(vol) => setAlarmPrefs((prev) => ({ ...prev, soundVolume: vol }))}
            onToggleKeepAwake={() =>
              setAlarmPrefs((prev) => ({ ...prev, keepAwakeMode: !prev.keepAwakeMode }))
            }
            wakeLockActive={wakeLockActive}
            notificationPermission={notificationPermission}
            onRequestNotification={() => void handleRequestNotification()}
            onTestAlarm={handleTestAlarm}
          />
        )}
      </main>

      {/* Indikator Offline */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-800 px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Mode Offline · Jadwal tetap berjalan normal</span>
        </div>
      )}

      {/* Bottom Tab Bar Mobile (< md): tinggi 64px */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-emerald-800 font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-xs leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal Alarm Berbunyi */}
      <AlarmOverlayModal
        alert={activeAlert}
        onDismiss={handleDismissAlarm}
        onSnooze={handleSnoozeAlarm}
      />
    </div>
  );
}
