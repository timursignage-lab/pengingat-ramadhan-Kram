import React, { useMemo, useState } from 'react';
import { Check, MapPin, Search } from 'lucide-react';
import { CITIES } from '../data/cities';
import { CityOption, FontSizeMode, TimeZoneLabel } from '../types';
import {
  addDaysToDateKey,
  computeKemenagSchedule,
  formatShortDateIndonesian,
} from '../utils/kemenagSchedule';

interface ScheduleViewProps {
  selectedCity: CityOption;
  onSelectCity: (city: CityOption) => void;
  ramadanStartDate: string;
  todayDateKey: string;
  fontSizeMode: FontSizeMode;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  selectedCity,
  onSelectCity,
  ramadanStartDate,
  todayDateKey,
  fontSizeMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<'ALL' | TimeZoneLabel>('ALL');

  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CITIES.filter((c) => {
      const matchesZone = zoneFilter === 'ALL' || c.zone === zoneFilter;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.province.toLowerCase().includes(q) ||
        c.zone.toLowerCase().includes(q);
      return matchesZone && matchesSearch;
    });
  }, [searchQuery, zoneFilter]);

  const monthSchedule = useMemo(() => {
    return Array.from({ length: 30 }, (_, idx) => {
      const dateKey = addDaysToDateKey(ramadanStartDate, idx);
      const sched = computeKemenagSchedule(selectedCity, dateKey);
      return {
        ramadanDay: idx + 1,
        dateKey,
        shortDate: formatShortDateIndonesian(dateKey),
        sahur: sched.entries.find((e) => e.key === 'sahur')?.timeStr ?? '',
        imsak: sched.entries.find((e) => e.key === 'imsak')?.timeStr ?? '',
        subuh: sched.entries.find((e) => e.key === 'subuh')?.timeStr ?? '',
        dzuhur: sched.entries.find((e) => e.key === 'dzuhur')?.timeStr ?? '',
        ashar: sched.entries.find((e) => e.key === 'ashar')?.timeStr ?? '',
        maghrib: sched.entries.find((e) => e.key === 'maghrib')?.timeStr ?? '',
        isya: sched.entries.find((e) => e.key === 'isya')?.timeStr ?? '',
      };
    });
  }, [selectedCity, ramadanStartDate]);

  const headingClass =
    fontSizeMode === 'xlarge'
      ? 'text-3xl font-extrabold'
      : fontSizeMode === 'large'
        ? 'text-2xl font-bold'
        : 'text-xl font-bold';

  const bodyClass =
    fontSizeMode === 'xlarge'
      ? 'text-lg'
      : fontSizeMode === 'large'
        ? 'text-base sm:text-lg'
        : 'text-base';

  return (
    <div className="space-y-8">
      {/* Bagian 1: Pilih Kota */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className={`${headingClass} text-slate-900`}>Pilih Kota / Kabupaten</h2>
            <p className={`mt-1 ${bodyClass} text-slate-600`}>
              Kota aktif saat ini: <strong className="text-emerald-900">{selectedCity.name}</strong> ({selectedCity.zone})
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama kota atau provinsi (misal: Jayapura, Makassar, Jakarta)..."
              aria-label="Cari kota"
              className="w-full min-h-[52px] pl-12 pr-4 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-base sm:text-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1 p-1.5 bg-slate-100 rounded-2xl shrink-0">
            {(['ALL', 'WIT', 'WITA', 'WIB'] as const).map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setZoneFilter(zone)}
                className={`min-h-[44px] px-4 rounded-xl text-base font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  zoneFilter === zone
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {zone === 'ALL' ? 'Semua' : zone}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-200">
          {filteredCities.length === 0 ? (
            <p className="p-5 text-base text-slate-600">
              Kota tidak ditemukan. Coba kata kunci lain.
            </p>
          ) : (
            filteredCities.map((city) => {
              const isSelected = city.id === selectedCity.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`w-full min-h-[56px] px-5 py-3 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MapPin
                      className={`w-5 h-5 shrink-0 ${
                        isSelected ? 'text-emerald-800' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-slate-900 truncate">{city.name}</p>
                      <p className="text-sm text-slate-600 truncate">
                        {city.province} · {city.zone}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800 shrink-0">
                      <Check className="w-5 h-5" aria-hidden="true" />
                      Dipilih
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Bagian 2: Jadwal Imsakiyah 30 Hari Ramadan */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200">
          <h2 className={`${headingClass} text-slate-900`}>
            Jadwal Imsakiyah 30 Hari Ramadan
          </h2>
          <p className={`mt-1 ${bodyClass} text-slate-600`}>
            {selectedCity.name} ({selectedCity.zone}) · Metode Kemenag RI · Sahur 60 menit sebelum Imsak
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm sm:text-base font-bold">
                <th className="py-4 px-4">Ramadan</th>
                <th className="py-4 px-4">Tanggal</th>
                <th className="py-4 px-4 text-emerald-900">Sahur</th>
                <th className="py-4 px-4">Imsak</th>
                <th className="py-4 px-4">Subuh</th>
                <th className="py-4 px-4">Dzuhur</th>
                <th className="py-4 px-4">Ashar</th>
                <th className="py-4 px-4 text-emerald-900">Maghrib</th>
                <th className="py-4 px-4">Isya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base sm:text-lg tabular-nums">
              {monthSchedule.map((row) => {
                const isToday = row.dateKey === todayDateKey;
                return (
                  <tr
                    key={row.ramadanDay}
                    className={isToday ? 'bg-emerald-50 font-bold text-emerald-950' : 'text-slate-800'}
                  >
                    <td className="py-3.5 px-4">
                      Hari {row.ramadanDay}
                      {isToday && ' (Hari Ini)'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-normal text-base">
                      {row.shortDate}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-800">{row.sahur}</td>
                    <td className="py-3.5 px-4">{row.imsak}</td>
                    <td className="py-3.5 px-4">{row.subuh}</td>
                    <td className="py-3.5 px-4">{row.dzuhur}</td>
                    <td className="py-3.5 px-4">{row.ashar}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-800">{row.maghrib}</td>
                    <td className="py-3.5 px-4">{row.isya}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
