"use client";

import React, { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function FadeIn({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveCard({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`transition-colors duration-200 ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedModal({
  open,
  onClose,
  children,
  maxWidthClass = "max-w-lg",
  ariaLabel,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  ariaLabel?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/60"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`bg-paper-2 rounded-card border border-rule-2 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Shape-matching content skeletons (Operate mode: skeletons over centered spinners).
 */
export function PageSkeleton({
  variant = "cards",
  label = "Memuat konten",
}: {
  variant?: "cards" | "feed" | "table" | "monitoring";
  label?: string;
}) {
  if (variant === "table") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className="rounded-card bg-paper-2 border border-rule overflow-hidden motion-safe:animate-pulse"
      >
        <div className="px-5 py-3.5 border-b border-rule flex gap-6">
          <div className="h-3.5 w-32 rounded-control bg-paper-3" />
          <div className="h-3.5 w-24 rounded-control bg-paper-3" />
          <div className="h-3.5 w-28 rounded-control bg-paper-3 hidden sm:block" />
          <div className="h-3.5 w-16 rounded-control bg-paper-3 ml-auto" />
        </div>
        <div className="divide-y divide-rule">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="px-5 py-4 flex items-center gap-6">
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-44 rounded-control bg-paper-3" />
                <div className="h-3 w-32 rounded-control bg-paper-3/70" />
              </div>
              <div className="h-6 w-20 rounded-pill bg-paper-3" />
              <div className="h-4 w-24 rounded-control bg-paper-3 hidden sm:block" />
              <div className="h-8 w-20 rounded-control bg-paper-3 ml-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "feed") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className="divide-y divide-rule border-b border-rule motion-safe:animate-pulse"
      >
        {[0, 1, 2].map((item) => (
          <div key={item} className="py-6 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-5 w-28 rounded-pill bg-paper-3" />
              <div className="h-5 w-20 rounded-pill bg-paper-3" />
              <div className="h-3.5 w-24 rounded-control bg-paper-3 ml-auto" />
            </div>
            <div className="h-5 w-2/3 rounded-control bg-paper-3" />
            <div className="h-3.5 w-full max-w-xl rounded-control bg-paper-3/75" />
            <div className="h-3.5 w-4/5 max-w-lg rounded-control bg-paper-3/60" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "monitoring") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className="space-y-8 motion-safe:animate-pulse"
      >
        <div className="rounded-card bg-dark/15 p-6 space-y-4">
          <div className="h-6 w-72 rounded-control bg-paper-3" />
          <div className="h-4 w-48 rounded-control bg-paper-3/80" />
          <div className="grid grid-cols-3 gap-4 max-w-md pt-2">
            <div className="h-10 rounded-control bg-paper-3/70" />
            <div className="h-10 rounded-control bg-paper-3/70" />
            <div className="h-10 rounded-control bg-paper-3/70" />
          </div>
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-6 border-b border-rule pb-6">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="space-y-2">
              <div className="h-3.5 w-28 rounded-control bg-paper-3" />
              <div className="h-9 w-20 rounded-control bg-paper-3" />
              <div className="h-3 w-36 rounded-control bg-paper-3/70" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-card bg-paper-2 border border-rule p-5" />
          <div className="h-72 rounded-card bg-paper-2 border border-rule p-5" />
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="grid grid-cols-1 lg:grid-cols-2 gap-5 motion-safe:animate-pulse"
    >
      {[0, 1, 2, 3].map((card) => (
        <div key={card} className="rounded-card bg-paper-2 border border-rule p-5 space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-24 rounded-pill bg-paper-3" />
            <div className="h-5 w-20 rounded-pill bg-paper-3" />
            <div className="h-5 w-16 rounded-pill bg-paper-3 ml-auto" />
          </div>
          <div className="space-y-2">
            <div className="h-5 w-3/4 rounded-control bg-paper-3" />
            <div className="h-3.5 w-full rounded-control bg-paper-3/70" />
            <div className="h-3.5 w-5/6 rounded-control bg-paper-3/60" />
          </div>
          <div className="pt-3 border-t border-rule flex justify-end">
            <div className="h-8 w-28 rounded-control bg-paper-3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Horizontal scrollable rail with touch/wheel snap and keyboard controls.
 */
export function InteractiveCarousel<T>({
  items,
  renderItem,
  title,
  subtitle,
  emptyMessage = "Belum ada konten tersedia.",
}: {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  title?: string;
  subtitle?: string;
  emptyMessage?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const updateScrollButtons = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
    const cardWidth = el.firstElementChild?.clientWidth || 320;
    const idx = Math.round(el.scrollLeft / (cardWidth + 16));
    setActiveIndex(Math.max(0, Math.min(items.length - 1, idx)));
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const scrollByCard = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.clientWidth || 320;
    el.scrollBy({ left: dir * (cardWidth + 16), behavior: "smooth" });
  };

  const scrollToIndex = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.clientWidth || 320;
    el.scrollTo({ left: index * (cardWidth + 16), behavior: "smooth" });
  };

  if (items.length === 0) {
    return (
      <div className="border-t border-b border-rule py-8 text-center text-sm text-muted">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(title || items.length > 1) && (
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            {title && (
              <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                {title}
              </h3>
            )}
            {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
          </div>
          {items.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                disabled={!canPrev}
                aria-label="Sebelumnya"
                className="h-9 w-9 rounded-control border border-rule-2 bg-paper-2 text-ink flex items-center justify-center hover:border-accent hover:text-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                disabled={!canNext}
                aria-label="Berikutnya"
                className="h-9 w-9 rounded-control border border-rule-2 bg-paper-2 text-ink flex items-center justify-center hover:border-accent hover:text-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollButtons}
        tabIndex={0}
        aria-label={title || "Daftar geser"}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((item, idx) => (
          <div
            key={idx}
            className="snap-start shrink-0 w-[86%] sm:w-[46%] lg:w-[32%]"
          >
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {items.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-pill transition-colors duration-200 cursor-pointer ${
                  activeIndex === idx ? "w-6 bg-accent" : "w-2 bg-rule-2 hover:bg-muted"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-muted num">
            {activeIndex + 1} / {items.length}
          </span>
        </div>
      )}
    </div>
  );
}
