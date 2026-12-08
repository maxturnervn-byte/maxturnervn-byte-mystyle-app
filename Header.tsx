import React from 'react';
import { PackagePlus, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import { t } from '../i18n';
import { Language } from '../types';

export type ActiveTab = 'catalog' | 'custom' | 'owners';

interface HeaderProps {
  lang: Language;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onScrollToDelivery: () => void;
  bagCount: number;
  onOpenBag: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  activeTab,
  onSelectTab,
  onScrollToDelivery,
  bagCount,
  onOpenBag,
}) => {
  const copy = t(lang);

  return (
    <>
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#FCFCFA]/95 backdrop-blur-md border-b border-[#E3E1DB]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('catalog')}
            className="font-display text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D4739] rounded"
          >
            {copy.brand}
          </button>

          {/* Zone 2: Clean single-line text navigation links (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#65635E]"
          >
            <button
              type="button"
              onClick={() => onSelectTab('catalog')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                activeTab === 'catalog'
                  ? 'text-[#141413] border-[#141413]'
                  : 'border-transparent hover:text-[#141413]'
              }`}
            >
              {copy.navCatalog}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('custom')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                activeTab === 'custom'
                  ? 'text-[#141413] border-[#141413]'
                  : 'border-transparent hover:text-[#141413]'
              }`}
            >
              {copy.navCustomRequest}
            </button>
            <button
              type="button"
              onClick={onScrollToDelivery}
              className="py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b border-transparent hover:text-[#141413]"
            >
              {copy.navDelivery}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('owners')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                activeTab === 'owners'
                  ? 'text-[#141413] border-[#141413]'
                  : 'border-transparent hover:text-[#141413]'
              }`}
            >
              {copy.navOwners}
            </button>
          </nav>

          {/* Zone 3: Single primary action (Order Bag) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenBag}
              className="min-h-[40px] md:min-h-[42px] px-4 py-2 rounded-xl bg-[#141413] text-white text-xs sm:text-sm font-medium flex items-center gap-2 hover:bg-[#2D4739] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D4739]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{copy.navBag}</span>
              <span className="tabular-nums font-semibold">({bagCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FCFCFA]/95 backdrop-blur-md border-t border-[#E3E1DB] pb-safe"
      >
        <div className="grid grid-cols-4 h-[58px] items-center">
          <button
            type="button"
            onClick={() => onSelectTab('catalog')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'catalog' ? 'text-[#2D4739]' : 'text-[#65635E]'
            }`}
          >
            <Store className="w-5 h-5" />
            <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[80px]">
              {copy.navCatalog}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('custom')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'custom' ? 'text-[#2D4739]' : 'text-[#65635E]'
            }`}
          >
            <PackagePlus className="w-5 h-5" />
            <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[80px]">
              {copy.navCustomRequest}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBag}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#141413] cursor-pointer relative"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="text-[11px] font-medium whitespace-nowrap tabular-nums">
              {copy.navBag} · {bagCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('owners')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === 'owners' ? 'text-[#2D4739]' : 'text-[#65635E]'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
            <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-[80px]">
              {copy.navOwners}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
