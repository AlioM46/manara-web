import { apiRequest } from '../../lib/api';

type WalletRecord = Record<string, unknown>;

export type WalletPurchaseType = 'sham' | 'card' | 'coupon' | 'course' | 'package' | 'default';

export type WalletPurchase = {
  id: number | string;
  title: string;
  date: string;
  amount: string;
  type: WalletPurchaseType;
  details: string | null;
};

export type WalletData = {
  balance: string;
  balanceAmount: number;
  recentPurchases: WalletPurchase[];
};

export type WalletTopUpInput =
  | {
      paymentMethod: 'shamcash';
      amount: number;
      receiptImage: File;
    }
  | {
      paymentMethod: 'coupon';
      couponCode: string;
    };

type WalletResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

export type PackageTeacherChoices = Record<string, number | string>;

function asRecord(value: unknown): WalletRecord | null {
  return value && typeof value === 'object' ? (value as WalletRecord) : null;
}

function getNestedRecord(source: WalletRecord | null, key: string) {
  return asRecord(source?.[key]);
}

function getString(source: WalletRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];

    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function getNumber(source: WalletRecord | null, keys: string[]) {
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

function getIdentifier(source: WalletRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];

    if ((typeof value === 'string' && value.trim()) || (typeof value === 'number' && Number.isFinite(value))) {
      return value;
    }
  }

  return null;
}

function formatCurrency(value: number | string | null, fallback = '0.00 دولار') {
  if (value === null) {
    return fallback;
  }

  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) {
    return typeof value === 'string' && value.trim() ? value : fallback;
  }

  return `${amount.toFixed(2)} دولار`;
}

function formatDate(value: string | null) {
  if (!value) {
    return 'بدون تاريخ';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

function resolvePurchaseType(record: WalletRecord | null, title: string): WalletPurchaseType {
  const firstItem = extractFirstItemRecord(record);
  const course = getNestedRecord(record, 'course') ?? getNestedRecord(firstItem, 'course');
  const rawTransactionType =
    getString(record, ['purchase_type', 'type', 'transaction_type', 'kind'])?.toLowerCase() ??
    getString(firstItem, ['purchase_type', 'type', 'transaction_type', 'kind'])?.toLowerCase() ??
    '';
  const rawPaymentMethod =
    getString(record, ['payment_method', 'method'])?.toLowerCase() ??
    getString(firstItem, ['payment_method', 'method'])?.toLowerCase() ??
    '';
  const normalizedTitle = title.toLowerCase();

  if (rawTransactionType.includes('course') || course || normalizedTitle.includes('دورة')) {
    return 'course';
  }

  if (
    rawTransactionType.includes('package') ||
    rawTransactionType.includes('bundle') ||
    normalizedTitle.includes('باقة')
  ) {
    return 'package';
  }

  if (rawTransactionType.includes('sham') || rawPaymentMethod.includes('sham') || normalizedTitle.includes('شام')) {
    return 'sham';
  }

  if (
    rawTransactionType.includes('card') ||
    rawTransactionType.includes('cart') ||
    rawPaymentMethod.includes('card') ||
    rawPaymentMethod.includes('cart') ||
    normalizedTitle.includes('كارت') ||
    normalizedTitle.includes('بطاقة')
  ) {
    return 'card';
  }

  if (
    rawTransactionType.includes('coupon') ||
    rawTransactionType.includes('copun') ||
    rawPaymentMethod.includes('coupon') ||
    rawPaymentMethod.includes('copun') ||
    normalizedTitle.includes('كوبون')
  ) {
    return 'coupon';
  }

  return 'default';
}

function extractPurchaseTitle(record: WalletRecord | null) {
  const course = getNestedRecord(record, 'course');
  const packageItem = getNestedRecord(record, 'package');
  const firstItem = extractFirstItemRecord(record);

  return (
    getString(record, ['title', 'name', 'description']) ??
    getString(firstItem, ['name', 'title']) ??
    getString(course, ['title', 'name', 'course_name', 'subject_name']) ??
    getString(packageItem, ['title', 'name']) ??
    'عملية شراء'
  );
}

function extractFirstItemRecord(record: WalletRecord | null) {
  const items = record?.items;
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return asRecord(items[0]);
}

function formatPartialPaymentDetails(record: WalletRecord | null, totalAmount: number | null, totalPrice: number | null) {
  const isPartialPayment = record?.is_partial_payment === true;
  if (!isPartialPayment) {
    return null;
  }

  const percentage = getNumber(record, ['payment_percentage']);
  const percentageLabel = percentage !== null ? `دفع جزئي ${percentage}%` : 'دفع جزئي';

  if (totalAmount !== null && totalPrice !== null) {
    return `${percentageLabel} - المدفوع ${formatCurrency(totalAmount)} من أصل ${formatCurrency(totalPrice)}`;
  }

  return percentageLabel;
}

function mapPurchase(item: unknown, index: number): WalletPurchase {
  const record = asRecord(item);
  const title = extractPurchaseTitle(record);
  const totalAmount = getNumber(record, ['total_amount', 'amount', 'price', 'total', 'final_price']);
  const totalPrice = getNumber(record, ['total_price', 'grand_total', 'full_price', 'price']);
  const details = formatPartialPaymentDetails(record, totalAmount, totalPrice);

  return {
    id: getIdentifier(record, ['transaction_id', 'id', 'uuid', 'slug', 'order_id']) ?? index + 1,
    title,
    date: formatDate(getString(record, ['purchased_at', 'created_at', 'date', 'updated_at'])),
    amount: formatCurrency(totalAmount, 'غير محدد'),
    type: resolvePurchaseType(record, title),
    details,
  };
}

function extractWalletRecord(payload: WalletResponse | unknown) {
  const record = asRecord(payload);
  const data = asRecord(record?.data);

  return data ?? record;
}

export async function getWallet(token: string): Promise<WalletData> {
  const payload = await apiRequest<WalletResponse>('/api/wallet', {
    method: 'GET',
    token,
  });

  const record = extractWalletRecord(payload);
  const recentPurchases = Array.isArray(record?.recent_purchases) ? record.recent_purchases.map(mapPurchase) : [];
  const balanceAmount = getNumber(record, ['balance']) ?? 0;

  return {
    balance: formatCurrency(balanceAmount, getString(record, ['balance']) ?? '0.00 دولار'),
    balanceAmount,
    recentPurchases,
  };
}

export async function topUpWallet(token: string, input: WalletTopUpInput) {
  const formData = new FormData();

  formData.append('payment_method', input.paymentMethod);

  if (input.paymentMethod === 'shamcash') {
    formData.append('amount', String(input.amount));
    formData.append('receipt_image', input.receiptImage);
  } else {
    formData.append('coupon_code', input.couponCode);
  }

  return apiRequest<WalletResponse>('/api/wallet/topup', {
    method: 'POST',
    token,
    body: formData,
  });
}

export async function payPackage(packageId: number | string, teacherChoices: PackageTeacherChoices, token: string) {
  return apiRequest<WalletResponse>(`/api/wallet/pay/package/${packageId}`, {
    method: 'POST',
    token,
    body: {
      teacher_choices: teacherChoices,
    },
  });
}

export async function payOrder(orderId: number | string, token: string) {
  return apiRequest<WalletResponse>(`/api/wallet/pay/order/${orderId}`, {
    method: 'POST',
    token,
  });
}
