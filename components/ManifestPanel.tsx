"use client";

import Image from "next/image";
import { Layers, Palette, Radio, Shield } from "lucide-react";
import type { ManifestSummary } from "@/lib/apk-reader";

export default function ManifestPanel({
  manifest,
  counts,
}: {
  manifest: ManifestSummary;
  counts: {
    spoofModules: number;
    cleanScripts: number;
    totalDecodedFiles: number;
    totalDecodedBytes: number;
  };
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 lg:col-span-2">
          <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-[#0B1120]">
              <Image
                src="/images/ic_launcher.png"
                alt={manifest.appName}
                fill
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-100">
                {manifest.appName} · v{manifest.versionName} ({manifest.versionCode})
              </h2>
              <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                {manifest.apkFileName} · 包名：{manifest.packageName} · 桌面显示：{manifest.disguisedLabel}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-slate-400">SDK 范围</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                {manifest.minSdkVersion} → {manifest.targetSdkVersion}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">伪装模块</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                {counts.spoofModules} 个 ZIP
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">清理脚本</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                {counts.cleanScripts} 个 .sh
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">已解码文件</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                {counts.totalDecodedFiles} 项 ({(counts.totalDecodedBytes / 1024 / 1024).toFixed(2)} MB)
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Palette className="h-4 w-4 text-blue-400" />
            主题色与壁纸资产
          </div>
          <div className="relative h-24 w-full overflow-hidden rounded-lg border border-slate-800">
            <Image
              src="/images/bg_default.jpg"
              alt="bg_default.jpg"
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-300">
            {Object.entries(manifest.themeColors).map(([key, hex]) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm border border-slate-700"
                  style={{ backgroundColor: hex }}
                />
                <span className="truncate">{hex}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-800 pb-3 text-sm font-semibold text-slate-100">
            <Layers className="h-4 w-4 text-blue-400" />
            Activity 组件清单 ({manifest.activities.length})
          </div>
          <div className="divide-y divide-slate-800/80 text-xs">
            {manifest.activities.map((act) => (
              <div
                key={act.name}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate font-mono text-slate-200">{act.name}</div>
                  {act.label && (
                    <div className="text-[11px] text-slate-400">{act.label}</div>
                  )}
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {act.exported ? "exported" : "internal"}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-800 pb-3 text-sm font-semibold text-slate-100">
              <Shield className="h-4 w-4 text-blue-400" />
              声明权限 ({manifest.permissions.length})
            </div>
            <div className="grid grid-cols-1 gap-1.5 font-mono text-xs text-slate-300 sm:grid-cols-2">
              {manifest.permissions.map((perm) => (
                <div key={perm} className="truncate">
                  • {perm.replace("android.permission.", "")}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-800 pb-3 text-sm font-semibold text-slate-100">
              <Radio className="h-4 w-4 text-blue-400" />
              Receivers & Providers
            </div>
            <div className="space-y-1.5 font-mono text-xs text-slate-300">
              {manifest.receivers.map((r) => (
                <div key={r.name}>• Receiver: {r.name}</div>
              ))}
              {manifest.providers.map((p) => (
                <div key={p.name}>
                  • Provider: {p.name} ({p.authorities})
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
