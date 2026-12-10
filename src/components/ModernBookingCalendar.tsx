import { useState, useEffect, type FormEvent } from 'react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Globe,
  Lock,
  Mail,
  Video,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { usePortfolio } from '../context/PortfolioContext';
import { UI_COPY } from '../i18n/translations';

const TIMEZONES = [
  'Africa/Lubumbashi',
  'Africa/Kinshasa',
  'Europe/Paris',
  'Europe/Brussels',
  'Africa/Abidjan',
  'America/Montreal',
  'UTC',
];

const SLOTS_24H = ['09:00', '09:30', '10:30', '11:30', '14:00', '15:30', '16:30', '17:30'];

function formatSlotLabel(slot24: string, format: '12h' | '24h'): string {
  if (format === '24h') return slot24;
  const [hh, mm] = slot24.split(':').map(Number);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${mm.toString().padStart(2, '0')} ${suffix}`;
}

function getNextBusinessDay(from: Date): Date {
  const candidate = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (candidate.getDay() === 0 || candidate.getDay() === 6) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

function toDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function ModernBookingCalendar() {
  const { profile, fullName, language, notify } = usePortfolio();
  const copy = UI_COPY[language].booking;

  const today = new Date();
  const minMonthDate = new Date(today.getFullYear(), today.getMonth(), 1);
  const initialSelected = getNextBusinessDay(today);

  const [viewDate, setViewDate] = useState(
    () => new Date(initialSelected.getFullYear(), initialSelected.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<Date>(initialSelected);
  const [selectedSlot, setSelectedSlot] = useState<string>(SLOTS_24H[1]);
  const [timeFormat, setTimeFormat] = useState<'12h' | '24h'>('24h');
  const [timezone, setTimezone] = useState<string>(TIMEZONES[0]);
  const [step, setStep] = useState<'slots' | 'details' | 'confirmed'>('slots');

  const [bookedSlotKeys, setBookedSlotKeys] = useState<Set<string>>(() => new Set());
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [deliveredViaEmail, setDeliveredViaEmail] = useState(false);

  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [projectTopic, setProjectTopic] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    let active = true;
    let serverKeys: string[] = [];
    let cloudKeys: string[] = [];

    const mergeAndUpdate = () => {
      if (!active) return;
      setBookedSlotKeys(new Set([...serverKeys, ...cloudKeys]));
    };

    const loadServerBookings = () => {
      fetch('/api/bookings')
        .then((res) =>
          res.ok && res.headers.get('content-type')?.includes('application/json')
            ? res.json()
            : null
        )
        .then((data: { bookedSlots?: Array<{ dateKey: string; slot: string }> } | null) => {
          if (!active || !data?.bookedSlots) return;
          serverKeys = data.bookedSlots.map((b) => `${b.dateKey}|${b.slot}`);
          mergeAndUpdate();
        })
        .catch(() => {
          // Ignore network error gracefully
        });
    };

    loadServerBookings();
    window.addEventListener('portfolio:bookings-updated', loadServerBookings);

    const slotsQuery = query(collection(db, 'bookedSlots'), limit(250));
    const unsubscribeSlots = onSnapshot(
      slotsQuery,
      (snapshot) => {
        if (!active) return;
        cloudKeys = snapshot.docs
          .map((d) => {
            const data = d.data() as { dateKey?: string; slot?: string };
            return data.dateKey && data.slot ? `${data.dateKey}|${data.slot}` : '';
          })
          .filter(Boolean);
        mergeAndUpdate();
      },
      () => {
        // Fallback silently to server bookings if Firestore offline
      }
    );

    return () => {
      active = false;
      window.removeEventListener('portfolio:bookings-updated', loadServerBookings);
      unsubscribeSlots();
    };
  }, []);

  const selectedDateKey = toDateKey(selectedDate);

  // Auto-advance selected slot if the current one becomes booked on this date
  useEffect(() => {
    if (bookedSlotKeys.has(`${selectedDateKey}|${selectedSlot}`)) {
      const firstFree = SLOTS_24H.find((s) => !bookedSlotKeys.has(`${selectedDateKey}|${s}`));
      if (firstFree) {
        setSelectedSlot(firstFree);
      }
    }
  }, [bookedSlotKeys, selectedDateKey, selectedSlot]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const canGoPrev =
    year > minMonthDate.getFullYear() ||
    (year === minMonthDate.getFullYear() && month > minMonthDate.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const isDaySelectable = (dayNum: number) => {
    const candidate = new Date(year, month, dayNum);
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const dow = candidate.getDay();
    return candidate >= startOfToday && dow !== 0 && dow !== 6;
  };

  const formattedSelectedHeader = `${copy.shortDays[selectedDate.getDay()]} ${selectedDate.getDate()}${
    language === 'fr' && selectedDate.getDate() === 1 ? 'er' : ''
  } ${copy.months[selectedDate.getMonth()]}`;

  const currentSlotTaken = bookedSlotKeys.has(`${selectedDateKey}|${selectedSlot}`);

  const handleConfirmSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = visitorName.trim().slice(0, 80);
    const cleanEmail = visitorEmail.trim().slice(0, 120);
    const cleanTopic = projectTopic.trim().slice(0, 240);
    const cleanTimezone = timezone.trim().slice(0, 64) || 'UTC';
    if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || submitting) {
      setBookingError(
        language === 'en'
          ? 'Please enter a valid name and email address.'
          : 'Veuillez renseigner un nom et une adresse email valides.'
      );
      return;
    }
    setBookingError(null);
    setSubmitting(true);

    const slotDocId = `${selectedDateKey}_${selectedSlot.replace(':', '-')}`;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'bookedSlots', slotDocId), {
        dateKey: selectedDateKey,
        slot: selectedSlot,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'bookings', slotDocId), {
        dateKey: selectedDateKey,
        slot: selectedSlot,
        timezone: cleanTimezone,
        visitorName: cleanName,
        visitorEmail: cleanEmail,
        ...(cleanTopic ? { topic: cleanTopic } : {}),
        createdAt: serverTimestamp(),
      });
      await batch.commit();

      // Best-effort email notification & server mirror
      let emailSent = false;
      try {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dateKey: selectedDateKey,
            slot: selectedSlot,
            timezone: cleanTimezone,
            visitorName: cleanName,
            visitorEmail: cleanEmail,
            topic: cleanTopic,
          }),
        });
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const payload = (await res.json()) as { deliveredViaEmail?: boolean };
          emailSent = Boolean(payload.deliveredViaEmail);
        }
      } catch {
        // Cloud booking already committed safely
      }

      setBookedSlotKeys((prev) => new Set(prev).add(`${selectedDateKey}|${selectedSlot}`));
      setDeliveredViaEmail(emailSent);
      setStep('confirmed');
      notify(copy.confirmedSaved);
    } catch (err) {
      const existingSnap = await getDoc(doc(db, 'bookedSlots', slotDocId)).catch(() => null);
      if (existingSnap?.exists()) {
        setBookedSlotKeys((prev) => new Set(prev).add(`${selectedDateKey}|${selectedSlot}`));
        setBookingError(
          language === 'en'
            ? 'This time slot was just booked. Please pick another time.'
            : 'Ce créneau vient d’être réservé. Choisissez un autre horaire.'
        );
        setStep('slots');
      } else {
        const code = (err as { code?: string })?.code ?? '';
        setBookingError(
          code === 'permission-denied'
            ? language === 'en'
              ? 'Invalid booking details or slot unavailable.'
              : 'Créneau indisponible ou informations invalides.'
            : language === 'en'
              ? 'Network error — please try again.'
              : 'Erreur réseau — veuillez réessayer.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadIcs = () => {
    const [hh, mm] = selectedSlot.split(':').map(Number);
    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      hh,
      mm,
      0
    );
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const toIcsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Portfolio Booking//FR',
      'BEGIN:VEVENT',
      `UID:${Date.now()}@portfolio`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(start)}`,
      `DTEND:${toIcsDate(end)}`,
      `SUMMARY:${copy.meetingTitle} — ${fullName}`,
      `DESCRIPTION:${projectTopic || copy.icsDefaultTopic} (${timezone})`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-${selectedDateKey}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mailtoSubject = encodeURIComponent(
    `${copy.meetingTitle} · ${formattedSelectedHeader} (${formatSlotLabel(selectedSlot, timeFormat)})`
  );
  const mailtoBody = encodeURIComponent(
    `${fullName},\n\n- Date: ${selectedDateKey}\n- Time: ${formatSlotLabel(selectedSlot, timeFormat)} (${timezone})\n- Name: ${visitorName}\n- Email: ${visitorEmail}\n- Topic: ${projectTopic || '-'}`
  );

  return (
    <div className="mt-8 rounded-[24px] border border-[#121212]/12 bg-[#ffffff] p-2.5 shadow-[0_28px_70px_-35px_rgba(13,17,23,0.3)] md:p-4">
      <div className="grid overflow-hidden rounded-[18px] border border-white/10 bg-[#121212] text-[#fafafa] lg:grid-cols-[280px_1fr_300px]">
        {/* Column 1: Host Info & Timezone */}
        <div className="flex flex-col justify-between border-b border-white/10 p-6 lg:border-b-0 lg:border-r">
          <div>
            <div className="size-11 overflow-hidden rounded-full border border-white/15 bg-[#1e2026]">
              {!avatarError && profile.portraitImage ? (
                <img
                  src={profile.portraitImage}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="grid h-full w-full place-items-center font-mono text-xs font-bold text-[#f0b90b]">
                  RDV
                </span>
              )}
            </div>

            <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-white/60">
              {fullName}
            </p>
            <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#fafafa]">
              {copy.meetingTitle}
            </h3>

            <ul className="mt-6 space-y-3.5 text-sm text-white/80">
              <li className="flex items-center gap-3">
                <Clock className="size-4 shrink-0 text-white/55" aria-hidden="true" />
                <span>{copy.duration}</span>
              </li>
              <li className="flex items-center gap-3">
                <Video className="size-4 shrink-0 text-white/55" aria-hidden="true" />
                <span>{copy.platform}</span>
              </li>
              <li className="flex items-center gap-3">
                <Globe className="size-4 shrink-0 text-white/55" aria-hidden="true" />
                <label htmlFor="booking-timezone" className="sr-only">
                  {copy.timezoneLabel}
                </label>
                <select
                  id="booking-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full cursor-pointer rounded-md bg-transparent py-1 text-sm font-medium text-[#fafafa] focus:bg-[#1e2026] focus:outline-none"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz} className="bg-[#161b22] text-[#fafafa]">
                      {tz}
                    </option>
                  ))}
                </select>
              </li>
            </ul>
          </div>

          <p className="mt-6 border-t border-white/10 pt-4 font-mono text-[11px] text-white/50">
            {copy.weekdaysNote}
          </p>
        </div>

        {/* Column 2: Interactive Monthly Grid */}
        <div className="border-b border-white/10 p-6 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-base font-bold capitalize text-[#fafafa]">
              {copy.months[month]}{' '}
              <span className="font-normal text-white/60 tabular-nums">{year}</span>
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={!canGoPrev}
                aria-label={copy.prevMonth}
                className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-[#161b22] text-white/80 transition-colors hover:border-white/30 hover:text-[#fafafa] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label={copy.nextMonth}
                className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-[#161b22] text-white/80 transition-colors hover:border-white/30 hover:text-[#fafafa]"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-1 text-center font-mono text-[11px] font-medium text-white/50">
            {copy.weekdays.map((day) => (
              <span key={day} className="py-1.5">
                {day}
              </span>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <span key={`empty-${idx}`} aria-hidden="true" className="aspect-square" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateObj = new Date(year, month, dayNum);
              const selectable = isDaySelectable(dayNum);
              const selected = isSameDay(dateObj, selectedDate);
              const isToday = isSameDay(dateObj, today);

              return (
                <button
                  key={dayNum}
                  type="button"
                  disabled={!selectable}
                  onClick={() => {
                    setSelectedDate(dateObj);
                    setBookingError(null);
                    if (step === 'confirmed') setStep('slots');
                  }}
                  aria-label={`${dayNum} ${copy.months[month]} ${year}`}
                  aria-pressed={selected}
                  className={`relative flex aspect-square items-center justify-center rounded-xl font-mono text-sm tabular-nums transition-colors ${
                    selected
                      ? 'bg-[#fafafa] font-bold text-[#121212] shadow-sm'
                      : selectable
                        ? 'bg-[#1e2026]/80 font-medium text-[#fafafa] hover:bg-[#2a2d36] hover:text-[#f0b90b]'
                        : 'cursor-not-allowed text-white/25'
                  }`}
                >
                  <span>{dayNum}</span>
                  {isToday && !selected && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1.5 size-1 rounded-full bg-[#f0b90b]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 3: Time Slots + Server Availability + Booking Form */}
        <div className="flex flex-col justify-between bg-[#161b22] p-6">
          {step === 'slots' && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-[#fafafa]">
                    {formattedSelectedHeader}
                  </p>
                  <div
                    role="group"
                    aria-label={copy.timeFormatLabel}
                    className="inline-flex rounded-lg border border-white/10 bg-[#0d1117] p-0.5 font-mono text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => setTimeFormat('12h')}
                      className={`rounded-md px-2 py-1 transition-colors ${
                        timeFormat === '12h'
                          ? 'bg-[#1e2026] font-bold text-[#fafafa]'
                          : 'text-white/55 hover:text-[#fafafa]'
                      }`}
                    >
                      12 h
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeFormat('24h')}
                      className={`rounded-md px-2 py-1 transition-colors ${
                        timeFormat === '24h'
                          ? 'bg-[#1e2026] font-bold text-[#fafafa]'
                          : 'text-white/55 hover:text-[#fafafa]'
                      }`}
                    >
                      24 h
                    </button>
                  </div>
                </div>

                {bookingError && (
                  <p className="mt-3 rounded-lg border border-[#FF0000]/50 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa]">
                    {bookingError}
                  </p>
                )}

                <div className="mt-4 grid max-h-[270px] gap-2 overflow-y-auto pr-1">
                  {SLOTS_24H.map((slot) => {
                    const isBooked = bookedSlotKeys.has(`${selectedDateKey}|${slot}`);
                    const active = selectedSlot === slot && !isBooked;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => {
                          setSelectedSlot(slot);
                          setBookingError(null);
                        }}
                        className={`flex items-center justify-between rounded-xl border px-4 py-2.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                          isBooked
                            ? 'cursor-not-allowed border-white/5 bg-[#0d1117]/40 text-white/30'
                            : active
                              ? 'border-[#f0b90b] bg-[#f0b90b] text-[#0d1117]'
                              : 'border-white/10 bg-[#0d1117] text-[#fafafa] hover:border-white/30'
                        }`}
                      >
                        <span>{formatSlotLabel(slot, timeFormat)}</span>
                        {isBooked ? (
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <Lock className="size-3" aria-hidden="true" />
                            <span>{copy.reservedTag}</span>
                          </span>
                        ) : (
                          active && <span>{copy.selectedTag}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={currentSlotTaken}
                onClick={() => setStep('details')}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#fafafa] px-5 py-3 text-xs font-bold text-[#121212] transition-colors hover:bg-[#f0b90b] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CalendarCheck2 className="size-4" aria-hidden="true" />
                <span>
                  {copy.continueBtn} ({formatSlotLabel(selectedSlot, timeFormat)})
                </span>
              </button>
            </>
          )}

          {step === 'details' && (
            <form onSubmit={handleConfirmSubmit} className="flex h-full flex-col justify-between">
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setStep('slots')}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-white/65 hover:text-[#f0b90b]"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>{copy.changeSlot}</span>
                </button>

                <div className="rounded-xl border border-white/10 bg-[#0d1117] px-3.5 py-2.5 font-mono text-xs text-[#f0b90b]">
                  {formattedSelectedHeader} · {formatSlotLabel(selectedSlot, timeFormat)}
                </div>

                {bookingError && (
                  <p className="rounded-lg border border-[#FF0000]/50 bg-[#0d1117] px-3 py-2 text-xs text-[#fafafa]">
                    {bookingError}
                  </p>
                )}

                <div>
                  <label htmlFor="cal-name" className="block text-xs font-medium text-white/80">
                    {copy.nameLabel}
                  </label>
                  <input
                    id="cal-name"
                    type="text"
                    required
                    minLength={2}
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cal-email" className="block text-xs font-medium text-white/80">
                    {copy.emailLabel}
                  </label>
                  <input
                    id="cal-email"
                    type="email"
                    required
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                    placeholder={copy.emailPlaceholder}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cal-topic" className="block text-xs font-medium text-white/80">
                    {copy.topicLabel}
                  </label>
                  <input
                    id="cal-topic"
                    type="text"
                    value={projectTopic}
                    onChange={(e) => setProjectTopic(e.target.value)}
                    placeholder={copy.topicPlaceholder}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0d1117] px-3 py-2 text-sm text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 w-full rounded-full bg-[#f0b90b] px-5 py-3 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500] disabled:opacity-60"
              >
                {submitting ? copy.confirmingBtn : copy.confirmBtn}
              </button>
            </form>
          )}

          {step === 'confirmed' && (
            <div className="flex h-full flex-col justify-between">
              <div>
                <CheckCircle2 className="size-9 text-[#00FF00]" aria-hidden="true" />
                <h4 className="mt-3 font-display text-lg font-bold text-[#fafafa]">
                  {copy.confirmedTitle}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                  {formattedSelectedHeader} · {formatSlotLabel(selectedSlot, timeFormat)} ({timezone})
                  — {visitorName}.
                </p>
                <p className="mt-2 font-mono text-[11px] text-[#f0b90b]">
                  {deliveredViaEmail ? copy.confirmedMailNote : copy.confirmedSaved}
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#fafafa] px-4 py-2.5 text-xs font-bold text-[#121212] hover:bg-[#f0b90b]"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{copy.downloadIcs}</span>
                </button>
                {/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(profile.email.trim()) && (
                  <a
                    href={`mailto:${profile.email.trim()}?subject=${mailtoSubject}&body=${mailtoBody}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#0d1117] px-4 py-2.5 text-xs font-semibold text-[#fafafa] hover:border-[#f0b90b] hover:text-[#f0b90b]"
                  >
                    <Mail className="size-3.5" aria-hidden="true" />
                    <span>{copy.sendEmailFallback}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setStep('slots')}
                  className="w-full rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/75 hover:text-[#fafafa]"
                >
                  {copy.newSlotBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
