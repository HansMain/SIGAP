"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  Award,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";

interface EditorialHighlight {
  id: string;
  label: string;
  title: string;
  summary: string;
  detail: string;
  icon: "grades" | "books" | "journal";
}

const HIGHLIGHTS: EditorialHighlight[] = [
  {
    id: "grades",
    label: "Nilai & Catatan Guru",
    title: "Setiap skor tugas disertai arahan personal dari wali kelas",
    summary:
      "Orang tua melihat capaian mata pelajaran beserta standar KKM dan langkah pendampingan konkret di rumah.",
    detail: "Terhubung langsung dengan saran bacaan KKM",
    icon: "grades",
  },
  {
    id: "books",
    label: "Kurasi Literatur KKM",
    title: "Bacaan penguatan dan pengayaan disesuaikan usia serta kelas",
    summary:
      "Materi penguatan dasar tampil saat nilai di bawah KKM, dan bacaan eksplorasi saat melampaui target.",
    detail: "Tersambung dengan katalog literatur digital sekolah",
    icon: "books",
  },
  {
    id: "journal",
    label: "Jurnal Literasi Keluarga",
    title: "Rekam jejak membaca harian yang diverifikasi guru",
    summary:
      "Catatan pendampingan orang tua langsung masuk ke panel wali kelas untuk umpan balik dan lencana apresiasi.",
    detail: "Tersedia di komputer, tablet, dan ponsel",
    icon: "journal",
  },
];

export default function LoginView({ schoolName }: { schoolName: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoveredOrFocused, setHoveredOrFocused] = useState(false);

  useEffect(() => {
    if (paused || hoveredOrFocused) return;
    const t = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 6000);
    return () => clearInterval(t);
  }, [paused, hoveredOrFocused]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk. Periksa kembali email dan kata sandi Anda.");
        return;
      }

      // Hard navigation ensures Safari/iOS commits the HttpOnly session cookie cleanly.
      window.location.assign(data.redirectTo || "/dashboard");
    } catch {
      setError("Tidak dapat terhubung ke server. Pastikan layanan backend dan database aktif.");
    } finally {
      setLoading(false);
    }
  }

  const nextHighlight = () => setActiveIdx((p) => (p + 1) % HIGHLIGHTS.length);
  const prevHighlight = () => setActiveIdx((p) => (p - 1 + HIGHLIGHTS.length) % HIGHLIGHTS.length);
  const activeItem = HIGHLIGHTS[activeIdx];

  return (
    <div className="min-h-[100dvh] w-full bg-paper text-ink flex flex-col">
      {/* Editorial Top Folio Bar */}
      <header className="w-full border-b border-rule bg-paper">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-control bg-accent text-accent-ink flex items-center justify-center shrink-0 font-display font-bold text-base">
              S
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-bold text-lg text-ink leading-none">SIGAP</span>
                <span className="text-sm text-muted truncate hidden sm:inline">{schoolName}</span>
              </div>
              <p className="text-xs text-muted truncate sm:hidden mt-0.5">{schoolName}</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm text-muted">
            <span>Orang Tua</span>
            <span>Wali Kelas</span>
            <span>Kepala Sekolah</span>
          </div>
        </div>
      </header>

      {/* Main Asymmetric Editorial Grid */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start lg:items-center">
        {/* Left Editorial Column (7 cols) */}
        <div className="lg:col-span-7 space-y-8 order-1 min-w-0">
          <div className="space-y-4">
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-[1.08] max-w-[18ch]">
              Dampingi tumbuh kembang literasi anak dari rumah.
            </h1>

            <p className="text-base text-ink-2 max-w-[54ch] leading-relaxed">
              Sarana Informasi Gerakan Aktivitas Pendampingan menyatukan pengumuman sekolah, nilai
              tugas beserta catatan guru, dan bacaan rekomendasi sesuai capaian siswa.
            </p>
          </div>

          {/* Desktop Interactive Editorial Showcase Ledger */}
          <div className="hidden lg:block pt-2">
            <HighlightLedger
              items={HIGHLIGHTS}
              activeIdx={activeIdx}
              activeItem={activeItem}
              paused={paused}
              onSelect={setActiveIdx}
              onPrev={prevHighlight}
              onNext={nextHighlight}
              onTogglePause={() => setPaused((v) => !v)}
              onPauseStateChange={setHoveredOrFocused}
            />
          </div>
        </div>

        {/* Right Architectural Sign-In Column (5 cols, hairline-separated on desktop) */}
        <section
          aria-labelledby="login-heading"
          className="lg:col-span-5 order-2 lg:border-l lg:border-rule lg:pl-12 w-full"
        >
          <div className="bg-paper-2 border border-rule rounded-card p-6 sm:p-8">
            <div className="pb-5 border-b border-rule">
              <h2 id="login-heading" className="font-display text-2xl font-bold text-ink">
                Masuk ke Portal Sekolah
              </h2>
              <p className="text-sm text-muted mt-1">
                Gunakan email dan kata sandi akun yang diberikan oleh Admin Sekolah.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-control bg-error-soft border border-error-border px-3.5 py-3 text-sm text-error"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail
                    className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    className="sigap-input pl-10 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-ink mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="sigap-input pl-10 pr-11 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-control text-muted hover:text-ink flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sigap-btn-primary w-full min-h-[44px] mt-2"
              >
                {loading ? "Memverifikasi akun…" : "Masuk ke Portal"}
              </button>
            </form>

            <p className="mt-5 pt-4 border-t border-rule text-xs text-muted">
              Pengelolaan akun Guru, Orang Tua, dan Kepala Sekolah dilakukan melalui Admin Sekolah.
            </p>
          </div>
        </section>

        {/* Mobile Highlight Strip (Cleanly below Login Form) */}
        <section className="lg:hidden order-3 pb-4 w-full">
          <HighlightLedger
            items={HIGHLIGHTS}
            activeIdx={activeIdx}
            activeItem={activeItem}
            paused={paused}
            onSelect={setActiveIdx}
            onPrev={prevHighlight}
            onNext={nextHighlight}
            onTogglePause={() => setPaused((v) => !v)}
            onPauseStateChange={setHoveredOrFocused}
          />
        </section>
      </main>
    </div>
  );
}

