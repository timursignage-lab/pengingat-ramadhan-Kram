import React from 'react';
import { Bell, Calendar, Smartphone, Type, Volume2 } from 'lucide-react';
import { AlarmPreferences, CityOption, FontSizeMode, PrayerKey } from '../types';
import {
  addDaysToDateKey,
  diffDaysBetweenKeys,
  formatDateLabelIndonesian,
} from '../utils/kemenagSchedule';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  ramadanStartDate: string;
  onChangeRamadanStartDate: (newDate: string) => void;
  todayDateKey: string;
  selectedCity: CityOption;
  fontSizeMode: FontSizeMode;
  onChangeFontSizeMode: (mode: FontSizeMode) => void;
  alarmPrefs: AlarmPreferences;
  onToggleAlarm: (key: PrayerKey) => void;
  onChangeVolume: (vol: number) => void;
  onToggleKeepAwake: () => void;
  wakeLockActive: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotification: () => void;
  onTestAlarm: (kind: 'sahur' | 'sholat') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  ramadanStartDate,
  onChangeRamadanStartDate,
  todayDateKey,
  selectedCity,
  fontSizeMode,
  onChangeFontSizeMode,
  alarmPrefs,
  onToggleAlarm,
  onChangeVolume,
  onToggleKeepAwake,
  wakeLockActive,
  notificationPermission,
  onRequestNotification,
  onTestAlarm,
}) => {
  const dayOffset = diffDaysBetweenKeys(ramadanStartDate, todayDateKey);
  const ramadanStatus =
    dayOffset >= 0 && dayOffset < 30
      ? `Hari ini dihitung sebagai Hari ke-${dayOffset + 1} Ramadan`
      : dayOffset < 0
        ? `Hari ini masih ${Math.abs(dayOffset)} hari sebelum 1 Ramadan`
        : `Hari ini melewati 30 hari dari tanggal 1 Ramadan yang dipilih`;

  const headingClass =
    fontSizeMode === 'xlarge'
      ? 'text-3xl font-extrabold'
      : fontSizeMode === 'large'
        ? 'text-2xl font-bold'
        : 'text-xl font-bold';

  const bodyClass =
    fontSizeMode === 'xlarge'
      ? 'text-lg leading-relaxed'
      : fontSizeMode === 'large'
        ? 'text-base sm:text-lg leading-relaxed'
        : 'text-base leading-relaxed';

  const alarmItems: { key: PrayerKey; label: string; desc: string; enabled: boolean }[] = [
    {
      key: 'sahur',
      label: 'Alarm Sahur (60 Menit Sebelum Imsak)',
      desc: 'Berbunyi keras dan lembut 1 jam sebelum batas Imsak',
      enabled: alarmPrefs.sahurEnabled,
    },
    {
      key: 'imsak',
      label: 'Pengingat Imsak',
      desc: '10 menit sebelum masuk waktu Subuh',
      enabled: alarmPrefs.imsakEnabled,
    },
    {
      key: 'subuh',
      label: 'Notifikasi Sholat Subuh',
      desc: 'Sesuai jadwal Kemenag RI',
      enabled: alarmPrefs.subuhEnabled,
    },
    {
      key: 'dzuhur',
      label: 'Notifikasi Sholat Dzuhur',
      desc: 'Sesuai jadwal Kemenag RI',
      enabled: alarmPrefs.dzuhurEnabled,
    },
    {
      key: 'ashar',
      label: 'Notifikasi Sholat Ashar',
      desc: 'Sesuai jadwal Kemenag RI',
      enabled: alarmPrefs.asharEnabled,
    },
    {
      key: 'maghrib',
      label: 'Notifikasi Maghrib / Berbuka',
      desc: 'Penanda waktu berbuka puasa',
      enabled: alarmPrefs.maghribEnabled,
    },
    {
      key: 'isya',
      label: 'Notifikasi Sholat Isya',
      desc: 'Sesuai jadwal Kemenag RI',
      enabled: alarmPrefs.isyaEnabled,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Bagian 1: Tanggal 1 Ramadan */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 className={`${headingClass} text-slate-900`}>Tanggal 1 Ramadan</h2>
        </div>

        <p className={`mt-2 ${bodyClass} text-slate-600`}>
          Sesuaikan tanggal 1 Ramadan jika ada perbedaan ketetapan awal bulan. Jadwal 30 hari dan hadis harian akan otomatis mengikuti tanggal ini.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <input
            type="date"
            aria-label="Tanggal 1 Ramadan"
            value={ramadanStartDate}
            onChange={(e) => {
              if (e.target.value) onChangeRamadanStartDate(e.target.value);
            }}
            className="min-h-[54px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeRamadanStartDate(addDaysToDateKey(ramadanStartDate, -1))}
              className="min-h-[54px] px-5 rounded-2xl border border-slate-300 bg-white text-base font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              - 1 Hari
            </button>
            <button
              type="button"
              onClick={() => onChangeRamadanStartDate(addDaysToDateKey(ramadanStartDate, 1))}
              className="min-h-[54px] px-5 rounded-2xl border border-slate-300 bg-white text-base font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              + 1 Hari
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-base sm:text-lg font-bold text-emerald-950">
            1 Ramadan ditetapkan: {formatDateLabelIndonesian(ramadanStartDate)}
          </p>
          <p className="text-base text-emerald-900 mt-1">
            {ramadanStatus} ({selectedCity.name} · {selectedCity.zone}).
          </p>
        </div>
      </section>

      {/* Bagian 2: Ukuran Huruf */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Type className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 className={`${headingClass} text-slate-900`}>Ukuran Huruf (Ramah Orang Tua)</h2>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'normal', label: 'Normal', sample: 'Ukuran standar' },
              { id: 'large', label: 'Besar (Disarankan)', sample: 'Nyaman dibaca' },
              { id: 'xlarge', label: 'Sangat Besar', sample: 'Maksimal jelas' },
            ] as const
          ).map((opt) => {
            const active = fontSizeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeFontSizeMode(opt.id)}
                className={`min-h-[64px] p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-800 border-emerald-800 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
                }`}
              >
                <p className="text-lg font-bold">{opt.label}</p>
                <p className={`text-sm mt-0.5 ${active ? 'text-emerald-100' : 'text-slate-600'}`}>
                  {opt.sample}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bagian 3: Alarm Sahur & Notifikasi Sholat */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 className={`${headingClass} text-slate-900`}>Alarm Sahur &amp; Notifikasi Sholat</h2>
          </div>
          <p className={`mt-2 ${bodyClass} text-slate-600`}>
            Pilih pengingat yang ingin dibunyikan dan ditampilkan di notifikasi HP.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onTestAlarm('sahur')}
              className="inline-flex items-center gap-2 min-h-[50px] px-5 py-2.5 rounded-2xl bg-emerald-800 text-white text-base font-bold hover:bg-emerald-900 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>Tes Bunyi Alarm Sahur</span>
            </button>
            <button
              type="button"
              onClick={() => onTestAlarm('sholat')}
              className="inline-flex items-center gap-2 min-h-[50px] px-5 py-2.5 rounded-2xl border border-slate-300 bg-white text-slate-900 text-base font-bold hover:bg-slate-50 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>Tes Notifikasi Sholat</span>
            </button>
          </div>

          <div className="mt-5 max-w-md">
            <label
              htmlFor="alarm-volume"
              className="block text-base font-bold text-slate-900 mb-2 tabular-nums"
            >
              Volume Suara Alarm: {Math.round(alarmPrefs.soundVolume * 100)}%
            </label>
            <input
              id="alarm-volume"
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={alarmPrefs.soundVolume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              className="w-full h-3 accent-emerald-800 cursor-pointer"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {alarmItems.map((item) => (
            <div
              key={item.key}
              className="px-6 py-4 flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-lg font-bold text-slate-900">{item.label}</p>
                <p className="text-base text-slate-600">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.enabled}
                onClick={() => onToggleAlarm(item.key)}
                className={`min-h-[48px] min-w-[96px] px-4 rounded-2xl text-base font-bold transition-colors shrink-0 cursor-pointer ${
                  item.enabled
                    ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {item.enabled ? 'Aktif' : 'Mati'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Bagian 4: Panduan Android & Mode Siaga Malam */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Smartphone className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 className={`${headingClass} text-slate-900`}>
            Agar Alarm Tetap Berjalan di Android
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton />

          {notificationPermission !== 'granted' ? (
            <button
              type="button"
              onClick={onRequestNotification}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-amber-900 text-white text-base font-bold hover:bg-amber-950 cursor-pointer"
            >
              Izinkan Notifikasi HP
            </button>
          ) : (
            <span className="text-base font-bold text-emerald-800">
              Izin Notifikasi: Sudah Aktif
            </span>
          )}
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-lg font-bold text-slate-900">
              Mode Siaga Sahur (Jaga Layar Tetap Menyala)
            </p>
            <p className="text-base text-slate-600 mt-1">
              Cocok saat HP diisi daya di samping tempat tidur malam hari agar suara alarm sahur pasti berbunyi tepat waktu.
              {wakeLockActive ? ' (Sedang aktif menjaga layar)' : ''}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={alarmPrefs.keepAwakeMode}
            onClick={onToggleKeepAwake}
            className={`min-h-[48px] min-w-[110px] px-4 rounded-2xl text-base font-bold transition-colors shrink-0 cursor-pointer ${
              alarmPrefs.keepAwakeMode
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            {alarmPrefs.keepAwakeMode ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        <div className={`space-y-2 ${bodyClass} text-slate-700`}>
          <p className="font-bold text-slate-900">Langkah tambahan di HP Android:</p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Tekan tombol <strong>Pasang di HP</strong> (atau menu Chrome titik tiga &rarr; <em>Tambahkan ke Layar Utama</em>) agar berjalan seperti aplikasi Android.
            </li>
            <li>
              Tekan <strong>Izinkan Notifikasi HP</strong> dan pastikan suara notifikasi HP tidak dalam mode senyap.
            </li>
            <li>
              Di Pengaturan Android &rarr; Aplikasi &rarr; Pengingat Ramadan / Chrome &rarr; Baterai, pilih <strong>Tidak Dibatasi (Unrestricted)</strong> agar sistem Android tidak mematikan pengingat latar belakang.
            </li>
            <li>
              Karena ini berjalan sebagai aplikasi web (PWA) di browser Android, untuk alarm sahur bersuara penuh tanpa tergantung koneksi atau pembatasan sistem browser saat HP mati total, aktifkan <strong>Mode Siaga Sahur</strong> saat HP di-charge atau pasang pengingat cadangan di jam alarm bawaan HP.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
