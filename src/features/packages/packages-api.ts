import { apiRequest } from '../../lib/api';

type PackageRecord = Record<string, unknown>;

export type PackageItem = {
  id: number | string;
  title: string;
  description: string;
  price: string;
  photoUrl: string | null;
  gradeLevelName: string | null;
  purchaseInfo: PackagePurchaseInfo | null;
};

export type PackageTeacher = {
  id: number | string;
  name: string;
  students: number | null;
  image: string | null;
  courseId: number | string | null;
};

export type PackageSubject = {
  id: number | string;
  name: string;
  hours: number | null;
  tests: number | null;
  courseId: number | string | null;
  teachers: PackageTeacher[];
};

export type PackagePurchaseInfo = {
  packageId: number | string | null;
  status: string;
  paymentPercentage: string | null;
  teacherChoices: Record<string, number | string>;
};

export type PackageDetails = PackageItem & {
  subjects: PackageSubject[];
};

type PackagesResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
  packages?: unknown;
};

export type PackagesListResult = {
  packages: PackageItem[];
  purchaseInfo: PackagePurchaseInfo | null;
};

function getPaymentPercentageValue(purchaseInfo: PackagePurchaseInfo | null) {
  if (!purchaseInfo?.paymentPercentage) {
    return 0;
  }

  const value = Number(purchaseInfo.paymentPercentage);
  return Number.isFinite(value) ? value : 0;
}

export function hasStartedPackagePurchase(purchaseInfo: PackagePurchaseInfo | null) {
  return purchaseInfo !== null;
}

export function isPackageFullyPaid(purchaseInfo: PackagePurchaseInfo | null) {
  return purchaseInfo?.status === 'paid' || getPaymentPercentageValue(purchaseInfo) >= 100;
}

function asRecord(value: unknown): PackageRecord | null {
  return value && typeof value === 'object' ? (value as PackageRecord) : null;
}

function getNestedRecord(source: PackageRecord | null, key: string) {
  return asRecord(source?.[key]);
}

function getString(source: PackageRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function getNumber(source: PackageRecord | null, keys: string[]) {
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

function getIdentifier(source: PackageRecord | null, keys: string[]) {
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
    return 'غير محدد';
  }

  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) {
    return typeof value === 'string' && value.trim() ? value : 'غير محدد';
  }

  return `${amount.toFixed(2)} دولار`;
}

function mapPackage(item: unknown, index: number): PackageItem {
  const record = asRecord(item);
  const gradeLevel = getNestedRecord(record, 'grade_level');

  return {
    id: getIdentifier(record, ['id', 'uuid', 'slug']) ?? `package-${index}`,
    title: getString(record, ['name', 'title']) ?? 'باقة بدون عنوان',
    description: getString(record, ['description']) ?? 'لا يوجد وصف متاح لهذه الباقة حالياً.',
    price: formatPrice(getNumber(record, ['price', 'sale_price', 'discount_price', 'final_price'])),
    photoUrl: normalizeImageUrl(getString(record, ['photo', 'image', 'image_url', 'thumbnail'])),
    gradeLevelName: getString(gradeLevel, ['name']),
    purchaseInfo: mapPurchaseInfo(getNestedRecord(record, 'purchase_info')),
  };
}

function extractArrayFromUnknown(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = asRecord(value);
  if (!record) {
    return [];
  }

  for (const key of ['packages', 'data', 'items', 'subjects', 'courses', 'teachers', 'instructors']) {
    const nestedValue = record[key];
    if (Array.isArray(nestedValue)) {
      return nestedValue;
    }
  }

  return [];
}

function extractArray(record: PackageRecord | null, keys: string[]) {
  for (const key of keys) {
    const items = extractArrayFromUnknown(record?.[key]);
    if (items.length) {
      return items;
    }
  }

  return [];
}

function mapTeacherChoices(source: PackageRecord | null) {
  if (!source) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(source)
      .map(([key, value]) => {
        if ((typeof value === 'string' && value.trim()) || (typeof value === 'number' && Number.isFinite(value))) {
          return [key, value];
        }

        return null;
      })
      .filter((entry): entry is [string, number | string] => entry !== null),
  );
}

