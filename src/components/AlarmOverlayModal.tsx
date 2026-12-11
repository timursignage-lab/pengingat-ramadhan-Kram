import React from 'react';
import { BellRing, Clock3, VolumeX } from 'lucide-react';
import { ActiveAlarmAlert } from '../types';

interface AlarmOverlayModalProps {
  alert: ActiveAlarmAlert | null;
  onDismiss: () => void;
  onSnooze: () => void;
}

export const AlarmOverlayModal: React.FC<AlarmOverlayModalProps> = ({
  alert,
  onDismiss,
  onSnooze,
}) => {
  if (!alert) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-950/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-emerald-200 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-900">
          <BellRing className="h-9 w-9" aria-hidden="true" />
        </div>

        <p className="mt-5 text-base font-semibold text-emerald-800 tabular-nums">
          Pukul {alert.timeStr}
        </p>

        <h2
          id="alarm-modal-title"
          className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 text-balance"
        >
          {alert.title}
        </h2>

        <p className="mt-3 text-lg sm:text-xl leading-relaxed text-slate-700">{alert.message}</p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[60px] rounded-2xl bg-emerald-800 px-6 py-4 text-xl font-bold text-white hover:bg-emerald-900 active:scale-[0.99] transition-all flex items-center justify-center gap-3 cursor-pointer"
          >
            <VolumeX className="h-6 w-6" aria-hidden="true" />
            <span>Matikan Alarm</span>
          </button>

          {alert.key === 'sahur' && (
            <button
              type="button"
              onClick={onSnooze}
              className="w-full min-h-[54px] rounded-2xl border border-slate-300 bg-slate-50 px-6 py-3 text-lg font-semibold text-slate-800 hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Clock3 className="h-5 w-5" aria-hidden="true" />
              <span>Ingatkan Lagi 5 Menit</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
