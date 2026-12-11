import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import {
  AlarmPreferences,
  CityOption,
  DailySchedule,
  FontSizeMode,
  HadithQuoteItem,
  PrayerKey,
} from '../types';
import { SPONSORS } from '../data/sponsors';
import {
  diffDaysBetweenKeys,
  formatDurationHMS,
  formatTimeWithSecondsInCity,
} from '../utils/kemenagSchedule';
import { SponsorLogoImage, SponsorSection } from './SponsorSection';

interface TodayViewProps {
  now: Date;
  city: CityOption;
  schedule: DailySchedule;
  tomorrowSchedule: DailySchedule;
  ramadanStartDate: string; // YYYY-MM-DD
  hadithList: HadithQuoteItem[];
  alarmPrefs: AlarmPreferences;
  fontSizeMode: FontSizeMode;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotification: () => void;
  onToggleAlarm: (key: PrayerKey) => void;
  onOpenTab: (tab: 'today' | 'schedule' | 'hadith' | 'settings') => void;
  onTestAlarm: (kind: 'sahur' | 'sholat') => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  now,
  city,
  schedule,
  tomorrowSchedule,
  ramadanStartDate,
  hadithList,
  alarmPrefs,
  fontSizeMode,
  notificationPermission,
  onRequestNotification,
  onToggleAlarm,
  onOpenTab,
  onTestAlarm,
}) => {
  const dayOffset = diffDaysBetweenKeys(ramadanStartDate, schedule.dateKey);
  const ramadanDay = dayOffset >= 0 && dayOffset < 30 ? dayOffset + 1 : null;

  // Memungkinkan pengguna menggeser bacaan hari hadis jika ingin membaca hari lain
  const defaultDisplayDay = ramadanDay ?? 1;
  const [selectedHadithDay, setSelectedHadithDay] = useState<number | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const activeHadithDay = selectedHadithDay ?? defaultDisplayDay;

  const textScale = {
    body:
      fontSizeMode === 'xlarge'
        ? 'text-xl leading-relaxed'
        : fontSizeMode === 'large'
          ? 'text-lg leading-relaxed'
          : 'text-base leading-relaxed',
    label:
      fontSizeMode === 'xlarge'
        ? 'text-lg'
        : fontSizeMode === 'large'
          ? 'text-base'
          : 'text-sm',
    time:
      fontSizeMode === 'xlarge'
        ? 'text-3xl font-extrabold'
        : fontSizeMode === 'large'
          ? 'text-2xl font-bold'
          : 'text-xl font-bold',
    heading:
      fontSizeMode === 'xlarge'
        ? 'text-3xl font-extrabold'
        : fontSizeMode === 'large'
          ? 'text-2xl font-bold'
          : 'text-xl font-bold',
  };

  // Status hitung mundur berbuka & sahur
  const countdownInfo = useMemo(() => {
    const nowMs = now.getTime();
    const imsakMs = schedule.imsak.getTime();
    const maghribMs = schedule.maghrib.getTime();

    if (nowMs < imsakMs) {
      // Menjelang Imsak/Sahur, sekaligus menampilkan jam berbuka hari ini
      const secToImsak = Math.max(0, (imsakMs - nowMs) / 1000);
      const secToMaghrib = Math.max(0, (maghribMs - nowMs) / 1000);
      return {
        mode: 'before-imsak' as const,
        primaryLabel: 'Menuju Berbuka (Maghrib)',
        primarySub: `Maghrib hari ini pukul ${schedule.entries.find((e) => e.key === 'maghrib')?.timeStr} ${city.zone}`,
        primaryDuration: formatDurationHMS(secToMaghrib),
        secondaryNote: `Batas Imsak dalam ${formatDurationHMS(secToImsak).fullText} (${schedule.entries.find((e) => e.key === 'imsak')?.timeStr} ${city.zone})`,
        progressPercent: 0,
      };
    }

    if (nowMs >= imsakMs && nowMs < maghribMs) {
      const totalFastMs = Math.max(1, maghribMs - imsakMs);
      const elapsedMs = nowMs - imsakMs;
      const progressPercent = Math.min(100, Math.max(0, (elapsedMs / totalFastMs) * 100));
      const secRemaining = Math.max(0, (maghribMs - nowMs) / 1000);

      return {
        mode: 'fasting' as const,
        primaryLabel: 'Hitung Mundur Berbuka Puasa',
        primarySub: `Waktu Maghrib ${city.name}: ${schedule.entries.find((e) => e.key === 'maghrib')?.timeStr} ${city.zone}`,
        primaryDuration: formatDurationHMS(secRemaining),
        secondaryNote: `Imsak tadi pukul ${schedule.entries.find((e) => e.key === 'imsak')?.timeStr} ${city.zone}`,
        progressPercent,
      };
    }

    // Sudah masuk / lewat Maghrib
    const tomorrowSahurMs = tomorrowSchedule.sahur.getTime();
    const secToTomorrowSahur = Math.max(0, (tomorrowSahurMs - nowMs) / 1000);
    const tomorrowSahurStr = tomorrowSchedule.entries.find((e) => e.key === 'sahur')?.timeStr;
    return {
      mode: 'after-maghrib' as const,
      primaryLabel: 'Waktu Berbuka Telah Tiba',
      primarySub: `Maghrib hari ini pukul ${schedule.entries.find((e) => e.key === 'maghrib')?.timeStr} ${city.zone}`,
      primaryDuration: formatDurationHMS(secToTomorrowSahur),
      secondaryNote: `Menuju Alarm Sahur besok (${tomorrowSahurStr} ${city.zone})`,
      progressPercent: 100,
    };
  }, [now, schedule, tomorrowSchedule, city]);

  // Menentukan waktu sholat/sahur terdekat berikutnya
  const nextEntryKey = useMemo(() => {
    const nowMs = now.getTime();
    const upcoming = schedule.entries.find((e) => e.date.getTime() > nowMs);
    return upcoming?.key ?? null;
  }, [now, schedule.entries]);

  // Mencari hadis untuk hari aktif dari daftar milik pengguna (tanpa mengarang)
  const todayHadith = useMemo(() => {
    if (hadithList.length === 0) return null;
    const exactMatch = hadithList.find((item) => item.dayNumber === activeHadithDay);
    if (exactMatch) return exactMatch;
    const index = ((activeHadithDay - 1) % hadithList.length + hadithList.length) % hadithList.length;
    return hadithList[index];
  }, [hadithList, activeHadithDay]);

  const isEntryAlarmEnabled = (key: PrayerKey): boolean => {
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
  };

  const ramadanStatusLabel = useMemo(() => {
    if (ramadanDay !== null) {
      return `Hari ke-${ramadanDay} Ramadan`;
    }
    if (dayOffset < 0) {
      return `${Math.abs(dayOffset)} hari menuju 1 Ramadan`;
    }
    return `Di luar bulan Ramadan (hari ke-${dayOffset + 1} sejak 1 Ramadan)`;
  }, [ramadanDay, dayOffset]);

  const liveCityTime = formatTimeWithSecondsInCity(now, city.ianaTz);

  return (
    <div className="space-y-6">
      {/* Banner izin notifikasi bila belum aktif */}
      {notificationPermission === 'default' && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-amber-950">
              Aktifkan Izin Notifikasi Alarm
            </h2>
            <p className="mt-1 text-base text-amber-900">
              Agar alarm sahur (60 menit sebelum imsak) dan pengingat sholat dapat muncul di layar HP.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestNotification}
            className="min-h-[50px] px-6 py-3 rounded-2xl bg-amber-900 text-white text-base font-bold hover:bg-amber-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Aktifkan Sekarang
          </button>
        </div>
      )}

      {/* Grid Utama: Desktop 2 Kolom, Mobile Bertumpuk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (7 kolom di desktop): Hitung Mundur Berbuka + Hadis & Quote */}
        <div className="lg:col-span-7 space-y-6">
          {/* Focal Anchor Card: Hitung Mundur Berbuka */}
          <section
            aria-label="Hitung mundur berbuka puasa"
            className="rounded-3xl bg-[#064E3B] text-white p-6 sm:p-8 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <button
                  type="button"
                  onClick={() => onOpenTab('schedule')}
                  className="inline-flex items-center gap-2 text-left text-emerald-100 hover:text-white transition-colors min-h-[44px] cursor-pointer"
                >
                  <MapPin className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                  <span className={`${textScale.label} font-semibold`}>
                    {city.name} · {city.zone}
                  </span>
                </button>

                <div className="text-emerald-100/90 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className={textScale.label}>{schedule.dateLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`${textScale.label} tabular-nums font-semibold text-amber-200`}>
                    Jam {liveCityTime} {city.zone}
                  </span>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onOpenTab('settings')}
                    className={`${textScale.label} text-emerald-100 hover:text-white underline underline-offset-4 min-h-[44px] inline-flex items-center text-left cursor-pointer`}
                  >
                    {ramadanStatusLabel}
                  </button>
                </div>
              </div>

              {!logoFailed && (
                <div className="shrink-0">
                  <img
                    src="/assets/aistudio/logo_event_KRam_8b635ef7.png"
                    alt="Logo Kampung Ramadhan Jayapura 2027"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="h-20 sm:h-28 w-auto object-contain drop-shadow-sm select-none"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-emerald-800/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="min-w-0 flex-1">
                  <p className="text-lg sm:text-xl font-semibold text-amber-200 text-balance">
                    {countdownInfo.primaryLabel}
                  </p>

                  {countdownInfo.mode === 'after-maghrib' ? (
                    <div className="mt-3">
                      <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                        Selamat Berbuka Puasa
                      </p>
                      <p className="mt-3 text-lg text-emerald-100 tabular-nums">
                        {countdownInfo.secondaryNote} dalam{' '}
                        <strong className="text-amber-200 font-bold">
                          {countdownInfo.primaryDuration.fullText}
                        </strong>
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <div
                        className="text-5xl sm:text-6xl font-extrabold tracking-tight tabular-nums text-white"
                        aria-live="polite"
                      >
                        {countdownInfo.primaryDuration.hours}
                        <span className="text-amber-200 mx-1">:</span>
                        {countdownInfo.primaryDuration.minutes}
                        <span className="text-amber-200 mx-1">:</span>
                        {countdownInfo.primaryDuration.seconds}
                      </div>
                      <p className="mt-3 text-base sm:text-lg text-emerald-100">
                        {countdownInfo.primarySub}
                      </p>
                      <p className="mt-1 text-sm sm:text-base text-emerald-200/90 tabular-nums">
                        {countdownInfo.secondaryNote}
                      </p>
                    </div>
                  )}
                </div>

                {SPONSORS.some((s) => s.tier === 'utama') && (
                  <div className="shrink-0 sm:w-56 pt-1 sm:pt-0">
                    <p className="text-xs font-semibold text-emerald-100/90 text-left sm:text-center mb-2.5">
                      Sponsor Utama
                    </p>
                    <div className="flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-5 sm:gap-3.5">
                      {SPONSORS.filter((s) => s.tier === 'utama').map((sponsor) => (
                        <div key={sponsor.id} className="flex items-center justify-center">
                          <SponsorLogoImage
                            sponsor={sponsor}
                            sizeClass="h-11 sm:h-12 drop-shadow-sm"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {countdownInfo.mode === 'fasting' && (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-sm text-emerald-100 mb-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Sunrise className="w-4 h-4 text-amber-200" aria-hidden="true" />
                      Imsak {schedule.entries.find((e) => e.key === 'imsak')?.timeStr}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Sunset className="w-4 h-4 text-amber-200" aria-hidden="true" />
                      Berbuka {schedule.entries.find((e) => e.key === 'maghrib')?.timeStr}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-emerald-950/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-300 transition-all duration-500"
                      style={{ width: `${countdownInfo.progressPercent.toFixed(1)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Akses cepat uji alarm */}
            <div className="mt-6 pt-5 border-t border-emerald-800/80 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onTestAlarm('sahur')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl bg-white text-emerald-950 text-base font-bold hover:bg-emerald-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
                <span>Tes Alarm Sahur</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('settings')}
                className="inline-flex items-center justify-center min-h-[48px] px-4 py-2.5 rounded-2xl border border-emerald-600/80 text-emerald-50 text-base font-semibold hover:bg-emerald-800/60 transition-colors cursor-pointer"
              >
                Ubah Tanggal 1 Ramadan
              </button>
            </div>
          </section>

          {/* Kartu Hadis Sahih & Kutipan Harian */}
          <section
            aria-label="Hadis sahih dan kutipan hari ini"
            className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
                <h2 className={`${textScale.heading} text-slate-900`}>
                  Hadis &amp; Kutipan Hari ke-{activeHadithDay}
                </h2>
              </div>

              {hadithList.length > 0 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Hari sebelumnya"
                    onClick={() =>
                      setSelectedHadithDay((prev) => Math.max(1, (prev ?? defaultDisplayDay) - 1))
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Hari berikutnya"
                    onClick={() =>
                      setSelectedHadithDay((prev) => Math.min(30, (prev ?? defaultDisplayDay) + 1))
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {!todayHadith ? (
              <div className="pt-5">
                <p className={`${textScale.body} text-slate-600`}>
                  Bacaan hadis dan kutipan tidak tersedia.
                </p>
              </div>
            ) : (
              <div className="pt-5 space-y-6">
                {todayHadith.hadithText && (
                  <div>
                    <p className="text-sm font-semibold text-emerald-800">
                      Hadis Sahih Hari Ini
                    </p>
                    <blockquote className={`mt-2 ${textScale.body} text-slate-900`}>
                      &ldquo;{todayHadith.hadithText}&rdquo;
                    </blockquote>
                    <p className={`mt-3 ${textScale.label} font-semibold text-slate-600`}>
                      Perawi: {todayHadith.narrator}
                      {todayHadith.hadithNumber ? ` · ${todayHadith.hadithNumber}` : ''}
                    </p>
                  </div>
                )}

                {todayHadith.quoteText && (
                  <div className="pt-5 border-t border-slate-200">
                    <p className="text-sm font-semibold text-emerald-800">Kutipan Hari Ini</p>
                    <p className={`mt-2 ${textScale.body} italic text-slate-800`}>
                      &ldquo;{todayHadith.quoteText}&rdquo;
                    </p>
                    {todayHadith.quoteAuthor && (
                      <p className={`mt-2 ${textScale.label} text-slate-600`}>
                        Sumber: {todayHadith.quoteAuthor}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenTab('hadith')}
                    className="text-base font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-4 min-h-[44px] cursor-pointer"
                  >
                    Lihat Daftar Lengkap 30 Hari
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan (5 kolom di desktop): Jadwal Imsak, Sahur & Sholat Hari Ini */}
        <section
          aria-label="Jadwal sholat dan alarm hari ini"
          className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-200">
            <h2 className={`${textScale.heading} text-slate-900`}>Jadwal Hari Ini</h2>
            <p className={`mt-1 ${textScale.label} text-slate-600`}>
              Metode Kemenag RI · {city.name} ({city.zone})
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {schedule.entries.map((entry) => {
              const isNext = nextEntryKey === entry.key;
              const isPassed = entry.date.getTime() <= now.getTime();
              const alarmOn = entry.isAlarmTarget ? isEntryAlarmEnabled(entry.key) : false;

              return (
                <div
                  key={entry.key}
                  className={`px-6 py-4 flex items-center justify-between gap-4 transition-colors ${
                    isNext ? 'bg-emerald-50/90' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span
                        className={`${
                          fontSizeMode === 'xlarge'
                            ? 'text-xl'
                            : fontSizeMode === 'large'
                              ? 'text-lg'
                              : 'text-base'
                        } font-bold ${
                          isNext
                            ? 'text-emerald-950'
                            : isPassed
                              ? 'text-slate-500'
                              : 'text-slate-900'
                        }`}
                      >
                        {entry.label}
                      </span>
                      {isNext && (
                        <span className="text-sm font-bold text-emerald-800">
                          · Berikutnya
                        </span>
                      )}
                    </div>
                    {entry.sublabel && (
                      <p className="text-sm text-slate-600 mt-0.5">{entry.sublabel}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`${textScale.time} tabular-nums ${
                        isNext
                          ? 'text-emerald-900'
                          : isPassed
                            ? 'text-slate-500'
                            : 'text-slate-900'
                      }`}
                    >
                      {entry.timeStr}
                    </span>

                    {entry.isAlarmTarget && (
                      <button
                        type="button"
                        onClick={() => onToggleAlarm(entry.key)}
                        aria-label={
                          alarmOn
                            ? `Matikan alarm ${entry.label}`
                            : `Aktifkan alarm ${entry.label}`
                        }
                        title={alarmOn ? 'Alarm Aktif' : 'Alarm Mati'}
                        className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                          alarmOn
                            ? 'bg-emerald-800 border-emerald-800 text-white hover:bg-emerald-900'
                            : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {alarmOn ? (
                          <Bell className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <BellOff className="w-5 h-5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bagian Sponsor Pendukung (jika ada) */}
      <SponsorSection fontSizeMode={fontSizeMode} showMain={false} />
    </div>
  );
};
