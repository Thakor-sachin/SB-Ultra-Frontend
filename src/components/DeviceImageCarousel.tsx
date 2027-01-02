"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DeviceImageCarouselProps {
  images: string[];
  altBase: string;
  finishName: string;
  finishHex: string;
  isLaptop: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DeviceImageCarousel({
  images,
  altBase,
  finishName,
  finishHex,
  isLaptop,
}: DeviceImageCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const count = images.length;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const syncIndexFromScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || el.clientWidth <= 0) return;
    const rawIndex = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(count - 1, rawIndex));
    setActiveIndex((prev) => (prev === clamped ? prev : clamped));
  }, [count]);

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      syncIndexFromScroll();
    });
  }, [syncIndexFromScroll]);

  const goToSlide = useCallback(
    (index: number) => {
      const el = trackRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(count - 1, index));
      setActiveIndex(clamped);
      el.scrollTo({
        left: clamped * el.clientWidth,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    },
    [count]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(activeIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToSlide(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToSlide(count - 1);
    }
  };

  // Mouse-only click-and-drag support; touch uses native CSS scroll snap at 60fps.
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
    el.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const el = trackRef.current;
    if (!state.active || !el || state.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - state.startX;
    if (Math.abs(deltaX) > 4) {
      state.moved = true;
    }
    el.scrollLeft = state.startScrollLeft - deltaX;
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const el = trackRef.current;
    if (!state.active || !el) return;

    if (state.pointerId !== null && el.hasPointerCapture(state.pointerId)) {
      el.releasePointerCapture(state.pointerId);
    }

    const wasMoved = state.moved;
    state.active = false;
    state.pointerId = null;
    state.moved = false;
    setIsDragging(false);

    if (wasMoved && el.clientWidth > 0) {
      const targetIndex = Math.max(
        0,
        Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))
      );
      goToSlide(targetIndex);
    }
  };

  const frameHeightClass = isLaptop
    ? "h-[280px] sm:h-[320px] lg:h-[360px]"
    : "h-[300px] sm:h-[340px] lg:h-[380px]";

  const slidePaddingClass = isLaptop
    ? "px-3 pt-4 pb-2 sm:px-4 sm:pt-5 sm:pb-2"
    : "px-4 pt-4 pb-2 sm:px-6 sm:pt-6 sm:pb-2";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={`${altBase} image gallery`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="flex w-full min-h-0 min-w-0 flex-col gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Image {activeIndex + 1} of {count}
      </div>

      {/* Main studio frame with explicit bounded height & overflow containment */}
      <div
        className={`group/gallery relative flex w-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-[#e2e8f0] bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] ${frameHeightClass}`}
      >
        <div className="relative min-h-0 w-full flex-1 overflow-hidden">
          <div
            ref={trackRef}
            onScroll={handleScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className={`flex h-full w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging
                ? "cursor-grabbing select-none"
                : "cursor-grab snap-x snap-mandatory scroll-smooth"
            }`}
          >
            {images.map((src, index) => (
              <div
                key={src}
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${index + 1} of ${count}`}
                className={`relative flex h-full w-full min-w-full max-w-full shrink-0 snap-center items-center justify-center overflow-hidden ${slidePaddingClass}`}
              >
                <img
                  src={src}
                  alt={`${altBase} — view ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="block h-full w-full max-h-full max-w-full select-none object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Subtle desktop Left/Right overlay buttons (reveal on hover/focus) */}
        <button
          type="button"
          onClick={() => goToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Previous image"
          className="absolute left-2.5 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e2e8f0] bg-white/90 text-[#0f172a] shadow-sm backdrop-blur-xs transition-all duration-200 hover:bg-white hover:text-[#2563eb] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] disabled:pointer-events-none disabled:opacity-0 md:flex md:opacity-0 md:group-hover/gallery:opacity-100 md:group-focus-within/gallery:opacity-100"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => goToSlide(activeIndex + 1)}
          disabled={activeIndex === count - 1}
          aria-label="Next image"
          className="absolute right-2.5 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e2e8f0] bg-white/90 text-[#0f172a] shadow-sm backdrop-blur-xs transition-all duration-200 hover:bg-white hover:text-[#2563eb] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] disabled:pointer-events-none disabled:opacity-0 md:flex md:opacity-0 md:group-hover/gallery:opacity-100 md:group-focus-within/gallery:opacity-100"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Compact counter badge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 z-10 rounded-full border border-[#e2e8f0] bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums backdrop-blur-xs"
        >
          {activeIndex + 1}/{count}
        </span>

        {/* Finish pill tucked inside the frame just like single-image mode */}
        <div className="pointer-events-none shrink-0 flex justify-center pb-3 pt-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-white px-3 py-1 text-xs font-medium text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <span
              className="h-2.5 w-2.5 rounded-full border border-slate-300"
              style={{ backgroundColor: finishHex }}
              aria-hidden="true"
            />
            <span>{finishName}</span>
          </div>
        </div>
      </div>

      {/* Mobile compact dot indicators */}
      <div
        role="tablist"
        aria-label="Gallery slide indicators"
        className="flex items-center justify-center gap-1 md:hidden"
      >
        {images.map((_, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={`dot-${index}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`View image ${index + 1} of ${count}`}
              onClick={() => goToSlide(index)}
              className="flex h-6 items-center justify-center px-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563eb]"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? "w-5 bg-[#2563eb]"
                    : "w-1.5 bg-[#cbd5e1] hover:bg-[#94a3b8]"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Desktop clickable thumbnail pills */}
      <div
        role="tablist"
        aria-label="Gallery thumbnails"
        className="hidden items-center justify-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex"
      >
        {images.map((src, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={`thumb-${src}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Show image ${index + 1} of ${count}`}
              onClick={() => goToSlide(index)}
              className={`relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-[#f8fafc] p-1 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] ${
                isActive
                  ? "border-[#2563eb] bg-white ring-2 ring-[#2563eb]/20"
                  : "border-[#e2e8f0] opacity-75 hover:border-[#cbd5e1] hover:opacity-100"
              }`}
            >
              <img
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                className="block h-full w-full max-h-full max-w-full object-contain"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
