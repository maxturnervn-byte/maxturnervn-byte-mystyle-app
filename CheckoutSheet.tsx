import React, { useState } from 'react';
import { Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react';
import { t, TURKMENISTAN_CITIES } from '../i18n';
import { submitOrder } from '../services/firestoreService';
import { CartItem, DeliveryMethod, Language } from '../types';
import { formatTmt, normalizeInstagramHandle } from '../utils/imageCompress';
import { SmartImage } from './SmartImage';

interface CheckoutSheetProps {
  open: boolean;
  lang: Language;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearBag: () => void;
}

interface ConfirmedReceipt {
  orderId: string;
  orderCode: string;
  totalTmt: number;
  customerName: string;
  customerPhone: string;
  city: string;
  deliveryAddress: string;
  deliveryMethod: DeliveryMethod;
  itemsSnapshot: CartItem[];
}

export const CheckoutSheet: React.FC<CheckoutSheetProps> = ({
  open,
  lang,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
}) => {
  const copy = t(lang);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('Ashgabat');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('courier');
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<ConfirmedReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const totalTmt = items.reduce((sum, item) => sum + item.priceTmt * item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      customerName.trim().length < 2 ||
      customerPhone.trim().length < 3 ||
      deliveryAddress.trim().length < 3 ||
      items.length === 0
    ) {
      setErrorMsg(copy.validationError);
      return;
    }

    setSubmitting(true);
    try {
      const selectedCityObj = TURKMENISTAN_CITIES.find((c) => c.value === city);
      const cityLabel = selectedCityObj ? `${selectedCityObj[lang]}` : city;
      const normalizedIg = instagramHandle.trim() ? normalizeInstagramHandle(instagramHandle) : '';

      const res = await submitOrder({
        customerName,
        customerPhone,
        city: cityLabel,
        deliveryAddress,
        instagramHandle: normalizedIg,
        customerNote,
        deliveryMethod,
        items: items.map(({ imageUrl: _img, ...rest }) => rest),
        language: lang,
      });

      setReceipt({
        orderId: res.id,
        orderCode: res.orderCode,
        totalTmt: res.totalTmt,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        city: cityLabel,
        deliveryAddress: deliveryAddress.trim(),
        deliveryMethod,
        itemsSnapshot: [...items],
      });
      onClearBag();
      setCustomerNote('');
    } catch {
      setErrorMsg(copy.validationError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReceipt = async () => {
    if (!receipt) return;
    const lines = receipt.itemsSnapshot
      .map(
        (i) =>
          `- ${lang === 'tk' ? i.titleTk : i.titleRu} (${i.size}) x${i.quantity} = ${formatTmt(
            i.priceTmt * i.quantity
          )}`
      )
      .join('\n');
    const deliveryText =
      receipt.deliveryMethod === 'courier' ? copy.deliveryCourier : copy.deliveryPickup;
    const text = `My_style.tm #${receipt.orderCode}\n${receipt.customerName} · ${receipt.customerPhone}\n${receipt.city}, ${receipt.deliveryAddress}\n${deliveryText} · ${copy.codTitle}\n${lines}\n${copy.totalLabel}: ${formatTmt(receipt.totalTmt)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback omitted
    }
  };

  const handleResetAndClose = () => {
    setReceipt(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.bagTitle}
      onClick={handleResetAndClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#FCFCFA] rounded-t-3xl sm:rounded-none h-[90vh] sm:h-full flex flex-col border-t sm:border-t-0 sm:border-l border-[#E3E1DB] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E3E1DB] flex items-center justify-between shrink-0">
          <h2 className="font-display text-2xl font-semibold text-[#141413]">
            {receipt ? copy.orderConfirmedTitle : copy.bagTitle}
          </h2>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close"
            className="w-11 h-11 rounded-full hover:bg-[#F3F2EE] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {receipt ? (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#F3F2EE] border border-[#E3E1DB] space-y-3">
                <div className="flex items-center gap-2 text-[#2D4739] font-semibold text-sm">
                  <Check className="w-5 h-5" />
                  <span>{copy.orderConfirmedTitle}</span>
                </div>
                <p className="text-sm text-[#65635E] leading-relaxed">
                  {copy.orderConfirmedDesc}
                </p>
                <div className="pt-2 border-t border-[#E3E1DB] flex items-center justify-between text-sm">
                  <span className="text-[#65635E]">{copy.orderCodeLabel}</span>
                  <span className="font-semibold text-[#141413] tabular-nums">
                    {receipt.orderCode}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-[#65635E]">{copy.cityLabel}</span>
                  <span className="font-medium text-[#141413] text-right">
                    {receipt.city}, {receipt.deliveryAddress}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-[#65635E]">{copy.paymentMethodLabel}</span>
                  <span className="font-medium text-[#2D4739] text-right">{copy.codTitle}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#65635E]">{copy.totalLabel}</span>
                  <span className="font-semibold text-[#141413] tabular-nums">
                    {formatTmt(receipt.totalTmt)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                {receipt.itemsSnapshot.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between text-sm py-2 border-b border-[#E3E1DB]"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-medium text-[#141413] truncate">
                        {lang === 'tk' ? item.titleTk : item.titleRu}
                      </div>
                      <div className="text-xs text-[#65635E]">
                        {item.size} · {lang === 'tk' ? item.colorNameTk : item.colorNameRu} · x{item.quantity}
                      </div>
                    </div>
                    <div className="font-medium tabular-nums shrink-0">
                      {formatTmt(item.priceTmt * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-[#F3F2EE] border border-[#E3E1DB] text-sm font-medium text-[#141413] flex items-center justify-center gap-2 hover:bg-[#E7E4DC] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2D4739]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? copy.copied : copy.copyReceipt}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] cursor-pointer"
                >
                  {copy.newOrderBtn}
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm text-[#65635E]">{copy.bagEmpty}</p>
            </div>
          ) : (
            <>
              {/* Bag Items */}
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.colorNameTk}-${idx}`}
                    className="flex gap-3 p-3 rounded-2xl bg-white border border-[#E3E1DB]"
                  >
                    <SmartImage
                      src={item.imageUrl}
                      alt={lang === 'tk' ? item.titleTk : item.titleRu}
                      className="w-20 h-20 rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-[#141413] truncate">
                            {lang === 'tk' ? item.titleTk : item.titleRu}
                          </h4>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#65635E]">
                            <span>{item.size}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            <span className="truncate">
                              {lang === 'tk' ? item.colorNameTk : item.colorNameRu}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(idx)}
                          aria-label="Remove item"
                          className="w-8 h-8 flex items-center justify-center text-[#65635E] hover:text-[#8C3B32] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center border border-[#E3E1DB] rounded-lg">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, -1)}
                            aria-label="Decrease"
                            className="w-8 h-8 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(idx, 1)}
                            aria-label="Increase"
                            className="w-8 h-8 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-[#141413]">
                          {formatTmt(item.priceTmt * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cash on Delivery Payment Card */}
              <div className="p-3.5 rounded-xl bg-[#F3F2EE] border border-[#E3E1DB] space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-[#141413]">
                  <span>{copy.paymentMethodLabel}: {copy.codTitle}</span>
                  <Check className="w-4 h-4 text-[#2D4739]" />
                </div>
                <p className="text-xs text-[#65635E] leading-relaxed">
                  {copy.codSub}
                </p>
              </div>

              {/* Customer Checkout Form */}
              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-3.5">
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
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.phoneLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={copy.phonePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1.5">
                      {copy.cityLabel} *
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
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
                      {copy.instagramLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={64}
                      value={instagramHandle}
                      onChange={(e) => setInstagramHandle(e.target.value)}
                      placeholder={copy.instagramPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.addressLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={240}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={copy.addressPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.deliveryMethodLabel} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('courier')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                        deliveryMethod === 'courier'
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-white text-[#141413] border-[#E3E1DB] hover:border-[#141413]'
                      }`}
                    >
                      {copy.deliveryCourier}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('pickup')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors cursor-pointer ${
                        deliveryMethod === 'pickup'
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-white text-[#141413] border-[#E3E1DB] hover:border-[#141413]'
                      }`}
                    >
                      {copy.deliveryPickup}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1.5">
                    {copy.noteLabel}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder={copy.notePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E3E1DB] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#8C3B32]">{errorMsg}</p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer inside Sheet */}
        {!receipt && items.length > 0 && (
          <div className="p-5 border-t border-[#E3E1DB] bg-[#FCFCFA] shrink-0 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#65635E]">{copy.totalLabel}</span>
              <span className="text-lg font-semibold text-[#141413] tabular-nums">
                {formatTmt(totalTmt)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? copy.submitting : copy.submitOrder}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
