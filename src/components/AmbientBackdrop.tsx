import { useEffect, useRef } from 'react';

export function AmbientBackdrop() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = glowRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReduced || isCoarse) return;

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;

    const update = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      el.style.transform = `translate3d(${currentX - 320}px, ${currentY - 320}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
        rafId = window.requestAnimationFrame(update);
      } else {
        rafId = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    el.style.transform = `translate3d(${currentX - 320}px, ${currentY - 320}px, 0)`;
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f2f2ef]"
    >
      {/* Fine Architectural Grid */}
      <div className="ambient-arch-grid absolute inset-0" />

      {/* Warm Animated Studio Light Orbs */}
      <div className="ambient-orb-one absolute -left-32 -top-28 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(240,185,11,0.22)_0%,rgba(255,165,0,0.08)_42%,transparent_72%)]" />
      <div className="ambient-orb-two absolute -right-24 top-[24%] h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(255,165,0,0.16)_0%,rgba(240,185,11,0.07)_44%,transparent_72%)]" />
      <div className="ambient-orb-one absolute bottom-[-160px] left-[22%] h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(13,17,23,0.06)_0%,rgba(240,185,11,0.10)_38%,transparent_72%)]" />

      {/* Smooth Desktop Cursor Spotlight */}
      <div
        ref={glowRef}
        className="hidden h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle,rgba(240,185,11,0.16)_0%,rgba(255,165,0,0.06)_36%,transparent_70%)] lg:block"
        style={{ willChange: 'transform' }}
      />
    </div>
  );
}
