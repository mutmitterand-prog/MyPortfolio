import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  ShieldCheck,
  Lock,
  Unlock,
  RefreshCw,
  Trash2,
  Mail,
  Calendar,
  Eye,
  EyeOff,
  Clock,
  MessageSquare,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { usePortfolio } from '../context/PortfolioContext';

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface InboxBooking {
  id: string;
  dateKey: string;
  slot: string;
  timezone: string;
  visitorName: string;
  visitorEmail: string;
  topic: string;
  createdAt: string;
}

type InboxSection = 'messages' | 'bookings';

function buildSafeMailto(rawEmail: string): string | null {
  const cleaned = rawEmail.replace(/[\r\n\s]/g, '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
    return null;
  }
  return `mailto:${cleaned}`;
}

function formatTimestamp(iso: string, locale: 'fr' | 'en'): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(locale === 'en' ? 'en-US' : 'fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function toIsoString(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val) {
    try {
      return (val as Timestamp).toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

export function OwnerInboxTab({
  verifiedToken,
  onLockRequest,
}: {
  verifiedToken?: string | null;
  onLockRequest?: () => void;
}) {
  const { language, notify, isOwnerAuthenticated } = usePortfolio();
  const isEn = language === 'en';

  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  // Stored exclusively in React memory — never persisted in localStorage or sessionStorage
  const [localToken, setLocalToken] = useState<string | null>(null);
  const activeToken = verifiedToken ?? localToken;
  const hasSession = isOwnerAuthenticated || Boolean(activeToken);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [section, setSection] = useState<InboxSection>('messages');
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [bookings, setBookings] = useState<InboxBooking[]>([]);

  const fetchServerInbox = useCallback(
    async (bearerToken: string, isRefresh = false) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const response = await fetch('/api/inbox', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${bearerToken}`,
          },
        });
        const ct = (response.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('application/json')) {
          setErrorMsg(
            isEn
              ? 'Server token login is unavailable on static hosting. Sign in with Google.'
              : 'Connexion par jeton indisponible sur hébergement statique. Utilisez Google.'
          );
          return;
        }
        const data = (await response.json().catch(() => ({}))) as {
          messages?: InboxMessage[];
          bookings?: InboxBooking[];
          error?: string;
        };

        if (!response.ok) {
          if (response.status === 401) {
            setLocalToken(null);
            setMessages([]);
            setBookings([]);
            onLockRequest?.();
            setErrorMsg(
              isEn
                ? 'Invalid token. Check your ADMIN_INBOX_TOKEN secret.'
                : 'Jeton invalide. Vérifiez votre secret ADMIN_INBOX_TOKEN.'
            );
            return;
          }
          setErrorMsg(
            data.error ||
              (isEn ? 'Unable to open the protected inbox.' : 'Impossible d’ouvrir la boîte.')
          );
          return;
        }

        if (!verifiedToken) {
          setLocalToken(bearerToken);
        }
        setTokenInput('');
        if (!isOwnerAuthenticated) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
          setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        }
        if (isRefresh) {
          notify(isEn ? 'Inbox refreshed.' : 'Boîte de réception actualisée.');
        }
      } catch {
        setErrorMsg(
          isEn ? 'Network error while contacting server.' : 'Erreur réseau lors de la connexion.'
        );
      } finally {
        setLoading(false);
      }
    },
    [isEn, isOwnerAuthenticated, notify, onLockRequest, verifiedToken]
  );

  // Real-time Firestore subscriptions when signed in as verified Google owner
  useEffect(() => {
    if (!isOwnerAuthenticated) return;
    setLoading(true);
    setErrorMsg(null);

    const msgQuery = query(
      collection(db, 'contactMessages'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const bookingQuery = query(
      collection(db, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubMessages = onSnapshot(
      msgQuery,
      (snap) => {
        const list: InboxMessage[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            name: String(data.name ?? ''),
            email: String(data.email ?? ''),
            subject: String(data.subject ?? ''),
            message: String(data.message ?? ''),
            createdAt: toIsoString(data.createdAt),
          };
        });
        setMessages(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    const unsubBookings = onSnapshot(
      bookingQuery,
      (snap) => {
        const list: InboxBooking[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            dateKey: String(data.dateKey ?? ''),
            slot: String(data.slot ?? ''),
            timezone: String(data.timezone ?? 'UTC'),
            visitorName: String(data.visitorName ?? ''),
            visitorEmail: String(data.visitorEmail ?? ''),
            topic: String(data.topic ?? ''),
            createdAt: toIsoString(data.createdAt),
          };
        });
        setBookings(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => {
      unsubMessages();
      unsubBookings();
    };
  }, [isOwnerAuthenticated]);

  useEffect(() => {
    if (verifiedToken && !isOwnerAuthenticated) {
      fetchServerInbox(verifiedToken, false);
    }
  }, [verifiedToken, isOwnerAuthenticated, fetchServerInbox]);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setErrorMsg(
        isEn ? 'Enter your admin inbox token.' : 'Saisissez votre jeton d’accès privé.'
      );
      return;
    }
    await fetchServerInbox(trimmed, false);
  };

  const handleLock = () => {
    setLocalToken(null);
    setTokenInput('');
    setMessages([]);
    setBookings([]);
    setErrorMsg(null);
    onLockRequest?.();
    notify(isEn ? 'Inbox locked.' : 'Espace privé verrouillé.');
  };

  const handleDeleteMessage = async (id: string) => {
    if (!hasSession || deletingId) return;
    setDeletingId(id);
    try {
      if (isOwnerAuthenticated) {
        await deleteDoc(doc(db, 'contactMessages', id));
      }
      if (activeToken) {
        await fetch(`/api/inbox/messages/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${activeToken}` },
        }).catch(() => undefined);
      }
      setMessages((prev) => prev.filter((item) => item.id !== id));
      notify(isEn ? 'Message deleted.' : 'Message supprimé.');
    } catch {
      notify(isEn ? 'Failed to delete message.' : 'Impossible de supprimer ce message.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!hasSession || deletingId) return;
    setDeletingId(id);
    try {
      if (isOwnerAuthenticated) {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'bookings', id));
        batch.delete(doc(db, 'bookedSlots', id));
        await batch.commit();
      }
      if (activeToken) {
        await fetch(`/api/inbox/bookings/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${activeToken}` },
        }).catch(() => undefined);
      }
      setBookings((prev) => prev.filter((item) => item.id !== id));
      window.dispatchEvent(new CustomEvent('portfolio:bookings-updated'));
      notify(
        isEn
          ? 'Booking removed and calendar slot freed.'
          : 'Rendez-vous supprimé et créneau libéré.'
      );
    } catch {
      notify(isEn ? 'Failed to remove booking.' : 'Impossible de supprimer ce rendez-vous.');
    } finally {
      setDeletingId(null);
    }
  };

  if (!hasSession) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#f0b90b]/30 bg-[#0d1117] p-5">
          <div className="flex items-start gap-3">
            <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0b90b]/15 text-[#f0b90b]">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#fafafa]">
                {isEn ? 'Protected Owner Inbox' : 'Boîte de réception protégée'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                {isEn
                  ? 'Enter your private ADMIN_INBOX_TOKEN to read saved messages and bookings. Nothing is saved in browser storage.'
                  : 'Saisissez votre jeton privé ADMIN_INBOX_TOKEN pour consulter les messages et rendez-vous enregistrés. Le jeton reste uniquement en mémoire vive et n’est jamais stocké dans le navigateur.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="inbox-token-input"
                className="block font-mono text-[11px] text-white/70"
              >
                ADMIN_INBOX_TOKEN
              </label>
              <div className="relative mt-1">
                <input
                  id="inbox-token-input"
                  type={showToken ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={isEn ? 'Paste your secret token...' : 'Collez votre jeton secret...'}
                  className="w-full rounded-xl border border-white/15 bg-[#161b22] py-2.5 pl-3 pr-10 font-mono text-xs text-[#fafafa] placeholder:text-white/35 focus:border-[#f0b90b] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={
                    showToken
                      ? isEn
                        ? 'Hide token'
                        : 'Masquer le jeton'
                      : isEn
                        ? 'Show token'
                        : 'Afficher le jeton'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/55 hover:text-[#f0b90b]"
                >
                  {showToken ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f0b90b] px-4 py-2.5 text-xs font-bold text-[#0d1117] transition-colors hover:bg-[#FFA500] disabled:opacity-60"
            >
              <Unlock className="size-4" aria-hidden="true" />
              <span>
                {loading
                  ? isEn
                    ? 'Verifying...'
                    : 'Vérification...'
                  : isEn
                    ? 'Unlock Inbox'
                    : 'Déverrouiller la boîte'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Security Session Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-emerald-400" aria-hidden="true" />
          <span className="text-xs font-semibold text-emerald-200">
            {isEn ? 'Unlocked · Memory session only' : 'Déverrouillée · Session en mémoire'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              if (isOwnerAuthenticated) {
                notify(
                  isEn
                    ? 'Synced live with Cloud Firestore.'
                    : 'Synchronisé en temps réel avec le cloud.'
                );
              } else if (activeToken) {
                void fetchServerInbox(activeToken, true);
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0d1117] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:text-[#f0b90b] disabled:opacity-60"
          >
            <RefreshCw
              className={`size-3 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isEn ? 'Refresh' : 'Actualiser'}</span>
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0d1117] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:text-red-300"
          >
            <Lock className="size-3" aria-hidden="true" />
            <span>{isEn ? 'Lock' : 'Verrouiller'}</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation: Messages vs Bookings */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSection('messages')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            section === 'messages'
              ? 'border-[#f0b90b] bg-[#f0b90b]/15 text-[#f0b90b]'
              : 'border-white/10 bg-[#0d1117] text-white/75 hover:text-[#fafafa]'
          }`}
        >
          <MessageSquare className="size-3.5" aria-hidden="true" />
          <span>
            {isEn ? 'Messages' : 'Messages'} ({messages.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSection('bookings')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            section === 'bookings'
              ? 'border-[#f0b90b] bg-[#f0b90b]/15 text-[#f0b90b]'
              : 'border-white/10 bg-[#0d1117] text-white/75 hover:text-[#fafafa]'
          }`}
        >
          <Calendar className="size-3.5" aria-hidden="true" />
          <span>
            {isEn ? 'Bookings' : 'Rendez-vous'} ({bookings.length})
          </span>
        </button>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          {errorMsg}
        </p>
      )}

      {/* Messages List */}
      {section === 'messages' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0d1117] p-6 text-center">
              <Mail className="mx-auto size-6 text-white/35" aria-hidden="true" />
              <p className="mt-2 text-xs text-white/65">
                {isEn ? 'No messages received yet.' : 'Aucun message reçu pour le moment.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const mailtoHref = buildSafeMailto(msg.email);
              return (
                <article
                  key={msg.id}
                  className="space-y-2 rounded-xl border border-white/10 bg-[#0d1117] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#fafafa]">{msg.name}</p>
                      {mailtoHref ? (
                        <a
                          href={mailtoHref}
                          className="block truncate font-mono text-[11px] text-[#f0b90b] hover:underline"
                        >
                          {msg.email}
                        </a>
                      ) : (
                        <p className="truncate font-mono text-[11px] text-white/65">{msg.email}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === msg.id}
                      onClick={() => handleDeleteMessage(msg.id)}
                      aria-label={isEn ? 'Delete message' : 'Supprimer le message'}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#161b22] text-white/60 hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="rounded-lg bg-[#161b22] px-2.5 py-1.5 text-xs font-semibold text-white/90">
                    {msg.subject}
                  </p>

                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-white/75">
                    {msg.message}
                  </p>

                  <div className="flex items-center gap-1.5 pt-1 font-mono text-[10px] text-white/45">
                    <Clock className="size-3" aria-hidden="true" />
                    <span>{formatTimestamp(msg.createdAt, language)}</span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Bookings List */}
      {section === 'bookings' && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0d1117] p-6 text-center">
              <Calendar className="mx-auto size-6 text-white/35" aria-hidden="true" />
              <p className="mt-2 text-xs text-white/65">
                {isEn ? 'No bookings scheduled yet.' : 'Aucun rendez-vous réservé pour le moment.'}
              </p>
            </div>
          ) : (
            bookings.map((booking) => {
              const mailtoHref = buildSafeMailto(booking.visitorEmail);
              return (
                <article
                  key={booking.id}
                  className="space-y-2 rounded-xl border border-white/10 bg-[#0d1117] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#f0b90b] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0d1117]">
                        {booking.dateKey} · {booking.slot}
                      </span>
                      <span className="font-mono text-[10px] text-white/55">
                        {booking.timezone}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === booking.id}
                      onClick={() => handleDeleteBooking(booking.id)}
                      aria-label={isEn ? 'Cancel booking' : 'Annuler ce rendez-vous'}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#161b22] text-white/60 hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#fafafa]">{booking.visitorName}</p>
                    {mailtoHref ? (
                      <a
                        href={mailtoHref}
                        className="block truncate font-mono text-[11px] text-[#f0b90b] hover:underline"
                      >
                        {booking.visitorEmail}
                      </a>
                    ) : (
                      <p className="truncate font-mono text-[11px] text-white/65">
                        {booking.visitorEmail}
                      </p>
                    )}
                  </div>

                  {booking.topic && (
                    <p className="rounded-lg bg-[#161b22] px-2.5 py-1.5 text-xs text-white/80">
                      {booking.topic}
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 pt-1 font-mono text-[10px] text-white/45">
                    <Clock className="size-3" aria-hidden="true" />
                    <span>{formatTimestamp(booking.createdAt, language)}</span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
