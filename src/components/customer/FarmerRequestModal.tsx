import { useState, type FormEvent } from 'react';
import { Sprout, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { CropStorageProfile, FarmerRequest } from '../../types';

interface FarmerRequestModalProps {
  open: boolean;
  cropProfiles: CropStorageProfile[];
  onClose: () => void;
  onSubmitted: (req: FarmerRequest) => void;
}

export function FarmerRequestModal({
  open,
  cropProfiles,
  onClose,
  onSubmitted,
}: FarmerRequestModalProps) {
  const [farmerName, setFarmerName] = useState('');
  const [village, setVillage] = useState('Chevella');
  const [district, setDistrict] = useState('Rangareddy');
  const [phone, setPhone] = useState('+91 98480 33110');
  const [crop, setCrop] = useState('Tomato');
  const [expectedQuantityKg, setExpectedQuantityKg] = useState('450');
  const [harvestReadinessDate, setHarvestReadinessDate] = useState('2026-12-18');
  const [harvestTime, setHarvestTime] = useState('06:00 AM');
  const [gradeEstimate, setGradeEstimate] = useState<'Grade A' | 'Grade B' | 'Grade C'>('Grade A');
  const [qualityInfo, setQualityInfo] = useState('Fresh morning harvest, crate-packed and pre-sorted.');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const qty = Number(expectedQuantityKg);
    if (!farmerName.trim() || !village.trim() || !district.trim() || !Number.isFinite(qty) || qty <= 0) {
      setError('Please enter valid farmer name, village, district, and quantity (kg).');
      return;
    }
    setSubmitting(true);
    try {
      const created = await apiRequest<FarmerRequest>('/api/farmer-requests', {
        method: 'POST',
        body: {
          farmerName: farmerName.trim(),
          village: village.trim(),
          district: district.trim(),
          phone: phone.trim(),
          crop,
          expectedQuantityKg: qty,
          harvestReadinessDate,
          harvestTime,
          gradeEstimate,
          qualityInfo: qualityInfo.trim(),
        },
      });
      onSubmitted(created);
      setFarmerName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2F1B]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="farmer-req-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E6DE] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F3EB] text-[#14532D]">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <h2 id="farmer-req-title" className="font-display text-lg font-bold text-[#14231B]">
                Submit Harvest Request
              </h2>
              <p className="text-xs text-[#56645B]">Simulated farmer intake for end-to-end demonstration</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close harvest request form"
            className="rounded-lg p-1.5 text-[#56645B] hover:bg-[#F0F2ED]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="fr-name" className="block text-xs font-medium text-[#14231B]">
              Farmer name
            </label>
            <input
              id="fr-name"
              required
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              placeholder="e.g. Narayana Reddy"
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-village" className="block text-xs font-medium text-[#14231B]">
              Village
            </label>
            <input
              id="fr-village"
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-district" className="block text-xs font-medium text-[#14231B]">
              District
            </label>
            <input
              id="fr-district"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-crop" className="block text-xs font-medium text-[#14231B]">
              Crop
            </label>
            <select
              id="fr-crop"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            >
              {cropProfiles.map((p) => (
                <option key={p.crop} value={p.crop}>
                  {p.crop} ({p.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fr-qty" className="block text-xs font-medium text-[#14231B]">
              Expected quantity (kg)
            </label>
            <input
              id="fr-qty"
              type="number"
              min="10"
              max="20000"
              required
              value={expectedQuantityKg}
              onChange={(e) => setExpectedQuantityKg(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm tabular-nums focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-date" className="block text-xs font-medium text-[#14231B]">
              Harvest date
            </label>
            <input
              id="fr-date"
              type="date"
              value={harvestReadinessDate}
              onChange={(e) => setHarvestReadinessDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-time" className="block text-xs font-medium text-[#14231B]">
              Harvest time
            </label>
            <input
              id="fr-time"
              value={harvestTime}
              onChange={(e) => setHarvestTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fr-grade" className="block text-xs font-medium text-[#14231B]">
              Estimated grade
            </label>
            <select
              id="fr-grade"
              value={gradeEstimate}
              onChange={(e) => setGradeEstimate(e.target.value as 'Grade A' | 'Grade B' | 'Grade C')}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] bg-white px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            >
              <option value="Grade A">Grade A</option>
              <option value="Grade B">Grade B</option>
              <option value="Grade C">Grade C</option>
            </select>
          </div>

          <div>
            <label htmlFor="fr-phone" className="block text-xs font-medium text-[#14231B]">
              Contact phone
            </label>
            <input
              id="fr-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="fr-notes" className="block text-xs font-medium text-[#14231B]">
              Quality notes
            </label>
            <textarea
              id="fr-notes"
              rows={2}
              value={qualityInfo}
              onChange={(e) => setQualityInfo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4DAD0] px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="sm:col-span-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D4DAD0] px-4 py-2 text-sm font-medium text-[#14231B] hover:bg-[#F0F2ED]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#14532D] px-5 py-2 text-sm font-medium text-white hover:bg-[#0F3F22] disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
