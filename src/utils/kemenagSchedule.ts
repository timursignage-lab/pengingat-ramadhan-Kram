import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import { CityOption, DailySchedule, PrayerTimeEntry } from '../types';

/**
 * Menghasilkan komponen tanggal YYYY-MM-DD sesuai zona waktu kota yang dipilih.
 */
export function getCityDateKey(date: Date, ianaTz: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ianaTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatTimeInCity(date: Date, ianaTz: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ianaTz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour === '24' ? '00' : hour}:${minute}`;
}

export function formatTimeWithSecondsInCity(date: Date, ianaTz: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ianaTz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const second = parts.find((p) => p.type === 'second')?.value ?? '00';
  return `${hour === '24' ? '00' : hour}:${minute}:${second}`;
}

export function formatDateLabelIndonesian(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utcMidday);
}

export function formatShortDateIndonesian(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(utcMidday);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Menghitung selisih hari (dateKeyB - dateKeyA) dalam bilangan bulat.
 */
export function diffDaysBetweenKeys(dateKeyA: string, dateKeyB: string): number {
  const [yA, mA, dA] = dateKeyA.split('-').map(Number);
  const [yB, mB, dB] = dateKeyB.split('-').map(Number);
  const tA = Date.UTC(yA, mA - 1, dA);
  const tB = Date.UTC(yB, mB - 1, dB);
  return Math.round((tB - tA) / (24 * 60 * 60 * 1000));
}

/**
 * Menghitung jadwal imsak dan sholat menggunakan standar Kemenag RI:
 * - Sudut Subuh: 20 derajat
 * - Sudut Isya: 18 derajat
 * - Mazhab Ashar: Syafi'i
 * - Ihtiyat: +2 menit (Subuh, Dzuhur, Ashar, Maghrib, Isya), -2 menit (Terbit)
 * - Imsak: 10 menit sebelum Subuh
 * - Alarm Sahur: 60 menit sebelum Imsak
 */
export function computeKemenagSchedule(city: CityOption, dateKey: string): DailySchedule {
  const [year, month, day] = dateKey.split('-').map(Number);
  const localCalendarDate = new Date(year, month - 1, day, 12, 0, 0);

  const coordinates = new Coordinates(city.lat, city.lng);
  const params = CalculationMethod.Singapore();
  params.fajrAngle = 20;
  params.ishaAngle = 18;
  params.madhab = Madhab.Shafi;
  params.adjustments = {
    fajr: 2,
    sunrise: -2,
    dhuhr: 2,
    asr: 2,
    maghrib: 2,
    isha: 2,
  };

  const pt = new PrayerTimes(coordinates, localCalendarDate, params);

  // Bulatkan detik ke menit terdekat secara bersih
  const roundToMinute = (dt: Date): Date => {
    const ms = dt.getTime();
    return new Date(Math.round(ms / 60000) * 60000);
  };

  const subuh = roundToMinute(pt.fajr);
  const imsak = new Date(subuh.getTime() - 10 * 60 * 1000);
  const sahur = new Date(imsak.getTime() - 60 * 60 * 1000);
  const terbit = roundToMinute(pt.sunrise);
  const dzuhur = roundToMinute(pt.dhuhr);
  const ashar = roundToMinute(pt.asr);
  const maghrib = roundToMinute(pt.maghrib);
  const isya = roundToMinute(pt.isha);

  const entries: PrayerTimeEntry[] = [
    {
      key: 'sahur',
      label: 'Alarm Sahur',
      sublabel: '60 menit sebelum Imsak',
      date: sahur,
      timeStr: formatTimeInCity(sahur, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'imsak',
      label: 'Imsak',
      sublabel: '10 menit sebelum Subuh',
      date: imsak,
      timeStr: formatTimeInCity(imsak, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'subuh',
      label: 'Subuh',
      date: subuh,
      timeStr: formatTimeInCity(subuh, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'terbit',
      label: 'Terbit',
      date: terbit,
      timeStr: formatTimeInCity(terbit, city.ianaTz),
      isAlarmTarget: false,
    },
    {
      key: 'dzuhur',
      label: 'Dzuhur',
      date: dzuhur,
      timeStr: formatTimeInCity(dzuhur, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'ashar',
      label: 'Ashar',
      date: ashar,
      timeStr: formatTimeInCity(ashar, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'maghrib',
      label: 'Maghrib / Berbuka',
      sublabel: 'Waktu berbuka puasa',
      date: maghrib,
      timeStr: formatTimeInCity(maghrib, city.ianaTz),
      isAlarmTarget: true,
    },
    {
      key: 'isya',
      label: 'Isya',
      date: isya,
      timeStr: formatTimeInCity(isya, city.ianaTz),
      isAlarmTarget: true,
    },
  ];

  return {
    dateKey,
    dateLabel: formatDateLabelIndonesian(dateKey),
    city,
    sahur,
    imsak,
    subuh,
    terbit,
    dzuhur,
    ashar,
    maghrib,
    isya,
    entries,
  };
}

export function formatDurationHMS(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
  fullText: string;
} {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const hours = String(h).padStart(2, '0');
  const minutes = String(m).padStart(2, '0');
  const seconds = String(s).padStart(2, '0');
  return {
    hours,
    minutes,
    seconds,
    fullText: `${hours}:${minutes}:${seconds}`,
  };
}
