"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import { BarChart3, Eye, AlertCircle, TrendingUp } from "lucide-react";
import type { Role } from "@/lib/types";
import { PageSkeleton } from "@/components/MotionPrimitives";

interface MonitoringPayload {
  school: { name: string; npsn: string | null };
  activeYear: string;
  summary: {
    totalStudents: number;
    totalClassrooms: number;
    totalUniqueParents: number;
    participatingParents: number;
    participationRate: number;
    totalJournals: number;
    verifiedJournals: number;
    pendingJournals: number;
    verificationRate: number;
    avgDurationMinutes: number;
    activeVerifiedRules: number;
  };
  classStats: {
    classroomId: number;
    className: string;
    gradeLevel: number;
    homeroomTeacher: string;
    isMyClass: boolean;
    totalStudents: number;
    activeStudents: number;
    participationRate: number;
    totalJournals: number;
    verifiedJournals: number;
    pendingJournals: number;
  }[];
  weeklyTrend: {
    label: string;
    totalJurnal: number;
    terverifikasi: number;
  }[];
  focusBreakdown: { name: string; count: number }[];
  responseBreakdown: { key: string; label: string; count: number }[];
}

export default function MonitoringClient({ role }: { role: Role }) {
  const [data, setData] = useState<MonitoringPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchMonitoring() {
      try {
        const res = await fetch("/api/monitoring");
        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Gagal memuat data monitoring.");
          return;
        }
        if (active) setData(json);
      } catch {
        if (active) setError("Gagal terhubung ke server.");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchMonitoring();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <PageSkeleton variant="monitoring" label="Memuat statistik monitoring literasi" />;
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-control bg-error-soft border border-error-border p-5 text-sm text-error flex items-center gap-2.5"
      >
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        {error || "Data monitoring tidak tersedia."}
      </div>
    );
  }

  const { summary, classStats, weeklyTrend, focusBreakdown, responseBreakdown } = data;
  const maxFocusCount = Math.max(1, ...focusBreakdown.map((f) => f.count));
  const totalResponseCount = Math.max(
    1,
    responseBreakdown.reduce((sum, r) => sum + r.count, 0)
  );

  const kpiItems = [
    {
      label: "Partisipasi Orang Tua",
      value: `${summary.participationRate}%`,
      accent: true,
      note: `${summary.participatingParents} dari ${summary.totalUniqueParents} wali murid aktif`,
    },
    {
      label: "Total Jurnal Pendampingan",
      value: String(summary.totalJournals),
      accent: false,
      note: `${summary.pendingJournals} menunggu verifikasi guru`,
    },
    {
      label: "Tingkat Verifikasi Guru",
      value: `${summary.verificationRate}%`,
      accent: false,
      note: `${summary.verifiedJournals} jurnal terverifikasi`,
    },
    {
      label: "Rata-rata Durasi Literasi",
      value: `${summary.avgDurationMinutes}\u00A0mnt`,
      accent: false,
      note: "Per sesi pendampingan di rumah",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Executive Espresso Folio Band (Solid Dark Surface, Zero Gradients) */}
      <section className="rounded-card bg-dark text-dark-ink p-6 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-dark-ink">
              Ringkasan Partisipasi Orang Tua & Capaian Literasi
            </h2>
            <p className="text-sm text-dark-muted">
              {data.school.name}, Tahun Ajaran {data.activeYear}
            </p>
          </div>
          {role === "KEPALA_SEKOLAH" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-dark-2 text-dark-ink border border-dark-rule px-3 py-1 rounded-pill shrink-0">
              <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              View-Only Eksekutif
            </span>
          )}
        </div>

        <dl className="pt-4 border-t border-dark-rule grid grid-cols-3 gap-4 max-w-xl text-sm">
          <div>
            <dt className="text-xs text-dark-muted">Rombongan Kelas</dt>
            <dd className="font-display text-lg font-bold text-dark-ink num">{summary.totalClassrooms}</dd>
          </div>
          <div>
            <dt className="text-xs text-dark-muted">Siswa Aktif</dt>
            <dd className="font-display text-lg font-bold text-dark-ink num">{summary.totalStudents}</dd>
          </div>
          <div>
            <dt className="text-xs text-dark-muted">Materi Terverifikasi</dt>
            <dd className="font-display text-lg font-bold text-dark-ink num">{summary.activeVerifiedRules}</dd>
          </div>
        </dl>
      </section>

      {/* 4 Executive KPIs on Horizontal Hairline Ledger */}
      <section aria-label="Indikator kinerja utama" className="grid grid-cols-2 xl:grid-cols-4 border-b border-rule pb-6 gap-y-6">
        {kpiItems.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`pr-4 ${idx > 0 ? "xl:pl-6 xl:border-l xl:border-rule" : ""} ${
              idx % 2 === 1 ? "pl-4 border-l border-rule xl:pl-6" : ""
            }`}
          >
            <span className="text-sm font-semibold text-ink-2 whitespace-nowrap">{kpi.label}</span>
            <p
              className={`font-display text-3xl sm:text-4xl font-bold num mt-1.5 leading-none ${
                kpi.accent ? "text-accent" : "text-ink"
              }`}
            >
              {kpi.value}
            </p>
            <p className="text-xs text-muted mt-2">{kpi.note}</p>
          </div>
        ))}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart: Partisipasi Per Kelas */}
        <section className="rounded-card bg-paper-2 border border-rule p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent" aria-hidden="true" />
              Tingkat Partisipasi (%) & Jurnal per Kelas
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Perbandingan keaktifan siswa dan partisipasi pendampingan antar kelas SD
            </p>
          </div>
          <div className="h-72 w-full" role="img" aria-label="Grafik batang tingkat partisipasi dan jurnal per kelas">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classStats} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-rule)" />
                <XAxis dataKey="className" tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid var(--color-rule-2)",
                    backgroundColor: "var(--color-paper-2)",
                    color: "var(--color-ink)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="participationRate"
                  name="Partisipasi (%)"
                  fill="var(--color-accent)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="totalJournals"
                  name="Total Jurnal"
                  fill="var(--color-success)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Area Chart: Tren Keaktifan Literasi Mingguan */}
        <section className="rounded-card bg-paper-2 border border-rule p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-success" aria-hidden="true" />
              Tren Keaktifan Literasi (6 Minggu Terakhir)
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Volume aktivitas jurnal orang tua dibanding jurnal terverifikasi wali kelas
            </p>
          </div>
          <div className="h-72 w-full" role="img" aria-label="Grafik area tren keaktifan literasi enam minggu terakhir">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-rule)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid var(--color-rule-2)",
                    backgroundColor: "var(--color-paper-2)",
                    color: "var(--color-ink)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="totalJurnal"
                  name="Total Jurnal"
                  stroke="var(--color-accent)"
                  fill="var(--color-accent-soft)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="terverifikasi"
                  name="Terverifikasi Guru"
                  stroke="var(--color-success)"
                  fill="var(--color-success-soft)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Fokus Literasi & Respons Anak */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-rule">
        <section className="space-y-4">
          <h3 className="font-display text-base font-bold text-ink">
            Fokus Kegiatan Literasi Terpopuler
          </h3>
          <div className="space-y-3.5">
            {focusBreakdown.map((item) => (
              <div key={item.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-ink-2">{item.name}</span>
                  <span className="font-bold text-ink num">{item.count} sesi</span>
                </div>
                <div className="h-2 w-full rounded-pill bg-paper-3 overflow-hidden">
                  <div
                    className="h-full rounded-pill bg-accent"
                    style={{ width: `${Math.round((item.count / maxFocusCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {focusBreakdown.length === 0 && (
              <p className="text-sm text-muted">Belum ada data aktivitas.</p>
            )}
          </div>
        </section>

        <section className="space-y-4 lg:border-l lg:border-rule lg:pl-8">
          <h3 className="font-display text-base font-bold text-ink">
            Respons & Antusiasme Anak di Rumah
          </h3>
          <div className="space-y-3.5">
            {responseBreakdown.map((item) => {
              const pct = Math.round((item.count / totalResponseCount) * 100);
              return (
                <div key={item.key}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-ink-2">{item.label}</span>
                    <span className="text-muted num">
                      <strong className="text-ink">{item.count}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-pill bg-paper-3 overflow-hidden">
                    <div className="h-full rounded-pill bg-success" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Tabel Rekapitulasi Per Kelas (Editorial Hairline Table, Sentence-Case Heads) */}
      <section className="pt-6 border-t border-rule space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">
            Rekapitulasi Capaian Literasi Setiap Kelas
          </h3>
          <p className="text-sm text-muted">
            Ringkasan partisipasi siswa dan status verifikasi jurnal oleh masing-masing wali kelas
          </p>
        </div>
        <div className="overflow-x-auto bg-paper-2 border border-rule rounded-card">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-rule text-xs font-semibold text-muted">
                <th className="px-5 py-3.5 whitespace-nowrap">Kelas</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Wali kelas</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">Siswa aktif</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">Partisipasi</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">Total jurnal</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">Terverifikasi</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">Menunggu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {classStats.map((cls) => (
                <tr
                  key={cls.classroomId}
                  className={cls.isMyClass ? "bg-success-soft/60" : "hover:bg-paper/60 transition-colors"}
                >
                  <td className="px-5 py-3.5 font-bold text-ink">
                    {cls.className}
                    {cls.isMyClass && (
                      <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-pill bg-success text-accent-ink">
                        Kelas Saya
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-ink-2">{cls.homeroomTeacher}</td>
                  <td className="px-5 py-3.5 text-center text-ink-2 num">
                    {cls.activeStudents} / {cls.totalStudents}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span
                      className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-pill border num ${
                        cls.participationRate >= 75
                          ? "bg-success-soft text-success border-success-border"
                          : cls.participationRate >= 40
                          ? "bg-warn-soft text-warn border-warn-border"
                          : "bg-paper-3 text-ink-2 border-rule"
                      }`}
                    >
                      {cls.participationRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center font-semibold text-ink num">
                    {cls.totalJournals}
                  </td>
                  <td className="px-5 py-3.5 text-center text-success font-semibold num">
                    {cls.verifiedJournals}
                  </td>
                  <td className="px-5 py-3.5 text-center text-warn font-semibold num">
                    {cls.pendingJournals}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
