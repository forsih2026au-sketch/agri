import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CropStorageProfile } from '../../types';

interface SettingsViewProps {
  profiles: CropStorageProfile[];
  aiConfigured: boolean;
  onResetDemo: () => Promise<void>;
}

export function SettingsView({ profiles, aiConfigured, onResetDemo }: SettingsViewProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14231B]">Platform Settings &amp; Crop Profiles</h1>
        <p className="mt-0.5 text-sm text-[#56645B]">
          Reference table of crop-specific storage thresholds driving compartment evaluation and post-harvest alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Demonstration Data Reset</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#56645B]">
            Restore all 25 farmers, 15 harvest requests, 31 produce batches, 15 storage compartments, and 25 customer orders back to their initial seed state.
          </p>
          {!confirming ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#D4DAD0] px-4 py-2 text-xs font-semibold text-[#14231B] hover:bg-[#F0F2ED]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Database
            </button>
          ) : (
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onResetDemo();
                    setConfirming(false);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white"
              >
                {busy ? 'Resetting...' : 'Confirm Reset'}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-[#D4DAD0] px-3 py-2 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#14231B]">Environment Summary</h2>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#56645B]">Storage telemetry</dt>
              <dd className="font-medium text-[#14231B]">Simulated demonstration sensors</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#56645B]">Fleet GPS tracking</dt>
              <dd className="font-medium text-[#14231B]">Simulated route coordinates</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#56645B]">Post-Harvest AI</dt>
              <dd className="font-medium text-[#14231B]">
                {aiConfigured ? 'Gemini (server-side) + Simulated Engine' : 'Simulated Engine (no API key active)'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E6DE] bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E6DE] bg-[#F7F8F5] text-[#56645B]">
              <th className="px-4 py-3 font-semibold">Crop</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Temp Range (°C)</th>
              <th className="px-4 py-3 font-semibold">Humidity (% RH)</th>
              <th className="px-4 py-3 font-semibold text-right">Base Shelf Life</th>
              <th className="px-4 py-3 font-semibold">Handling Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6DE]">
            {profiles.map((p) => (
              <tr key={p.crop} className="hover:bg-[#FAFAF7]">
                <td className="px-4 py-2.5 font-semibold text-[#14231B]">{p.crop}</td>
                <td className="px-4 py-2.5 capitalize text-[#56645B]">{p.category}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">{p.minTempC}–{p.maxTempC}°C</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">{p.minHumidityPct}–{p.maxHumidityPct}%</td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">{p.baseShelfLifeDays} days</td>
                <td className="px-4 py-2.5 text-[#56645B]">{p.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
