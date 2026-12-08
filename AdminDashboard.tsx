import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  ImagePlus,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase';
import { CATEGORY_LABELS, ORDER_STATUS_LABELS, t } from '../i18n';
import {
  deleteCustomRequest,
  deleteOrder,
  deleteProduct,
  fetchAdminCustomRequests,
  fetchAdminOrders,
  publishStarterCatalog,
  saveProduct,
  updateCustomRequestStatus,
  updateOrderStatus,
} from '../services/firestoreService';
import {
  CustomRequest,
  Language,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  ProductColor,
} from '../types';
import { compressImageFile, formatTmt } from '../utils/imageCompress';
import { SmartImage } from './SmartImage';

interface AdminDashboardProps {
  lang: Language;
  user: User | null;
  authReady: boolean;
  products: Product[];
  productsFromFirestore: boolean;
  onRefreshProducts: () => Promise<void>;
}

type AdminTab = 'orders' | 'catalog' | 'buylist';

const ALL_STATUSES: OrderStatus[] = ['New', 'Bought', 'Shipped', 'Delivered'];
const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One Size', '36', '37', '38', '39', '40', '41'];
const PRESET_COLORS: ProductColor[] = [
  { nameTk: 'Süýt ak', nameRu: 'Молочный', hex: '#F3EFE6' },
  { nameTk: 'Gara', nameRu: 'Чёрный', hex: '#141413' },
  { nameTk: 'Bež', nameRu: 'Бежевый', hex: '#C8B89E' },
  { nameTk: 'Zeýtun', nameRu: 'Оливковый', hex: '#636B52' },
  { nameTk: 'Şokolad', nameRu: 'Шоколадный', hex: '#4A372F' },
  { nameTk: 'Gök', nameRu: 'Синий', hex: '#2D4363' },
];

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  New: 'bg-[#141413] text-white border-[#141413]',
  Bought: 'bg-[#2D4739] text-white border-[#2D4739]',
  Shipped: 'bg-[#5A4E3C] text-white border-[#5A4E3C]',
  Delivered: 'bg-[#F3F2EE] text-[#141413] border-[#D5D2CA]',
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  user,
  authReady,
  products,
  productsFromFirestore,
  onRefreshProducts,
}) => {
  const copy = t(lang);

  // Email/Password Auth State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  // Orders filter & delete confirm
  const [orderSource, setOrderSource] = useState<'orders' | 'requests'>('orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedBuyList, setCopiedBuyList] = useState(false);

  // Product Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('clothes');
  const [priceTmt, setPriceTmt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sizesInput, setSizesInput] = useState('S, M, L, XL');
  const [selectedColors, setSelectedColors] = useState<ProductColor[]>([PRESET_COLORS[0]]);
  const [inStock, setInStock] = useState(true);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productMsg, setProductMsg] = useState('');

  const isSellerAuthenticated = Boolean(user && !user.isAnonymous);

  const loadAdminData = useCallback(async () => {
    if (!isSellerAuthenticated) return;
    setLoadingData(true);
    setDataError('');
    try {
      const [ords, reqs] = await Promise.all([
        fetchAdminOrders(),
        fetchAdminCustomRequests(),
      ]);
      setOrders(ords);
      setCustomRequests(reqs);
      const drafts: Record<string, string> = {};
      ords.forEach((o) => {
        drafts[o.id] = o.adminNote || '';
      });
      reqs.forEach((r) => {
        drafts[r.id] = r.adminNote || '';
      });
      setNoteDrafts(drafts);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoadingData(false);
    }
  }, [isSellerAuthenticated]);

  useEffect(() => {
    if (isSellerAuthenticated) {
      loadAdminData();
    }
  }, [isSellerAuthenticated, loadAdminData]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError(copy.validationError);
      return;
    }
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(copy.sellerLoginHint);
      } else {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const parsedSizes = useMemo(
    () =>
      sizesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 16),
    [sizesInput]
  );

  const togglePresetSize = (sz: string) => {
    const exists = parsedSizes.includes(sz);
    const next = exists ? parsedSizes.filter((x) => x !== sz) : [...parsedSizes, sz];
    setSizesInput(next.join(', '));
  };

  const buyListItems = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        titleTk: string;
        titleRu: string;
        size: string;
        colorNameTk: string;
        colorNameRu: string;
        colorHex: string;
        totalQty: number;
        orderIds: string[];
        customers: string[];
      }
    >();

    orders
      .filter((o) => o.status === 'New')
      .forEach((order) => {
        order.items.forEach((item) => {
          const key = `${item.productId}__${item.size}__${item.colorNameTk}`;
          const existing = map.get(key);
          if (existing) {
            existing.totalQty += item.quantity;
            if (!existing.orderIds.includes(order.id)) {
              existing.orderIds.push(order.id);
              existing.customers.push(`${order.customerName} (${order.city})`);
            }
          } else {
            map.set(key, {
              key,
              titleTk: item.titleTk,
              titleRu: item.titleRu,
              size: item.size,
              colorNameTk: item.colorNameTk,
              colorNameRu: item.colorNameRu,
              colorHex: item.colorHex,
              totalQty: item.quantity,
              orderIds: [order.id],
              customers: [`${order.customerName} (${order.city})`],
            });
          }
        });
      });

    return Array.from(map.values());
  }, [orders]);

  const newCustomRequests = useMemo(
    () => customRequests.filter((r) => r.status === 'New'),
    [customRequests]
  );

  const handleOrderStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setSavingId(order.id);
    try {
      const note = noteDrafts[order.id] ?? order.adminNote ?? '';
      await updateOrderStatus(order.id, nextStatus, note);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus, adminNote: note } : o))
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setSavingId(orderId);
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setConfirmDeleteId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleRequestStatusChange = async (req: CustomRequest, nextStatus: OrderStatus) => {
    setSavingId(req.id);
    try {
      const note = noteDrafts[req.id] ?? req.adminNote ?? '';
      await updateCustomRequestStatus(req.id, nextStatus, note);
      setCustomRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: nextStatus, adminNote: note } : r))
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    setSavingId(requestId);
    try {
      await deleteCustomRequest(requestId);
      setCustomRequests((prev) => prev.filter((r) => r.id !== requestId));
      setConfirmDeleteId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleMarkOrdersBought = async (orderIds: string[]) => {
    for (const oid of orderIds) {
      const target = orders.find((o) => o.id === oid);
      if (target && target.status === 'New') {
        await handleOrderStatusChange(target, 'Bought');
      }
    }
  };

  const handleCopyBuyList = async () => {
    const lines = buyListItems.map(
      (b) =>
        `• ${lang === 'tk' ? b.titleTk : b.titleRu} — ${b.size} / ${
          lang === 'tk' ? b.colorNameTk : b.colorNameRu
        } x${b.totalQty} [${b.customers.join(', ')}]`
    );
    const reqLines = newCustomRequests.map(
      (r) =>
        `• [Custom] ${r.itemTitle} — ${r.desiredSize || '-'} / ${r.desiredColor || '-'} x${r.quantity} (${r.customerName})`
    );
    const text = [...lines, ...reqLines].join('\n');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBuyList(true);
      setTimeout(() => setCopiedBuyList(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 520, 0.72);
      setImageUrl(compressed);
    } finally {
      setCompressingPhoto(false);
    }
  };

  const resetProductForm = () => {
    setEditingId(null);
    setProductName('');
    setDescription('');
    setCategory('clothes');
    setPriceTmt('');
    setImageUrl('');
    setSizesInput('S, M, L, XL');
    setSelectedColors([PRESET_COLORS[0]]);
    setInStock(true);
  };

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProductName(p.name || p.titleTk || p.titleRu);
    setDescription(lang === 'tk' ? p.descriptionTk : p.descriptionRu);
    setCategory(p.category);
    setPriceTmt(String(p.priceTmt));
    setImageUrl(p.imageUrl);
    setSizesInput(p.sizes.join(', '));
    setSelectedColors(p.colors.length ? p.colors : [PRESET_COLORS[0]]);
    setInStock(p.inStock);
    setAdminTab('catalog');
  };

  const handleToggleProductStock = async (p: Product) => {
    if (p.isStarter) return;
    await saveProduct(
      {
        name: p.name || p.titleTk,
        titleTk: p.titleTk,
        titleRu: p.titleRu,
        descriptionTk: p.descriptionTk,
        descriptionRu: p.descriptionRu,
        category: p.category,
        priceTmt: p.priceTmt,
        imageUrl: p.imageUrl,
        sizes: p.sizes,
        colors: p.colors,
        inStock: !p.inStock,
        featured: p.featured,
      },
      p.id
    );
    await onRefreshProducts();
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductMsg('');
    if (!productName.trim() || !priceTmt || !imageUrl.trim() || parsedSizes.length === 0) {
      setProductMsg(copy.validationError);
      return;
    }
    setSavingProduct(true);
    try {
      await saveProduct(
        {
          name: productName.trim(),
          titleTk: productName.trim(),
          titleRu: productName.trim(),
          descriptionTk: description.trim(),
          descriptionRu: description.trim(),
          category,
          priceTmt: Number(priceTmt),
          imageUrl,
          sizes: parsedSizes,
          colors: selectedColors.length ? selectedColors : [PRESET_COLORS[0]],
          inStock,
          featured: true,
        },
        editingId ?? undefined
      );
      resetProductForm();
      await onRefreshProducts();
      setProductMsg('Saved');
      setTimeout(() => setProductMsg(''), 2500);
    } catch {
      setProductMsg(copy.validationError);
    } finally {
      setSavingProduct(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-sm text-[#65635E]">
        Loading...
      </div>
    );
  }

  if (!isSellerAuthenticated) {
    return (
      <section className="max-w-md mx-auto px-4 py-12 pb-24">
        <div className="bg-white border border-[#E3E1DB] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F3F2EE] flex items-center justify-center mx-auto text-[#141413]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#141413]">
              {copy.ownerLoginTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#65635E] leading-relaxed">
              {copy.ownerLoginDesc}
            </p>
          </div>

          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1.5">
                {copy.emailLabel}
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="seller@mystyle.tm"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1.5">
                {copy.passwordLabel}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm focus:outline-none focus:border-[#2D4739]"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-[#8C3B32] leading-relaxed">{authError}</p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {signingIn ? '...' : copy.signInBtn}
            </button>
          </form>

          <p className="text-[11px] text-[#65635E] leading-relaxed text-center pt-2 border-t border-[#E3E1DB]">
            {copy.sellerLoginHint}
          </p>
        </div>
      </section>
    );
  }

  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);
  const filteredRequests =
    statusFilter === 'all'
      ? customRequests
      : customRequests.filter((r) => r.status === statusFilter);

  const newOrdersCount = orders.filter((o) => o.status === 'New').length;
  const newReqCount = customRequests.filter((r) => r.status === 'New').length;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-14 space-y-6">
      {/* Seller Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E1DB] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413]">
            {copy.ownerTitle}
          </h1>
          <div className="text-xs text-[#65635E] mt-0.5 flex items-center gap-2">
            <span>{user?.email}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {newOrdersCount + newReqCount} {ORDER_STATUS_LABELS.New[lang]}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAdminData}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-[#F3F2EE] text-xs font-medium text-[#141413] flex items-center gap-1.5 hover:bg-[#E7E4DC] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E3E1DB] bg-white text-xs font-medium text-[#141413] flex items-center gap-1.5 hover:bg-[#F3F2EE] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.signOut}</span>
          </button>
        </div>
      </div>

      {dataError && (
        <div className="p-3.5 rounded-xl bg-[#8C3B32]/10 border border-[#8C3B32]/30 text-xs text-[#8C3B32]">
          {dataError}
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F3F2EE] rounded-xl w-fit">
        {(
          [
            { id: 'orders', label: `${copy.tabOrders} (${orders.length + customRequests.length})`, icon: Package },
            { id: 'catalog', label: copy.tabCatalog, icon: Plus },
            { id: 'buylist', label: `${copy.tabBuyList} (${buyListItems.length + newCustomRequests.length})`, icon: ShoppingCart },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAdminTab(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-white text-[#141413] shadow-sm'
                  : 'text-[#65635E] hover:text-[#141413]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MANAGE ORDERS */}
      {adminTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F3F2EE] rounded-xl">
              <button
                type="button"
                onClick={() => setOrderSource('orders')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  orderSource === 'orders' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#65635E]'
                }`}
              >
                {copy.catalogOrdersLabel} ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderSource('requests')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  orderSource === 'requests' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#65635E]'
                }`}
              >
                {copy.customRequestsLabel} ({customRequests.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-white text-[#65635E] border-[#E3E1DB]'
                }`}
              >
                {copy.allStatuses}
              </button>
              {ALL_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#65635E] border-[#E3E1DB]'
                  }`}
                >
                  {ORDER_STATUS_LABELS[st][lang]}
                </button>
              ))}
            </div>
          </div>

          {orderSource === 'orders' ? (
            filteredOrders.length === 0 ? (
              <div className="p-10 text-center bg-white border border-[#E3E1DB] rounded-2xl text-sm text-[#65635E]">
                No orders found.
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E3E1DB] rounded-2xl p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm tabular-nums text-[#141413]">
                            {order.orderCode}
                          </span>
                          <span aria-hidden="true" className="text-[#65635E]">·</span>
                          <span className="font-semibold text-sm text-[#141413]">
                            {order.customerName}
                          </span>
                          <span aria-hidden="true" className="text-[#65635E]">·</span>
                          <span className="text-xs text-[#65635E]">{order.city}</span>
                        </div>
                        {order.deliveryAddress && (
                          <div className="text-xs text-[#141413]">
                            {order.deliveryAddress}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#65635E]">
                          <span className="font-medium text-[#141413]">{order.customerPhone}</span>
                          {order.instagramHandle && (
                            <a
                              href={`https://instagram.com/${order.instagramHandle.replace(/^@/, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#2D4739] hover:underline"
                            >
                              <span>{order.instagramHandle}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-semibold tabular-nums text-[#141413]">
                          {formatTmt(order.totalTmt)}
                        </div>
                        <div className="text-xs text-[#65635E]">
                          {ORDER_STATUS_LABELS[order.status][lang]} ·{' '}
                          {order.deliveryMethod === 'pickup'
                            ? copy.deliveryPickup
                            : copy.deliveryCourier}{' '}
                          (COD)
                        </div>
                      </div>
                    </div>

                    {/* Line items */}
                    <div className="border-t border-b border-[#E3E1DB] py-3 space-y-2">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="flex items-center justify-between text-sm gap-3"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            <span className="font-medium text-[#141413] truncate">
                              {lang === 'tk' ? item.titleTk : item.titleRu}
                            </span>
                            <span className="text-xs text-[#65635E] shrink-0">
                              {item.size} · x{item.quantity}
                            </span>
                          </div>
                          <span className="text-xs font-medium tabular-nums shrink-0">
                            {formatTmt(item.priceTmt * item.quantity)}
                          </span>
                        </div>
                      ))}
                      {order.customerNote && (
                        <p className="text-xs text-[#65635E] pt-1">Note: {order.customerNote}</p>
                      )}
                    </div>

                    {/* Status Buttons + Note + Delete */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {ALL_STATUSES.map((st) => {
                          const active = order.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={savingId === order.id}
                              onClick={() => handleOrderStatusChange(order, st)}
                              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                active
                                  ? STATUS_BADGE_STYLES[st]
                                  : 'bg-[#FCFCFA] text-[#65635E] border-[#E3E1DB] hover:border-[#141413]'
                              }`}
                            >
                              {ORDER_STATUS_LABELS[st][lang]}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                        <input
                          type="text"
                          value={noteDrafts[order.id] ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          placeholder={copy.adminNoteLabel}
                          className="flex-1 min-w-[160px] max-w-xs min-h-[40px] px-3 py-1.5 rounded-lg bg-[#FCFCFA] border border-[#E3E1DB] text-xs focus:outline-none focus:border-[#2D4739]"
                        />
                        <button
                          type="button"
                          disabled={savingId === order.id}
                          onClick={() => handleOrderStatusChange(order, order.status)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#F3F2EE] text-xs font-medium text-[#141413] hover:bg-[#E7E4DC] cursor-pointer whitespace-nowrap"
                        >
                          {copy.saveNote}
                        </button>
                        {confirmDeleteId === order.id ? (
                          <button
                            type="button"
                            disabled={savingId === order.id}
                            onClick={() => handleDeleteOrder(order.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#8C3B32] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            {copy.confirmDelete}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(order.id)}
                            aria-label={copy.deleteOrder}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E3E1DB] text-[#8C3B32] text-xs font-medium hover:bg-[#8C3B32]/10 cursor-pointer flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{copy.deleteOrder}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredRequests.length === 0 ? (
            <div className="p-10 text-center bg-white border border-[#E3E1DB] rounded-2xl text-sm text-[#65635E]">
              No custom requests found.
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white border border-[#E3E1DB] rounded-2xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm tabular-nums text-[#141413]">
                          {req.requestCode}
                        </span>
                        <span aria-hidden="true" className="text-[#65635E]">·</span>
                        <span className="font-semibold text-sm text-[#141413]">
                          {req.itemTitle}
                        </span>
                      </div>
                      <p className="text-xs text-[#65635E] leading-relaxed">{req.description}</p>
                      <div className="text-xs text-[#65635E] flex flex-wrap gap-2 pt-1">
                        <span>{req.customerName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#141413]">{req.customerPhone}</span>
                      </div>
                    </div>

                    {req.referenceUrl && req.referenceUrl.startsWith('data:image/') ? (
                      <SmartImage
                        src={req.referenceUrl}
                        alt={req.itemTitle}
                        className="w-20 h-20 rounded-xl shrink-0"
                      />
                    ) : req.referenceUrl ? (
                      <a
                        href={req.referenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-[#2D4739] underline inline-flex items-center gap-1"
                      >
                        <span>Reference Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E3E1DB]">
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_STATUSES.map((st) => {
                        const active = req.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={savingId === req.id}
                            onClick={() => handleRequestStatusChange(req, st)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              active
                                ? STATUS_BADGE_STYLES[st]
                                : 'bg-[#FCFCFA] text-[#65635E] border-[#E3E1DB] hover:border-[#141413]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[st][lang]}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteRequest(req.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E3E1DB] text-[#8C3B32] text-xs font-medium hover:bg-[#8C3B32]/10 cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{copy.deleteOrder}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANAGE PRODUCTS */}
      {adminTab === 'catalog' && (
        <div className="grid lg:grid-cols-5 gap-6 items-start">
          {/* Add / Edit Product Form */}
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-2 bg-white border border-[#E3E1DB] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#141413]">
                {editingId ? copy.editProductTitle : copy.addProductTitle}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs text-[#65635E] underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Linen Oversized Shirt..."
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm"
                >
                  {(['clothes', 'shoes', 'luxury', 'other'] as ProductCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Price (TMT) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={priceTmt}
                  onChange={(e) => setPriceTmt(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Available Sizes (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                placeholder="S, M, L, XL or 38, 39, 40"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm mb-2"
              />
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SIZES.map((sz) => {
                  const active = parsedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => togglePresetSize(sz)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-[#FCFCFA] text-[#65635E] border-[#E3E1DB]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Description
              </label>
              <textarea
                rows={2}
                maxLength={800}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-sm"
              />
            </div>

            {/* Photo Upload (compressed) or URL */}
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1">
                Photo Upload (auto-compressed) or Image URL *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={imageUrl.startsWith('data:') ? '[Compressed photo ready]' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or upload"
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#FCFCFA] border border-[#E3E1DB] text-xs"
                />
                <label className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F3F2EE] border border-[#E3E1DB] text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-[#E7E4DC] shrink-0">
                  <ImagePlus className="w-4 h-4" />
                  <span>{compressingPhoto ? '...' : copy.uploadPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductPhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* Colors */}
            <div>
              <label className="block text-xs font-medium text-[#141413] mb-1.5">
                {copy.colorsLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_COLORS.map((col) => {
                  const active = selectedColors.some((c) => c.hex === col.hex);
                  return (
                    <button
                      key={col.hex}
                      type="button"
                      onClick={() =>
                        setSelectedColors((prev) =>
                          active
                            ? prev.filter((c) => c.hex !== col.hex)
                            : [...prev.slice(0, 11), col]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-[#FCFCFA] text-[#65635E] border-[#E3E1DB]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{lang === 'tk' ? col.nameTk : col.nameRu}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="w-4 h-4 accent-[#2D4739]"
              />
              <span>{copy.inStock}</span>
            </label>

            {productMsg && (
              <p className="text-xs font-medium text-[#2D4739]">{productMsg}</p>
            )}

            <button
              type="submit"
              disabled={savingProduct || compressingPhoto}
              className="w-full min-h-[46px] rounded-xl bg-[#141413] text-white text-sm font-semibold hover:bg-[#2D4739] disabled:opacity-50 cursor-pointer"
            >
              {savingProduct ? copy.submitting : editingId ? copy.editProductTitle : copy.addProductTitle}
            </button>
          </form>

          {/* Existing Products List */}
          <div className="lg:col-span-3 space-y-3">
            {!productsFromFirestore && (
              <div className="p-4 rounded-2xl bg-[#F3F2EE] border border-[#E3E1DB] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#65635E]">
                  Showing starter showcase items. Save them to Firestore to edit or customize:
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await publishStarterCatalog();
                    await onRefreshProducts();
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2D4739] text-white text-xs font-medium hover:bg-[#141413] cursor-pointer"
                >
                  {copy.publishStarterBtn}
                </button>
              </div>
            )}

            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E3E1DB] rounded-2xl p-3.5 flex items-center gap-4"
              >
                <SmartImage
                  src={p.imageUrl}
                  alt={lang === 'tk' ? p.titleTk : p.titleRu}
                  className="w-20 h-20 rounded-xl shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="font-semibold text-sm text-[#141413] truncate">
                    {lang === 'tk' ? p.titleTk : p.titleRu}
                  </div>
                  <div className="text-xs text-[#65635E]">
                    {CATEGORY_LABELS[p.category][lang]} · {formatTmt(p.priceTmt)} ·{' '}
                    {p.sizes.join(', ')}
                  </div>
                </div>
                {!p.isStarter && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleProductStock(p)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        p.inStock
                          ? 'bg-[#2D4739]/10 text-[#2D4739] border-[#2D4739]/30'
                          : 'bg-[#F3F2EE] text-[#65635E] border-[#E3E1DB]'
                      }`}
                    >
                      {p.inStock ? copy.inStock : copy.outOfStock}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      aria-label="Edit product"
                      className="w-10 h-10 rounded-xl bg-[#F3F2EE] flex items-center justify-center hover:bg-[#E7E4DC] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteProduct(p.id);
                        await onRefreshProducts();
                      }}
                      aria-label="Delete product"
                      className="w-10 h-10 rounded-xl bg-[#F3F2EE] text-[#8C3B32] flex items-center justify-center hover:bg-[#E7E4DC] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: THINGS TO BUY IN VIETNAM */}
      {adminTab === 'buylist' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#141413]">
                {copy.buyListTitle}
              </h2>
              <p className="text-xs text-[#65635E] mt-0.5">{copy.buyListSubtitle}</p>
            </div>
            {(buyListItems.length > 0 || newCustomRequests.length > 0) && (
              <button
                type="button"
                onClick={handleCopyBuyList}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#141413] text-white text-xs font-medium flex items-center gap-2 hover:bg-[#2D4739] cursor-pointer"
              >
                {copiedBuyList ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedBuyList ? copy.copied : copy.copyBuyList}</span>
              </button>
            )}
          </div>

          {buyListItems.length === 0 && newCustomRequests.length === 0 ? (
            <div className="p-10 text-center bg-white border border-[#E3E1DB] rounded-2xl text-sm text-[#65635E]">
              {copy.buyListEmpty}
            </div>
          ) : (
            <div className="space-y-4">
              {buyListItems.map((row) => (
                <div
                  key={row.key}
                  className="bg-white border border-[#E3E1DB] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: row.colorHex }}
                      />
                      <span className="font-semibold text-sm text-[#141413]">
                        {lang === 'tk' ? row.titleTk : row.titleRu}
                      </span>
                      <span className="font-semibold text-sm tabular-nums text-[#2D4739]">
                        × {row.totalQty}
                      </span>
                    </div>
                    <div className="text-xs text-[#65635E]">
                      {row.size} · {lang === 'tk' ? row.colorNameTk : row.colorNameRu} ·{' '}
                      {row.customers.join(', ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleMarkOrdersBought(row.orderIds)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2D4739] text-white text-xs font-medium hover:bg-[#141413] transition-colors shrink-0 cursor-pointer"
                  >
                    {copy.markBought}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
