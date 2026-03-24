import { apiRequest } from '../../lib/api';

type CartRecord = Record<string, unknown>;
const CART_UPDATED_EVENT = 'cart:updated';
const CART_COUNT_STORAGE_KEY = 'cart-count';

export type CartItem = {
  id: number | string;
  courseId: number | string | null;
  title: string;
  instructor: string;
  students: number | null;
  price: string;
  quantity: number;
  imageUrl: string | null;
};

export type CartSummary = {
  items: CartItem[];
  subtotal: string;
  total: string;
};

export type AddCartItemInput = {
  courseId: number | string;
  quantity?: number;
};

type CartResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
  items?: unknown;
  cart?: unknown;
  checkout?: unknown;
  order?: unknown;
};

function asRecord(value: unknown): CartRecord | null {
  return value && typeof value === 'object' ? (value as CartRecord) : null;
}

function getString(source: CartRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function getNumber(source: CartRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function getIdentifier(source: CartRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if ((typeof value === 'string' && value.trim()) || (typeof value === 'number' && Number.isFinite(value))) {
      return value;
    }
  }

  return null;
}

function normalizeImageUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    url.pathname = url.pathname.replace(/\/{2,}/g, '/');
    return url.toString();
  } catch {
    return value.replace(/([^:]\/)\/+/g, '$1');
  }
}

function formatPrice(value: number | string | null) {
  if (value === null) {
    return '0.00 دولار';
  }

  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) {
    return typeof value === 'string' && value.trim() ? value : '0.00 دولار';
  }

  return `${amount.toFixed(2)} دولار`;
}

function extractArrayFromUnknown(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = asRecord(value);
  if (!record) {
    return [];
  }

  for (const key of ['items', 'cart_items', 'data']) {
    const nestedValue = record[key];
    if (Array.isArray(nestedValue)) {
      return nestedValue;
    }
  }

  return [];
}

function extractCartItems(payload: CartResponse | unknown) {
  if (Array.isArray(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  if (!record) {
    return [];
  }

  for (const key of ['items', 'cart_items', 'data', 'cart']) {
    const items = extractArrayFromUnknown(record[key]);
    if (items.length) {
      return items;
    }
  }

  const dataRecord = asRecord(record.data);
  if (dataRecord) {
    for (const key of ['cart', 'checkout']) {
      const items = extractArrayFromUnknown(dataRecord[key]);
      if (items.length) {
        return items;
      }
    }
  }

  return [];
}

function mapCartItem(item: unknown, index: number): CartItem {
  const record = asRecord(item);
  const course = asRecord(record?.course);
  const teacher = asRecord(course?.teacher) ?? asRecord(record?.teacher);

  return {
    id: getIdentifier(record, ['id', 'item_id', 'cart_item_id']) ?? `cart-item-${index}`,
    courseId: getIdentifier(course, ['id', 'uuid', 'slug']) ?? getIdentifier(record, ['course_id', 'courseId']),
    title: getString(course, ['title', 'name']) ?? getString(record, ['title', 'name']) ?? 'عنصر بدون عنوان',
    instructor:
      getString(teacher, ['name', 'full_name']) ??
      getString(course, ['teacher_name', 'instructor_name']) ??
      getString(record, ['teacher', 'teacher_name', 'instructor_name']) ??
      'المعلم غير محدد',
    students:
      getNumber(course, ['total_enrolled_students', 'students_count', 'enrollments_count']) ??
      getNumber(record, ['total_enrolled_students', 'students_count', 'enrollments_count']),
    price: formatPrice(
      getNumber(record, ['line_total', 'total', 'price']) ?? getNumber(course, ['price', 'sale_price', 'final_price']),
    ),
    quantity: getNumber(record, ['quantity']) ?? 1,
    imageUrl: normalizeImageUrl(
      getString(course, ['image_url', 'image', 'thumbnail', 'cover_image', 'photo']) ??
        getString(record, ['image_url', 'image', 'thumbnail', 'photo']) ??
        null,
    ),
  };
}

function findTotalsRecord(payload: CartResponse | unknown) {
  const record = asRecord(payload);
  const dataRecord = asRecord(record?.data);
  const cartRecord = asRecord(record?.cart) ?? asRecord(dataRecord?.cart);

  return cartRecord ?? dataRecord ?? record;
}

function findCheckoutId(payload: CartResponse | unknown) {
  const record = asRecord(payload);
  const dataRecord = asRecord(record?.data);
  const cartRecord = asRecord(record?.cart) ?? asRecord(dataRecord?.cart);
  const checkoutRecord = asRecord(record?.checkout) ?? asRecord(dataRecord?.checkout);
  const orderRecord =
    asRecord(record?.order) ??
    asRecord(dataRecord?.order) ??
    getNestedRecord(cartRecord, 'order') ??
    getNestedRecord(checkoutRecord, 'order');

  return (
    getIdentifier(orderRecord, ['id', 'order_id', 'orderId']) ??
    getIdentifier(checkoutRecord, ['order_id', 'orderId', 'checkout_id', 'checkoutId', 'id']) ??
    getIdentifier(cartRecord, ['order_id', 'orderId', 'checkout_id', 'checkoutId', 'id']) ??
    getIdentifier(dataRecord, ['order_id', 'orderId', 'checkout_id', 'checkoutId', 'id']) ??
    getIdentifier(record, ['order_id', 'orderId', 'checkout_id', 'checkoutId', 'id'])
  );
}

function getNestedRecord(source: CartRecord | null, key: string) {
  return asRecord(source?.[key]);
}

function sumNumericPrices(items: CartItem[]) {
  return items.reduce((sum, item) => {
    const amount = Number(item.price.replace(/[^\d.]/g, ''));
    return Number.isFinite(amount) ? sum + amount : sum;
  }, 0);
}

function writeStoredCartCount(count: number) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CART_COUNT_STORAGE_KEY, String(Math.max(0, count)));
  }
}

