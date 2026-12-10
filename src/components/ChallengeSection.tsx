import { useState, useEffect, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Play,
  Trophy,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Lightbulb,
  X,
  Send,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { DEBUG_BUGS, type DebugBug } from '../config/portfolioConfig';
import { usePortfolio } from '../context/PortfolioContext';
import { useBodyScrollLock } from '../hooks/usePortfolioHooks';
import { UI_COPY } from '../i18n/translations';
import { Reveal } from './Reveal';

interface ServerHallEntry {
  id: string;
  name: string;
  role: string;
  score: number;
  solvedCount: number;
  durationSeconds: number;
}

export function ChallengeSection() {
  const { profile, fullName, language, notify } = usePortfolio();
  const copy = UI_COPY[language].challenge;

  const [modalOpen, setModalOpen] = useState(false);
  const [activeBugIndex, setActiveBugIndex] = useState(0);
  const [codeByBug, setCodeByBug] = useState<Record<number, string>>(() =>
    Object.fromEntries(DEBUG_BUGS.map((b) => [b.id, b.initialCode]))
  );
  const [solvedBugs, setSolvedBugs] = useState<Record<number, boolean>>({});
  const [showHint, setShowHint] = useState<Record<number, boolean>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [serverEntries, setServerEntries] = useState<ServerHallEntry[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [submittingScore, setSubmittingScore] = useState(false);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  useBodyScrollLock(modalOpen);

  useEffect(() => {
    let active = true;
    const q = query(collection(db, 'hallOfFame'), orderBy('score', 'desc'), limit(12));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!active) return;
        const rows: ServerHallEntry[] = snapshot.docs
          .map((d) => {
            const data = d.data() as Partial<ServerHallEntry>;
            return {
              id: d.id,
              name: typeof data.name === 'string' ? data.name : 'Anonyme',
              role: typeof data.role === 'string' ? data.role : '',
              score: typeof data.score === 'number' ? data.score : 0,
              solvedCount: typeof data.solvedCount === 'number' ? data.solvedCount : 0,
              durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 1,
            };
          })
          .sort((a, b) =>
            b.score !== a.score ? b.score - a.score : a.durationSeconds - b.durationSeconds
          );

        if (rows.length > 0) {
          setServerEntries(rows);
        } else {
          fetch('/api/hall-of-fame')
            .then((res) =>
              res.ok && res.headers.get('content-type')?.includes('application/json')
                ? res.json()
                : null
            )
            .then((data: { entries?: ServerHallEntry[] } | null) => {
              if (active && data?.entries) {
                setServerEntries(data.entries);
              }
            })
            .catch(() => undefined);
        }
      },
      () => {
        fetch('/api/hall-of-fame')
          .then((res) =>
            res.ok && res.headers.get('content-type')?.includes('application/json')
              ? res.json()
              : null
          )
          .then((data: { entries?: ServerHallEntry[] } | null) => {
            if (active && data?.entries) {
              setServerEntries(data.entries);
            }
          })
          .catch(() => undefined);
      }
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [modalOpen]);

  const currentBug: DebugBug = DEBUG_BUGS[activeBugIndex];
  const currentCode = codeByBug[currentBug.id] ?? currentBug.initialCode;
  const solvedCount = Object.values(solvedBugs).filter(Boolean).length;
  const earnedScore = DEBUG_BUGS.reduce(
    (acc, bug) => (solvedBugs[bug.id] ? acc + bug.points : acc),
    0
  );

  const handleVerify = () => {
    const passed = currentBug.validate(currentCode);
    if (passed) {
      setSolvedBugs((prev) => ({ ...prev, [currentBug.id]: true }));
      setScoreSubmitted(false);
      setFeedback({
        ok: true,
        message: `${copy.passMsg} +${currentBug.points} pts`,
      });
    } else {
      setFeedback({
        ok: false,
        message: copy.failMsg,
      });
    }
  };

  const handleResetBug = () => {
    setCodeByBug((prev) => ({ ...prev, [currentBug.id]: currentBug.initialCode }));
    setFeedback(null);
  };

  const handleApplySolution = () => {
    setCodeByBug((prev) => ({ ...prev, [currentBug.id]: currentBug.solutionPreview }));
    setFeedback(null);
  };

  const handleSaveScore = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = playerName.trim().slice(0, 40);
    if (trimmedName.length < 2 || earnedScore < 100 || submittingScore) return;
    const durationSeconds = Math.min(86400, Math.max(1, Math.round(elapsedSeconds)));
    const safeSolved = Math.min(6, Math.max(1, Math.round(solvedCount)));
    const safeScore = Math.min(1080, Math.max(100, Math.round(earnedScore)));
    const roleSummary = `${safeSolved}/6 bugs · ${Math.floor(durationSeconds / 60)}m${(
      durationSeconds % 60
    )
      .toString()
      .padStart(2, '0')}s`;

    setSubmittingScore(true);
    try {
      await addDoc(collection(db, 'hallOfFame'), {
        name: trimmedName,
        role: roleSummary,
        score: safeScore,
        solvedCount: safeSolved,
        durationSeconds,
        createdAt: serverTimestamp(),
      });

      // Best-effort local server mirror
      void fetch('/api/hall-of-fame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          score: safeScore,
          solvedCount: safeSolved,
          durationSeconds,
        }),
      }).catch(() => undefined);

      setScoreSubmitted(true);
      notify(copy.savedScore);
    } catch {
      notify(
        language === 'en'
          ? 'Unable to save score right now.'
          : 'Impossible d’enregistrer le score pour le moment.'
      );
    } finally {
      setSubmittingScore(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, '0');
    const secs = (totalSec % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const ownerEntry = {
    rank: '01',
    name: fullName,
    role: copy.ownerRole,
    score: profile.targetScore as number | null,
    isOwner: true,
    isEmpty: false,
  };

  const realServerEntries = serverEntries.filter(
    (entry) => entry.id !== 'seed-2' && entry.id !== 'seed-3'
  );

  const challengerRows = [0, 1, 2, 3]
    .map((slotIdx) => {
      const entry = realServerEntries[slotIdx];
      if (entry) {
        return {
          rank: `0${slotIdx + 2}`,
          name: entry.name,
          role: entry.role,
          score: entry.score as number | null,
          isOwner: false,
          isEmpty: false,
        };
      }
      if (slotIdx < 2) {
        return {
          rank: `0${slotIdx + 2}`,
          name: copy.emptySlotTitle,
          role: copy.emptySlotSub,
          score: null,
          isOwner: false,
          isEmpty: true,
        };
      }
      return null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const dynamicHallOfFame = [ownerEntry, ...challengerRows];

  return (
    <section id="challenge" className="relative px-3 py-20 md:px-6 md:py-28">
      <Reveal>
        <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-[20px] border border-white/10 bg-[#0d1117] px-5 py-16 text-[#fafafa] md:px-16 md:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-[#f0b90b]/15 blur-[110px]"
          />

          <div className="relative grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
            {/* Left Column: Challenge Pitch & Level Grid */}
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#FFA500]">
                {copy.kicker}
              </p>
              <h2 className="mt-4 text-balance font-display text-[clamp(2.2rem,5.5vw,4.4rem)] font-bold uppercase leading-[0.95] tracking-tight text-[#fafafa]">
                {copy.heading}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
                {copy.pitchBefore}{' '}
                <strong className="font-mono tabular-nums text-[#f0b90b]">
                  {profile.targetScore} pts
                </strong>
                .
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#f0b90b] px-7 py-3.5 text-sm font-bold text-[#0d1117] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#FFA500] whitespace-nowrap shrink-0"
                >
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  <span>{copy.cta}</span>
                </button>
                <span className="font-mono text-xs text-white/65">{copy.meta}</span>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {DEBUG_BUGS.map((bug, idx) => {
                  const isSolved = Boolean(solvedBugs[bug.id]);
                  return (
                    <button
                      key={bug.id}
                      type="button"
                      onClick={() => {
                        setActiveBugIndex(idx);
                        setFeedback(null);
                        setModalOpen(true);
                      }}
                      className="rounded-xl border border-white/10 bg-[#161b22] p-3.5 text-left transition-colors hover:border-[#f0b90b]/60 hover:bg-[#1e2026]"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="tabular-nums text-[#f0b90b]">
                          0{bug.id} · {bug.difficulty}
                        </span>
                        {isSolved && (
                          <CheckCircle2 className="size-3.5 text-[#00FF00]" aria-hidden="true" />
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-[#fafafa]">{bug.title}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Persisted Hall of Fame Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161b22] p-6 md:p-8">
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="size-5 text-[#f0b90b]" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold text-[#fafafa]">
                      {copy.hallTitle}
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-white/60">{copy.hallSub}</span>
                </div>

                <ul className="mt-5 space-y-2.5">
                  {dynamicHallOfFame.map((entry, idx) => (
                    <li
                      key={`${entry.rank}-${entry.name}-${idx}`}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                        entry.isOwner
                          ? 'border-[#f0b90b]/40 bg-[#1e2026]'
                          : entry.isEmpty
                            ? 'border-dashed border-white/10 bg-[#0d1117]/35'
                            : 'border-white/10 bg-[#0d1117]/60'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            entry.isEmpty ? 'text-white/40' : 'text-[#f0b90b]'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm font-semibold ${
                              entry.isEmpty ? 'italic text-white/50' : 'text-[#fafafa]'
                            }`}
                          >
                            {entry.name}
                          </p>
                          <p
                            className={`truncate text-xs ${
                              entry.isEmpty ? 'text-white/40' : 'text-white/55'
                            }`}
                          >
                            {entry.role}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                          entry.isEmpty ? 'text-white/35' : 'text-[#fafafa]'
                        }`}
                      >
                        {entry.score !== null ? `${entry.score} pts` : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-3 rounded-xl border border-white/10 bg-[#0d1117] p-4 font-mono text-xs">
                <div className="flex items-center justify-between text-white/75">
                  <span>{copy.yourProgress}</span>
                  <span className="tabular-nums text-[#fafafa]">
                    {solvedCount} / {DEBUG_BUGS.length} {copy.solvedSuffix}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#f0b90b]">
                  <span>{copy.cumScore}</span>
                  <span className="tabular-nums font-bold">{earnedScore} pts</span>
                </div>

                {earnedScore > 0 && !scoreSubmitted && (
                  <form onSubmit={handleSaveScore} className="mt-2 flex gap-2 border-t border-white/10 pt-3">
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={40}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder={copy.saveScorePlaceholder}
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#161b22] px-2.5 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingScore}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f0b90b] px-3 py-1.5 font-sans text-xs font-bold text-[#0d1117] hover:bg-[#FFA500] disabled:opacity-60"
                    >
                      <Send className="size-3" aria-hidden="true" />
                      <span>{submittingScore ? copy.savingScore : copy.saveScoreBtn}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Interactive Debug Playground Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.labTitle}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1117]/85 p-3 backdrop-blur-sm md:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#161b22] text-[#fafafa] shadow-2xl"
          >
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0d1117] px-5 py-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs font-bold uppercase text-[#f0b90b]">
                  {copy.labTitle}
                </span>
                <span className="font-mono text-xs tabular-nums text-white/70">
                  {copy.timerLabel} : {formatTimer(elapsedSeconds)}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs tabular-nums text-[#fafafa]">
                  {copy.scoreLabel} : <strong className="text-[#f0b90b]">{earnedScore}</strong> /{' '}
                  {profile.targetScore} pts
                </span>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label={copy.closeBtn}
                  className="inline-flex size-9 items-center justify-center rounded-full bg-[#1e2026] text-[#fafafa] hover:bg-[#f0b90b] hover:text-[#0d1117]"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Bug Selector Tabs */}
            <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-[#121212] px-5 py-3">
              {DEBUG_BUGS.map((bug, idx) => {
                const isActive = idx === activeBugIndex;
                const isSolved = Boolean(solvedBugs[bug.id]);
                return (
                  <button
                    key={bug.id}
                    type="button"
                    onClick={() => {
                      setActiveBugIndex(idx);
                      setFeedback(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#f0b90b] font-bold text-[#0d1117]'
                        : 'bg-[#1e2026] text-white/80 hover:text-[#fafafa]'
                    }`}
                  >
                    <span>
                      0{bug.id}. {bug.title}
                    </span>
                    {isSolved && (
                      <CheckCircle2
                        className={`size-3.5 ${isActive ? 'text-[#0d1117]' : 'text-[#00FF00]'}`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Main Workbench */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-[#FFA500]">
                    {copy.levelPrefix} {currentBug.difficulty} · {currentBug.points} pts
                  </span>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-[#fafafa]">
                    {currentBug.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setShowHint((prev) => ({ ...prev, [currentBug.id]: !prev[currentBug.id] }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1e2026] px-3.5 py-1.5 text-xs font-medium text-[#f0b90b] hover:border-[#f0b90b]"
                >
                  <Lightbulb className="size-3.5" aria-hidden="true" />
                  <span>{showHint[currentBug.id] ? copy.hideHint : copy.showHint}</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 rounded-lg border border-[#FF0000]/70 bg-[#0d1117] px-4 py-2.5 font-mono text-xs text-[#fafafa]">
                <AlertTriangle className="size-4 shrink-0 text-[#FF0000]" aria-hidden="true" />
                <span>{currentBug.errorBanner}</span>
              </div>

              <p className="text-sm leading-relaxed text-white/80">{currentBug.instruction}</p>

              {showHint[currentBug.id] && (
                <p className="rounded-lg border border-[#f0b90b]/40 bg-[#1e2026] px-4 py-2.5 text-xs text-[#f0b90b]">
                  {copy.hintPrefix} {currentBug.hint}
                </p>
              )}

              <div>
                <label
                  htmlFor="debug-editor"
                  className="mb-2 block font-mono text-xs text-white/65"
                >
                  {copy.editorLabel}
                </label>
                <textarea
                  id="debug-editor"
                  value={currentCode}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCodeByBug((prev) => ({ ...prev, [currentBug.id]: val }));
                  }}
                  spellCheck={false}
                  rows={7}
                  className="w-full rounded-xl border border-white/15 bg-[#0d1117] p-4 font-mono text-sm leading-relaxed text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                />
              </div>

              {feedback && (
                <div
                  className={`flex items-center gap-2.5 rounded-xl border bg-[#0d1117] px-4 py-3 font-mono text-xs text-[#fafafa] ${
                    feedback.ok ? 'border-[#00FF00]' : 'border-[#FF0000]'
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="size-4 shrink-0 text-[#00FF00]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="size-4 shrink-0 text-[#FF0000]" aria-hidden="true" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {earnedScore > 0 && (
                <form
                  onSubmit={handleSaveScore}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f0b90b]/35 bg-[#0d1117] p-3.5"
                >
                  <span className="font-mono text-xs text-[#f0b90b]">
                    {scoreSubmitted ? copy.savedScore : copy.saveScoreTitle}
                  </span>
                  {!scoreSubmitted && (
                    <div className="flex flex-1 items-center justify-end gap-2">
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={40}
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder={copy.saveScorePlaceholder}
                        className="w-44 rounded-lg border border-white/15 bg-[#161b22] px-3 py-1.5 text-xs text-[#fafafa] focus:border-[#f0b90b] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingScore}
                        className="rounded-lg bg-[#f0b90b] px-3.5 py-1.5 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500] disabled:opacity-60"
                      >
                        {submittingScore ? copy.savingScore : copy.saveScoreBtn}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0d1117] px-5 py-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetBug}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/80 hover:border-white/40 hover:text-[#fafafa]"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>{copy.resetBug}</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplySolution}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/80 hover:border-[#f0b90b] hover:text-[#f0b90b]"
                >
                  {copy.fillSolution}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleVerify}
                  className="rounded-full bg-[#f0b90b] px-6 py-2.5 text-xs font-bold text-[#0d1117] hover:bg-[#FFA500]"
                >
                  {copy.runTests}
                </button>
                {activeBugIndex < DEBUG_BUGS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBugIndex((i) => i + 1);
                      setFeedback(null);
                    }}
                    className="rounded-full bg-[#1e2026] px-4 py-2.5 text-xs font-semibold text-[#fafafa] hover:bg-[#2a2d36]"
                  >
                    {copy.nextBug}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
