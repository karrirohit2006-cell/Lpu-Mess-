import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, MapPin, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cancelMealBooking, getBookingsForUser } from '../services/dataService';

export const MyBookingsPage: React.FC = () => {
  const { session, refreshTrigger, notifyDataChanged } = useAuth();
  const [message, setMessage] = useState<string | null>(null);

  const bookings = useMemo(
    () => (session ? getBookingsForUser(session.userId) : []),
    [session, refreshTrigger]
  );

  const handleCancel = (bookingId: string) => {
    try {
      cancelMealBooking(session, bookingId);
      setMessage(`Booking ${bookingId} cancelled and slot capacity updated.`);
      notifyDataChanged();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to cancel booking.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">My Meal Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View your confirmed and past meal-slot reservations across campus messes.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
        >
          Book Another Slot
        </Link>
      </div>

      {message && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          {message}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CalendarCheck className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#0F172A]">No meal bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Select a mess from the dashboard to reserve a 30-minute meal slot.
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-block rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white"
          >
            Explore Messes
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                    {b.id}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      b.status === 'Confirmed'
                        ? 'bg-[#DCFCE7] text-[#14532D]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {b.status}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{b.date}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {b.messName} — {b.meal}
                </h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#15803D]" />
                    {b.timeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
                    Mess ID: {b.messId}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/mess/${b.messId}`}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Mess
                </Link>
                {b.status === 'Confirmed' && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
