import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { CATEGORY_LABELS, t } from '../i18n';
import { CartItem, Language, Product } from '../types';
import { formatTmt } from '../utils/imageCompress';
import { SmartImage } from './SmartImage';

interface ProductModalProps {
  product: Product | null;
  lang: Language;
  onClose: () => void;
  onAddToBag: (item: CartItem, openCheckout: boolean) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  lang,
  onClose,
  onAddToBag,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColorIdx, setSelectedColorIdx] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] ?? 'One Size');
      setSelectedColorIdx(0);
      setQuantity(1);
    }
  }, [product]);

  if (!product) return null;

  const copy = t(lang);
  const title = lang === 'tk' ? product.titleTk : product.titleRu;
  const description = lang === 'tk' ? product.descriptionTk : product.descriptionRu;
  const categoryLabel = CATEGORY_LABELS[product.category][lang];
  const activeColor = product.colors[selectedColorIdx] ?? product.colors[0];

  const handleAction = (openCheckout: boolean) => {
    if (!product.inStock) return;
    onAddToBag(
      {
        productId: product.id,
        titleTk: product.titleTk,
        titleRu: product.titleRu,
        size: selectedSize || product.sizes[0] || 'One Size',
        colorNameTk: activeColor?.nameTk ?? 'Default',
        colorNameRu: activeColor?.nameRu ?? 'Базовый',
        colorHex: activeColor?.hex ?? '#141413',
        priceTmt: product.priceTmt,
        quantity,
        imageUrl: product.imageUrl,
      },
      openCheckout
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#FCFCFA] rounded-t-3xl sm:rounded-3xl border border-[#E3E1DB] max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D5D2CA]" />
        </div>

        <div className="grid sm:grid-cols-2">
          {/* Product Image */}
          <div className="relative bg-[#F3F2EE]">
            <SmartImage
              src={product.imageUrl}
              alt={title}
              priority
              className="aspect-[4/3] sm:aspect-auto sm:h-full w-full"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#FCFCFA]/90 backdrop-blur border border-[#E3E1DB] flex items-center justify-center text-[#141413] hover:bg-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#65635E]">
                <span>{categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className={product.inStock ? 'text-[#2D4739] font-medium' : 'text-[#8C3B32] font-medium'}>
                  {product.inStock ? copy.inStock : copy.outOfStock}
                </span>
              </div>

              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413] leading-tight">
                  {title}
                </h3>
                <p className="mt-2 text-xl font-semibold text-[#141413] tabular-nums">
                  {formatTmt(product.priceTmt)}
                </p>
              </div>

              {description && (
                <p className="text-sm text-[#65635E] leading-relaxed">{description}</p>
              )}

              {/* Size Selector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#65635E]">{copy.chooseSize}</div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`min-h-[44px] min-w-[48px] px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#141413] text-white border-[#141413]'
                            : 'bg-white text-[#141413] border-[#E3E1DB] hover:border-[#141413]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#65635E]">{copy.chooseColor}</div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color, idx) => {
                    const active = selectedColorIdx === idx;
                    const colorLabel = lang === 'tk' ? color.nameTk : color.nameRu;
                    return (
                      <button
                        key={`${color.hex}-${idx}`}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium border flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#141413] text-white border-[#141413]'
                            : 'bg-white text-[#141413] border-[#E3E1DB] hover:border-[#141413]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{colorLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-[#65635E]">{copy.quantity}</span>
                <div className="flex items-center gap-1 border border-[#E3E1DB] rounded-xl bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#F3F2EE] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#F3F2EE] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => handleAction(true)}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {copy.quickOrder} · {formatTmt(product.priceTmt * quantity)}
              </button>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => handleAction(false)}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F3F2EE] text-[#141413] text-sm font-medium hover:bg-[#E7E4DC] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {copy.addToBag}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