export function readStoredCartCount() {
  if (typeof window === 'undefined') {
    return 0;
  }

  const rawValue = window.localStorage.getItem(CART_COUNT_STORAGE_KEY);
  const parsed = rawValue ? Number(rawValue) : 0;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function notifyCartUpdated(count?: number) {
  if (typeof window !== 'undefined') {
    if (typeof count === 'number') {
      writeStoredCartCount(count);
    }

    window.dispatchEvent(new CustomEvent<number | undefined>(CART_UPDATED_EVENT, { detail: count }));
  }
}

export function subscribeToCartUpdates(listener: (count?: number) => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const wrappedListener = (event: Event) => {
    const detail = event instanceof CustomEvent ? (event.detail as number | undefined) : undefined;
    listener(detail);
  };

  window.addEventListener(CART_UPDATED_EVENT, wrappedListener);
  return () => {
    window.removeEventListener(CART_UPDATED_EVENT, wrappedListener);
  };
}

export async function getCart(token: string) {
  const payload = await apiRequest<CartResponse>('/api/v1/checkout/cart', {
    method: 'GET',
    token,
  });

  const items = extractCartItems(payload).map(mapCartItem);
  const totalsRecord = findTotalsRecord(payload);
  const derivedTotal = sumNumericPrices(items);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  writeStoredCartCount(count);

  return {
    items,
    subtotal: formatPrice(getNumber(totalsRecord, ['subtotal', 'items_total', 'subtotal_price']) ?? derivedTotal),
    total: formatPrice(getNumber(totalsRecord, ['total', 'grand_total', 'total_price']) ?? derivedTotal),
  } satisfies CartSummary;
}

export async function addCartItem({ courseId, quantity = 1 }: AddCartItemInput, token: string) {
  const payload = await apiRequest<unknown>('/api/v1/checkout/cart', {
    method: 'POST',
    token,
    body: {
      course_id: courseId,
      quantity,
    },
  });

  notifyCartUpdated(readStoredCartCount() + quantity);
  return payload;
}

export async function removeCartItem(itemId: number | string, token: string) {
  const payload = await apiRequest<unknown>(`/api/v1/checkout/cart/${itemId}`, {
    method: 'DELETE',
    token,
  });

  notifyCartUpdated(readStoredCartCount() - 1);
  return payload;
}

export async function checkoutCart(token: string) {
  const payload = await apiRequest<CartResponse>('/api/v1/checkout/checkout', {
    method: 'POST',
    token,
  });

  return {
    checkoutId: findCheckoutId(payload),
  };
}
