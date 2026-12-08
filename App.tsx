import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowRight, PackagePlus, Search } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { CheckoutSheet } from './components/CheckoutSheet';
import { CustomRequestView } from './components/CustomRequestView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ActiveTab, Header } from './components/Header';
import { ProductModal } from './components/ProductModal';
import { SmartImage } from './components/SmartImage';
import { HERO_IMAGE_URL, STARTER_PRODUCTS } from './data/starterCatalog';
import { auth, testConnection } from './firebase';
import { CATEGORY_LABELS, t } from './i18n';
import { fetchPublicProducts, getCachedCatalog } from './services/firestoreService';
import { CartItem, Language, Product, ProductCategory } from './types';
import { formatTmt } from './utils/imageCompress';

const LANG_STORAGE_KEY = 'mystyle_tm_lang_v1';
const BAG_STORAGE_KEY = 'mystyle_tm_bag_v1';

function StorefrontApp() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ru' ? 'ru' : 'tk';
    } catch {
      return 'tk';
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
      return 'owners';
    }
    return 'catalog';
  });

  const [products, setProducts] = useState<Product[]>(() => getCachedCatalog() ?? STARTER_PRODUCTS);
  const [productsFromFirestore, setProductsFromFirestore] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);

  const [bag, setBag] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const deliveryRef = useRef<HTMLElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);

  const copy = t(lang);

  const navigateTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    try {
      const targetPath = tab === 'owners' ? '/admin' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } catch {
      // Ignore history errors in sandboxed iframes
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(window.location.pathname === '/admin' ? 'owners' : 'catalog');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage error
    }
  }, [bag]);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadProducts = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetchPublicProducts();
      setProducts(res.products);
      setProductsFromFirestore(res.fromFirestore);
    } catch {
      // Keep cached or starter catalog on slow/offline failure
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = selectedCategory === 'all' || p.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        p.titleTk.toLowerCase().includes(q) ||
        p.titleRu.toLowerCase().includes(q) ||
        p.descriptionTk.toLowerCase().includes(q) ||
        p.descriptionRu.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const handleAddToBag = (item: CartItem, openCheckout: boolean) => {
    setBag((prev) => {
      const existingIdx = prev.findIndex(
        (x) =>
          x.productId === item.productId &&
          x.size === item.size &&
          x.colorNameTk === item.colorNameTk
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: Math.min(20, next[existingIdx].quantity + item.quantity),
        };
        return next;
      }
      return [...prev, item];
    });
    if (openCheckout) {
      setBagOpen(true);
    }
  };

  const handleUpdateQty = (index: number, delta: number) => {
    setBag((prev) =>
      prev
        .map((item, i) => (i === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (index: number) => {
    setBag((prev) => prev.filter((_, i) => i !== index));
  };

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  const handleScrollToDelivery = () => {
    if (activeTab !== 'catalog') {
      navigateTab('catalog');
      setTimeout(() => deliveryRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    } else {
      deliveryRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FCFCFA] text-[#141413] flex flex-col">
      <Header
        lang={lang}
        activeTab={activeTab}
        onSelectTab={navigateTab}
        onScrollToDelivery={handleScrollToDelivery}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      {/* Non-sticky Bilingual Switch & Route Strip */}
      <div className="border-b border-[#E3E1DB] bg-[#FCFCFA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <span className="text-xs text-[#65635E] truncate">{copy.heroKicker}</span>

          <div
            role="group"
            aria-label="Language"
            className="flex items-center gap-1 p-0.5 bg-[#F3F2EE] rounded-lg shrink-0"
          >
            <button
              type="button"
              onClick={() => setLang('tk')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'tk' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#65635E]'
              }`}
            >
              Türkmençe
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'ru' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#65635E]'
              }`}
            >
              Русский
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1">
        {activeTab === 'catalog' && (
          <>
            {/* Section 1: Storefront Hero */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-8">
              <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center space-y-5 py-2">
                  <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141413] leading-[1.08] [text-wrap:balance]">
                    {copy.heroTitle}
                  </h1>
                  <p className="text-sm sm:text-base text-[#65635E] leading-relaxed max-w-md">
                    {copy.heroSubtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2D4739] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{copy.heroCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('custom')}
                      className="min-h-[46px] px-5 py-3 rounded-xl bg-[#F3F2EE] text-[#141413] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#E7E4DC] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <PackagePlus className="w-4 h-4" />
                      <span>{copy.heroSecondaryCta}</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <SmartImage
                    src={HERO_IMAGE_URL}
                    alt="My_style.tm Vietnam to Turkmenistan boutique"
                    priority
                    className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[240px] sm:min-h-[340px] rounded-2xl border border-[#E3E1DB]"
                  />
                </div>
              </div>

              {/* 3-Column Trust Strip below hero split */}
              <div className="mt-8 pt-6 border-t border-[#E3E1DB] grid sm:grid-cols-3 gap-6">
                <div>
                  <div className="text-sm font-semibold text-[#141413]">{copy.trustFastTitle}</div>
                  <div className="text-xs text-[#65635E] mt-1">{copy.trustFastDesc}</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141413]">{copy.trustDirectTitle}</div>
                  <div className="text-xs text-[#65635E] mt-1">{copy.trustDirectDesc}</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141413]">{copy.trustPayTitle}</div>
                  <div className="text-xs text-[#65635E] mt-1">{copy.trustPayDesc}</div>
                </div>
              </div>
            </section>

            {/* Section 2: Product Catalog Grid */}
            <section
              ref={catalogRef}
              className="max-w-6xl mx-auto px-4 sm:px-6 py-8 border-t border-[#E3E1DB] space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl font-semibold text-[#141413]">
                    {copy.catalogHeading}
                  </h2>
                  <p className="text-sm text-[#65635E] mt-1">{copy.catalogSub}</p>
                </div>

                {/* Search Box */}
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-[#65635E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
                  />
                </div>
              </div>

              {/* Interactive Category Filter Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(['all', 'clothes', 'shoes', 'luxury', 'other'] as const).map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#141413] text-white'
                          : 'bg-[#F3F2EE] text-[#65635E] hover:text-[#141413]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat][lang]}
                    </button>
                  );
                })}
              </div>

              {/* Grid */}
              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center space-y-3 bg-white border border-[#E3E1DB] rounded-2xl">
                  <p className="text-sm text-[#65635E]">
                    {loadingCatalog ? '...' : copy.noProducts}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTab('custom')}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#141413] text-white text-sm font-medium hover:bg-[#2D4739] cursor-pointer"
                  >
                    {copy.heroSecondaryCta}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {filteredProducts.map((product) => {
                    const title = lang === 'tk' ? product.titleTk : product.titleRu;
                    return (
                      <article
                        key={product.id}
                        className="group bg-white border border-[#E3E1DB] rounded-2xl overflow-hidden flex flex-col hover:-translate-y-0.5 transition-transform duration-200"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D4739]"
                        >
                          <SmartImage
                            src={product.imageUrl}
                            alt={title}
                            className="aspect-[4/3] w-full"
                          />
                          <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                            <div className="space-y-1.5">
                              <div className="text-[11px] text-[#65635E] flex items-center gap-1.5">
                                <span>{CATEGORY_LABELS[product.category][lang]}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    product.inStock ? 'text-[#2D4739]' : 'text-[#8C3B32]'
                                  }
                                >
                                  {product.inStock ? copy.inStock : copy.outOfStock}
                                </span>
                              </div>
                              <h3 className="text-sm sm:text-base font-semibold text-[#141413] leading-snug line-clamp-2">
                                {title}
                              </h3>
                            </div>

                            <div className="space-y-2.5 pt-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm sm:text-base font-semibold text-[#141413] tabular-nums">
                                  {formatTmt(product.priceTmt)}
                                </span>
                                <div className="flex items-center gap-1">
                                  {product.colors.slice(0, 4).map((c, idx) => (
                                    <span
                                      key={`${c.hex}-${idx}`}
                                      title={lang === 'tk' ? c.nameTk : c.nameRu}
                                      className="w-3 h-3 rounded-full border border-black/20"
                                      style={{ backgroundColor: c.hex }}
                                    />
                                  ))}
                                </div>
                              </div>

                              <div className="text-[11px] text-[#65635E] truncate">
                                {copy.sizesLabel}: {product.sizes.join(' / ')}
                              </div>
                            </div>
                          </div>
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 3: How Delivery & Custom Request Works */}
            <section
              ref={deliveryRef}
              className="max-w-6xl mx-auto px-4 sm:px-6 py-10 border-t border-[#E3E1DB]"
            >
              <div className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 space-y-3">
                  <h2 className="font-display text-3xl font-semibold text-[#141413]">
                    {copy.deliverySectionTitle}
                  </h2>
                  <p className="text-sm text-[#65635E] leading-relaxed">
                    {copy.noOnlinePayBanner}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTab('custom')}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#141413] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#2D4739] transition-colors cursor-pointer"
                  >
                    <PackagePlus className="w-4 h-4" />
                    <span>{copy.heroSecondaryCta}</span>
                  </button>
                </div>

                <div className="lg:col-span-8 grid sm:grid-cols-3 gap-5">
                  <div className="p-5 rounded-2xl bg-[#F3F2EE]">
                    <div className="text-sm font-semibold text-[#141413]">{copy.step1Title}</div>
                    <p className="mt-2 text-xs text-[#65635E] leading-relaxed">{copy.step1Desc}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#F3F2EE]">
                    <div className="text-sm font-semibold text-[#141413]">{copy.step2Title}</div>
                    <p className="mt-2 text-xs text-[#65635E] leading-relaxed">{copy.step2Desc}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#F3F2EE]">
                    <div className="text-sm font-semibold text-[#141413]">{copy.step3Title}</div>
                    <p className="mt-2 text-xs text-[#65635E] leading-relaxed">{copy.step3Desc}</p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'custom' && (
          <CustomRequestView
            lang={lang}
            onBackToCatalog={() => navigateTab('catalog')}
          />
        )}

        {activeTab === 'owners' && (
          <AdminDashboard
            lang={lang}
            user={user}
            authReady={authReady}
            products={products}
            productsFromFirestore={productsFromFirestore}
            onRefreshProducts={loadProducts}
          />
        )}
      </main>

      {/* Footer with Seller Login button */}
      <footer className="border-t border-[#E3E1DB] bg-[#FCFCFA] pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#65635E]">
          <span>{copy.footerNote}</span>
          <div className="flex items-center gap-4">
            <a
              href="https://instagram.com/my_style.tm"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141413] underline"
            >
              @my_style.tm
            </a>
            <button
              type="button"
              onClick={() => navigateTab('owners')}
              className="hover:text-[#141413] underline font-medium cursor-pointer"
            >
              {copy.sellerFooterBtn}
            </button>
          </div>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        lang={lang}
        onClose={() => setActiveProduct(null)}
        onAddToBag={handleAddToBag}
      />

      <CheckoutSheet
        open={bagOpen}
        lang={lang}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBag([])}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
