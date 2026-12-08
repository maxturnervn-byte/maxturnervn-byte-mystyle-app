import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_PRODUCTS } from '../data/starterCatalog';
import {
  auth,
  BLUEPRINT_LIMITS,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  CustomRequest,
  DeliveryMethod,
  Language,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductCategory,
  ProductColor,
} from '../types';

const CATALOG_CACHE_KEY = 'mystyle_tm_catalog_cache_v2';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function makeNumericCode(prefix: 'MS' | 'REQ'): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `${prefix}-${num}`;
}

export function getCachedCatalog(): Product[] | null {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items: Product[]; cachedAt: number };
    if (!Array.isArray(parsed.items)) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

function setCachedCatalog(items: Product[]) {
  try {
    const serializable = items.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest);
    localStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ items: serializable, cachedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota issues
  }
}

function normalizeCategory(raw: string): ProductCategory {
  if (raw === 'clothes' || raw === 'shoes' || raw === 'luxury' || raw === 'other') {
    return raw;
  }
  if (raw === 'apparel' || raw === 'outerwear' || raw === 'dresses') return 'clothes';
  if (raw === 'bags' || raw === 'accessories') return 'luxury';
  return 'other';
}

export async function fetchPublicProducts(): Promise<{
  products: Product[];
  fromFirestore: boolean;
}> {
  const path = 'products';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { products: STARTER_PRODUCTS, fromFirestore: false };
    }
    const products: Product[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const fallbackName = String(data.name || data.titleTk || data.titleRu || 'Item');
      return {
        id: d.id,
        name: fallbackName,
        titleTk: String(data.titleTk || fallbackName),
        titleRu: String(data.titleRu || fallbackName),
        descriptionTk: String(data.descriptionTk || data.description || ''),
        descriptionRu: String(data.descriptionRu || data.description || ''),
        category: normalizeCategory(String(data.category || 'other')),
        priceTmt: Number(data.priceTmt ?? data.price ?? 0),
        imageUrl: String(data.imageUrl || ''),
        sizes: Array.isArray(data.sizes) && data.sizes.length ? (data.sizes as string[]) : ['One Size'],
        colors:
          Array.isArray(data.colors) && data.colors.length
            ? (data.colors as ProductColor[])
            : [{ nameTk: 'Standart', nameRu: 'Стандарт', hex: '#141413' }],
        inStock: data.inStock !== false,
        featured: Boolean(data.featured),
        createdByUid: String(data.createdByUid || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
    setCachedCatalog(products);
    return { products, fromFirestore: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SubmitOrderInput {
  customerName: string;
  customerPhone: string;
  city: string;
  deliveryAddress: string;
  instagramHandle: string;
  customerNote: string;
  deliveryMethod: DeliveryMethod;
  items: OrderItem[];
  language: Language;
}

export async function submitOrder(
  input: SubmitOrderInput
): Promise<{ id: string; orderCode: string; totalTmt: number }> {
  const docId = makeDocId('ord');
  const orderCode = makeNumericCode('MS');
  const path = `orders/${docId}`;

  const customerName = input.customerName.trim().slice(0, BLUEPRINT_LIMITS.customerNameMax);
  const customerPhone = input.customerPhone.trim().slice(0, BLUEPRINT_LIMITS.customerPhoneMax);
  const city = input.city.trim().slice(0, BLUEPRINT_LIMITS.cityMax);
  const deliveryAddress = input.deliveryAddress.trim().slice(0, BLUEPRINT_LIMITS.addressMax);
  const instagramHandle = input.instagramHandle.trim().slice(0, BLUEPRINT_LIMITS.instagramMax);
  const customerNote = input.customerNote.trim().slice(0, BLUEPRINT_LIMITS.noteMax);
  const items = input.items.slice(0, 20).map((item) => ({
    productId: item.productId.slice(0, 128),
    titleTk: item.titleTk.slice(0, BLUEPRINT_LIMITS.titleMax),
    titleRu: item.titleRu.slice(0, BLUEPRINT_LIMITS.titleMax),
    size: item.size.slice(0, 24),
    colorNameTk: item.colorNameTk.slice(0, 40),
    colorNameRu: item.colorNameRu.slice(0, 40),
    colorHex: item.colorHex.slice(0, 16),
    priceTmt: Math.max(1, Number(item.priceTmt) || 1),
    quantity: Math.max(1, Math.min(50, Math.round(Number(item.quantity) || 1))),
  }));

  const totalTmt = items.reduce((sum, i) => sum + i.priceTmt * i.quantity, 0);

  if (
    customerName.length < 2 ||
    customerPhone.length < 3 ||
    city.length < 2 ||
    deliveryAddress.length < 3 ||
    items.length === 0 ||
    totalTmt <= 0
  ) {
    throw new Error('VALIDATION_ERROR');
  }

  try {
    await setDoc(doc(db, 'orders', docId), {
      orderCode,
      customerName,
      customerPhone,
      city,
      deliveryAddress,
      instagramHandle,
      customerNote,
      adminNote: '',
      items,
      totalTmt,
      status: 'New' as OrderStatus,
      paymentMethod: 'COD' as const,
      deliveryMethod: input.deliveryMethod,
      language: input.language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docId, orderCode, totalTmt };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface SubmitCustomRequestInput {
  itemTitle: string;
  description: string;
  desiredSize: string;
  desiredColor: string;
  quantity: number;
  referenceUrl: string;
  customerName: string;
  customerPhone: string;
  city: string;
  instagramHandle: string;
  language: Language;
}

export async function submitCustomRequest(
  input: SubmitCustomRequestInput
): Promise<{ id: string; requestCode: string }> {
  const docId = makeDocId('req');
  const requestCode = makeNumericCode('REQ');
  const path = `customRequests/${docId}`;

  const itemTitle = input.itemTitle.trim().slice(0, BLUEPRINT_LIMITS.requestTitleMax);
  const description = input.description.trim().slice(0, BLUEPRINT_LIMITS.requestDescMax);
  const desiredSize = input.desiredSize.trim().slice(0, 40);
  const desiredColor = input.desiredColor.trim().slice(0, 40);
  const quantity = Math.max(1, Math.min(50, Math.round(Number(input.quantity) || 1)));
  const referenceUrl = input.referenceUrl.trim().slice(0, BLUEPRINT_LIMITS.imageMax);
  const customerName = input.customerName.trim().slice(0, BLUEPRINT_LIMITS.customerNameMax);
  const customerPhone = input.customerPhone.trim().slice(0, BLUEPRINT_LIMITS.customerPhoneMax);
  const city = input.city.trim().slice(0, BLUEPRINT_LIMITS.cityMax);
  const instagramHandle = input.instagramHandle.trim().slice(0, BLUEPRINT_LIMITS.instagramMax);

  if (
    itemTitle.length < 2 ||
    description.length < 2 ||
    customerName.length < 2 ||
    customerPhone.length < 3 ||
    city.length < 2
  ) {
    throw new Error('VALIDATION_ERROR');
  }

  try {
    await setDoc(doc(db, 'customRequests', docId), {
      requestCode,
      itemTitle,
      description,
      desiredSize,
      desiredColor,
      quantity,
      referenceUrl,
      customerName,
      customerPhone,
      city,
      instagramHandle: instagramHandle || '-',
      adminNote: '',
      status: 'New' as OrderStatus,
      language: input.language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docId, requestCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Seller Dashboard Operations (Authenticated Seller Account)
// ---------------------------------------------------------------------------

export async function fetchAdminOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminCustomRequests(): Promise<CustomRequest[]> {
  const path = 'customRequests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CustomRequest, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  adminNote: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      adminNote: adminNote.trim().slice(0, BLUEPRINT_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCustomRequestStatus(
  requestId: string,
  status: OrderStatus,
  adminNote: string
): Promise<void> {
  const path = `customRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'customRequests', requestId), {
      status,
      adminNote: adminNote.trim().slice(0, BLUEPRINT_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomRequest(requestId: string): Promise<void> {
  const path = `customRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'customRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SaveProductInput {
  name?: string;
  titleTk: string;
  titleRu: string;
  descriptionTk: string;
  descriptionRu: string;
  category: ProductCategory;
  priceTmt: number;
  imageUrl: string;
  sizes: string[];
  colors: ProductColor[];
  inStock: boolean;
  featured: boolean;
}

export async function saveProduct(input: SaveProductInput, existingId?: string): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');

  const baseTitle = (input.name || input.titleTk || input.titleRu).trim();
  const titleTk = (input.titleTk.trim() || baseTitle).slice(0, BLUEPRINT_LIMITS.titleMax);
  const titleRu = (input.titleRu.trim() || baseTitle).slice(0, BLUEPRINT_LIMITS.titleMax);
  const descTk = input.descriptionTk.trim().slice(0, BLUEPRINT_LIMITS.descriptionMax);
  const descRu = (input.descriptionRu.trim() || descTk).slice(0, BLUEPRINT_LIMITS.descriptionMax);

  const cleanData = {
    name: baseTitle.slice(0, BLUEPRINT_LIMITS.titleMax),
    titleTk,
    titleRu,
    descriptionTk: descTk,
    descriptionRu: descRu,
    category: input.category,
    priceTmt: Math.max(1, Math.min(1000000, Math.round(Number(input.priceTmt)))),
    imageUrl: input.imageUrl.trim().slice(0, BLUEPRINT_LIMITS.imageMax),
    sizes: input.sizes.map((s) => s.trim().slice(0, 24)).filter(Boolean).slice(0, BLUEPRINT_LIMITS.maxSizes),
    colors: input.colors.slice(0, BLUEPRINT_LIMITS.maxColors).map((c) => ({
      nameTk: c.nameTk.trim().slice(0, 40),
      nameRu: c.nameRu.trim().slice(0, 40),
      hex: c.hex.trim().slice(0, 16) || '#141413',
    })),
    inStock: Boolean(input.inStock),
    featured: Boolean(input.featured),
  };

  if (
    cleanData.titleTk.length < 2 ||
    !cleanData.imageUrl ||
    cleanData.sizes.length === 0 ||
    cleanData.colors.length === 0
  ) {
    throw new Error('VALIDATION_ERROR');
  }

  if (existingId && !existingId.startsWith('starter-')) {
    const path = `products/${existingId}`;
    try {
      await updateDoc(doc(db, 'products', existingId), {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const docId = makeDocId('prod');
    const path = `products/${docId}`;
    try {
      await setDoc(doc(db, 'products', docId), {
        ...cleanData,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishStarterCatalog(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_PRODUCTS) {
      const docRef = doc(db, 'products', item.id);
      batch.set(docRef, {
        name: item.name ?? item.titleTk,
        titleTk: item.titleTk,
        titleRu: item.titleRu,
        descriptionTk: item.descriptionTk,
        descriptionRu: item.descriptionRu,
        category: item.category,
        priceTmt: item.priceTmt,
        imageUrl: item.imageUrl,
        sizes: item.sizes,
        colors: item.colors,
        inStock: item.inStock,
        featured: item.featured,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
