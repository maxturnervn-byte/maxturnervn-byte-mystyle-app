import React, { useState } from 'react';
import { Check, ImagePlus, Send } from 'lucide-react';
import { t, TURKMENISTAN_CITIES } from '../i18n';
import { submitCustomRequest } from '../services/firestoreService';
import { Language } from '../types';
import { compressImageFile, normalizeInstagramHandle } from '../utils/imageCompress';

interface CustomRequestViewProps {
  lang: Language;
  onBackToCatalog: () => void;
}

export const CustomRequestView: React.FC<CustomRequestViewProps> = ({
  lang,
  onBackToCatalog,
}) => {
  const copy = t(lang);

  const [itemTitle, setItemTitle] = useState('');
  const [description, setDescription] = useState('');
  const [desiredSize, setDesiredSize] = useState('');
  const [desiredColor, setDesiredColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('Ashgabat');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file, 480, 0.68);
      setReferenceUrl(compressed);
    } catch {
      setErrorMsg(copy.validationError);
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const normalizedIg = normalizeInstagramHandle(instagramHandle);

    if (
      itemTitle.trim().length < 2 ||
      description.trim().length < 2 ||
      customerName.trim().length < 2 ||
      customerPhone.trim().length < 6 ||
      normalizedIg.length < 2
    ) {
      setErrorMsg(copy.validationError);
      return;
    }

    setSubmitting(true);
    try {
      const selectedCityObj = TURKMENISTAN_CITIES.find((c) => c.value === city);
      const cityLabel = selectedCityObj ? selectedCityObj[lang] : city;

      const res = await submitCustomRequest({
        itemTitle,
        description,
        desiredSize,
        desiredColor,
        quantity,
        referenceUrl,
        customerName,
        customerPhone,
        city: cityLabel,
        instagramHandle: normalizedIg,
        language: lang,
      });

      setConfirmedCode(res.requestCode);
      setItemTitle('');
      setDescription('');
      setDesiredSize('');
      setDesiredColor('');
      setQuantity(1);
      setReferenceUrl('');
    } catch {
      setErrorMsg(copy.validationError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-14">
      <div className="grid md:grid-cols-5 gap-8 items-start">
        {/* Editorial Left Info */}
        <div className="md:col-span-2 space-y-4">
          <div className="text-xs font-medium text-[#2D4739]">
            {copy.heroKicker}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141413] leading-tight">
            {copy.customTitle}
          </h1>
          <p className="text-sm text-[#65635E] leading-relaxed">
            {copy.customSubtitle}
          </p>
          <div className="pt-4 border-t border-[#E3E1DB] space-y-3 text-sm text-[#65635E]">
            <div>
              <div className="font-semibold text-[#141413]">{copy.step2Title}</div>
              <div>{copy.step2Desc}</div>
            </div>
            <div>
              <div className="font-semibold text-[#141413]">{copy.trustPayTitle}</div>
              <div>{copy.trustPayDesc}</div>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="md:col-span-3 bg-white border border-[#E3E1DB] rounded-2xl p-5 sm:p-6">
          {confirmedCode ? (
            <div className="py-6 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#2D4739]/10 text-[#2D4739] flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#141413]">
                {copy.requestConfirmedTitle}
              </h2>
              <p className="text-sm text-[#65635E] max-w-sm mx-auto">
                {copy.requestConfirmedDesc}
              </p>
              <div className="inline-block px-4 py-2 rounded-xl bg-[#F3F2EE] text-sm font-semibold tabular-nums text-[#141413]">
                {copy.orderCodeLabel}: {confirmedCode}
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setConfirmedCode(null)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F3F2EE] text-sm font-medium text-[#141413] hover:bg-[#E7E4DC] cursor-pointer"
                >
                  {copy.heroSecondaryCta}
                </button>
                <button
                  type="button"
                  onClick={onBackToCatalog}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] cursor-pointer"
                >
                  {copy.newOrderBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  {copy.customItemName} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder={copy.customItemPlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  {copy.customDesc} *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={800}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={copy.customDescPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.customSize}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={desiredSize}
                    onChange={(e) => setDesiredSize(e.target.value)}
                    placeholder="M / 38"
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.customColor}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={desiredColor}
                    onChange={(e) => setDesiredColor(e.target.value)}
                    placeholder="Beige"
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.quantity}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm tabular-nums focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
              </div>

              {/* Optional reference link or tiny compressed photo */}
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  {copy.customPhoto}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={referenceUrl.startsWith('data:') ? '[Photo attached]' : referenceUrl}
                    onChange={(e) => setReferenceUrl(e.target.value)}
                    placeholder="https://instagram.com/p/..."
                    className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                  <label className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F3F2EE] border border-[#E3E1DB] text-xs font-medium text-[#141413] flex items-center gap-1.5 cursor-pointer hover:bg-[#E7E4DC] whitespace-nowrap shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    <span>{compressing ? '...' : copy.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E3E1DB] grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.nameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.phoneLabel} *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={32}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={copy.phonePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.cityLabel} *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  >
                    {TURKMENISTAN_CITIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.instagramLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={instagramHandle}
                    onChange={(e) => setInstagramHandle(e.target.value)}
                    placeholder={copy.instagramPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#8C3B32]">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting || compressing}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#2D4739] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? copy.submitting : copy.submitRequest}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