function HighlightLedger({
  items,
  activeIdx,
  activeItem,
  paused,
  onSelect,
  onPrev,
  onNext,
  onTogglePause,
  onPauseStateChange,
}: {
  items: EditorialHighlight[];
  activeIdx: number;
  activeItem: EditorialHighlight;
  paused: boolean;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onPauseStateChange: (active: boolean) => void;
}) {
  return (
    <div
      onMouseEnter={() => onPauseStateChange(true)}
      onMouseLeave={() => onPauseStateChange(false)}
      onFocus={() => onPauseStateChange(true)}
      onBlur={() => onPauseStateChange(false)}
      className="border-t border-rule pt-6 space-y-5"
    >
      {/* Editorial Tab Strip */}
      <div className="flex items-center gap-6 overflow-x-auto pb-1" role="tablist" aria-label="Fitur utama SIGAP">
        {items.map((item, idx) => {
          const isSelected = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelect(idx)}
              className={`pb-2 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                isSelected
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Sculpted Dark Editorial Panel (Solid Espresso Surface, Zero Blurs/Orbs) */}
      <div className="rounded-card bg-dark text-dark-ink p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-dark-ink leading-snug max-w-[34ch]">
            {activeItem.title}
          </h2>
          <div className="h-9 w-9 rounded-control bg-accent text-accent-ink flex items-center justify-center shrink-0">
            {activeItem.icon === "grades" && <ClipboardCheck className="h-4.5 w-4.5" aria-hidden="true" />}
            {activeItem.icon === "books" && <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />}
            {activeItem.icon === "journal" && <Award className="h-4.5 w-4.5" aria-hidden="true" />}
          </div>
        </div>

        <p className="text-sm text-dark-muted leading-relaxed">{activeItem.summary}</p>

        <div className="pt-3 border-t border-dark-rule flex items-center justify-between gap-3 text-xs text-dark-muted">
          <span>{activeItem.detail}</span>
          <span className="font-semibold text-dark-ink shrink-0">{activeItem.label}</span>
        </div>
      </div>

      {/* Controls with Pause Button (Gate 18 compliant) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Sorotan sebelumnya"
          className="h-9 w-9 rounded-control border border-rule-2 bg-paper-2 text-ink hover:border-accent hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Sorotan berikutnya"
          className="h-9 w-9 rounded-control border border-rule-2 bg-paper-2 text-ink hover:border-accent hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? "Lanjutkan rotasi sorotan" : "Jeda rotasi sorotan"}
          className="h-9 px-3 rounded-control border border-rule-2 bg-paper-2 text-xs font-semibold text-ink-2 hover:border-accent hover:text-accent inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Putar
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Jeda
            </>
          )}
        </button>
      </div>
    </div>
  );
}
