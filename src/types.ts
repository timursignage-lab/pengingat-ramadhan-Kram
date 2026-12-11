export type TimeZoneLabel = 'WIB' | 'WITA' | 'WIT';

export interface CityOption {
  id: string;
  name: string;
  province: string;
  zone: TimeZoneLabel;
  tzOffset: 7 | 8 | 9;
  ianaTz: 'Asia/Jakarta' | 'Asia/Pontianak' | 'Asia/Makassar' | 'Asia/Jayapura';
  lat: number;
  lng: number;
}

export type PrayerKey =
  | 'sahur'
  | 'imsak'
  | 'subuh'
  | 'terbit'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya';

export interface PrayerTimeEntry {
  key: PrayerKey;
  label: string;
  sublabel?: string;
  date: Date;
  timeStr: string;
  isAlarmTarget: boolean;
}

export interface DailySchedule {
  dateKey: string; // YYYY-MM-DD in city timezone
  dateLabel: string; // e.g. Kamis, 19 Februari 2026
  city: CityOption;
  sahur: Date;
  imsak: Date;
  subuh: Date;
  terbit: Date;
  dzuhur: Date;
  ashar: Date;
  maghrib: Date;
  isya: Date;
  entries: PrayerTimeEntry[];
}

export interface HadithQuoteItem {
  id: string;
  dayNumber: number; // 1..30 (or sequential)
  hadithText: string;
  narrator: string; // Perawi, e.g. HR. Bukhari
  hadithNumber: string; // Nomor hadis
  quoteText: string;
  quoteAuthor?: string;
}

export type FontSizeMode = 'normal' | 'large' | 'xlarge';

export interface AlarmPreferences {
  sahurEnabled: boolean; // 60 menit sebelum imsak
  imsakEnabled: boolean;
  subuhEnabled: boolean;
  dzuhurEnabled: boolean;
  asharEnabled: boolean;
  maghribEnabled: boolean;
  isyaEnabled: boolean;
  soundVolume: number; // 0.2 - 1.0
  keepAwakeMode: boolean;
}

export interface ActiveAlarmAlert {
  id: string;
  key: PrayerKey;
  title: string;
  message: string;
  timeStr: string;
}