function mapPurchaseInfo(item: unknown): PackagePurchaseInfo | null {
  const record = asRecord(item);
  if (!record) {
    return null;
  }

  const status = getString(record, ['status']);
  if (!status) {
    return null;
  }

  return {
    packageId: getIdentifier(record, ['package_id', 'packageId', 'id']),
    status,
    paymentPercentage: getString(record, ['payment_percentage', 'paymentPercentage']),
    teacherChoices: mapTeacherChoices(getNestedRecord(record, 'teacher_choices')),
  };
}

function mapTeacher(item: unknown, index: number): PackageTeacher {
  const record = asRecord(item);
  const pivotRecord = getNestedRecord(record, 'pivot');
  const courseRecord = getNestedRecord(record, 'course') ?? getNestedRecord(pivotRecord, 'course');

  return {
    id: getIdentifier(record, ['id', 'uuid', 'slug']) ?? `teacher-${index}`,
    name: getString(record, ['name', 'full_name', 'teacher_name']) ?? 'المعلم غير محدد',
    students: getNumber(record, ['students', 'students_count', 'total_enrolled_students', 'enrollments_count']),
    image: normalizeImageUrl(getString(record, ['profile_image_url', 'image', 'photo', 'avatar', 'avatar_url', 'image_url'])),
    courseId:
      getIdentifier(record, ['course_id', 'courseId']) ??
      getIdentifier(pivotRecord, ['course_id', 'courseId']) ??
      getIdentifier(courseRecord, ['id', 'uuid', 'slug']),
  };
}

function mapSubject(item: unknown, index: number): PackageSubject {
  const record = asRecord(item);
  const courseRecord = getNestedRecord(record, 'course');
  const teacherRecords = extractArray(record, ['teachers', 'instructors']);
  const defaultTeacher = getNestedRecord(record, 'default_teacher');
  const mappedTeachers = teacherRecords.length ? teacherRecords.map(mapTeacher) : defaultTeacher ? [mapTeacher(defaultTeacher, 0)] : [];

  return {
    id: getIdentifier(record, ['id', 'uuid', 'slug']) ?? `subject-${index}`,
    name: getString(record, ['name', 'title', 'subject_name']) ?? 'مادة بدون اسم',
    hours: getNumber(record, ['hours', 'duration', 'total_hours', 'lessons_count']),
    tests: getNumber(record, ['tests', 'tests_count', 'exams_count']),
    courseId: getIdentifier(record, ['course_id', 'courseId']) ?? getIdentifier(courseRecord, ['id', 'uuid', 'slug']),
    teachers: mappedTeachers,
  };
}

function extractPackageList(payload: PackagesResponse | unknown) {
  if (Array.isArray(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  if (!record) {
    return [];
  }

  for (const key of ['packages', 'data']) {
    const items = extractArrayFromUnknown(record[key]);
    if (items.length) {
      return items;
    }
  }

  return [];
}

export async function getPackages(token: string): Promise<PackagesListResult> {
  const payload = await apiRequest<PackagesResponse>('/api/packages', {
    method: 'GET',
    token,
  });

  const record = asRecord(payload);
  const dataRecord = asRecord(record?.data) ?? record;

  return {
    packages: extractPackageList(payload).map(mapPackage),
    purchaseInfo: mapPurchaseInfo(getNestedRecord(dataRecord, 'purchase_info') ?? getNestedRecord(record, 'purchase_info')),
  };
}

export async function getPackageDetails(packageId: number | string, token: string) {
  const payload = await apiRequest<PackagesResponse>(`/api/packages/${packageId}`, {
    method: 'GET',
    token,
  });

  const record = asRecord(payload);
  const dataRecord = asRecord(record?.data) ?? record;
  const packageRecord = getNestedRecord(dataRecord, 'package') ?? getNestedRecord(record, 'package') ?? dataRecord;
  const subjects =
    extractArray(dataRecord, ['subjects', 'courses', 'items']).map(mapSubject).length > 0
      ? extractArray(dataRecord, ['subjects', 'courses', 'items']).map(mapSubject)
      : extractArray(packageRecord, ['subjects', 'courses', 'items']).map(mapSubject);
  const basePackage = mapPackage(packageRecord, 0);

  return {
    ...basePackage,
    subjects,
    purchaseInfo:
      mapPurchaseInfo(getNestedRecord(packageRecord, 'purchase_info') ?? getNestedRecord(dataRecord, 'purchase_info')) ??
      basePackage.purchaseInfo,
  } satisfies PackageDetails;
}
