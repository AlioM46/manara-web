import { apiRequest } from '../../lib/api';

type CourseRecord = Record<string, unknown>;

export type Course = {
  id: number | string;
  title: string;
  instructor: string;
  rating: number | null;
  price: string;
  image_url: string | null;
};

type CoursesResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function asRecord(value: unknown): CourseRecord | null {
  return value && typeof value === 'object' ? (value as CourseRecord) : null;
}

function getNestedRecord(source: CourseRecord | null, key: string) {
  const value = source?.[key];
  return asRecord(value);
}

function getString(source: CourseRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function getNumber(source: CourseRecord | null, keys: string[]) {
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

function getIdentifier(source: CourseRecord | null, keys: string[]) {
  for (const key of keys) {
    const value = source?.[key];
    if ((typeof value === 'string' && value.trim()) || (typeof value === 'number' && Number.isFinite(value))) {
      return value;
    }
  }

  return null;
}

function extractCourseList(payload: CoursesResponse | unknown) {
  if (Array.isArray(payload)) {
    return payload;
  }

  const record = asRecord(payload);
  const directData = record?.data;

  if (Array.isArray(directData)) {
    return directData;
  }

  const nestedData = asRecord(directData)?.data;
  if (Array.isArray(nestedData)) {
    return nestedData;
  }

  return [];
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

function mapCourse(item: unknown, index: number): Course {
  const record = asRecord(item);
  const teacher = getNestedRecord(record, 'teacher') ?? getNestedRecord(record, 'instructor');
  const media = getNestedRecord(record, 'media');

  return {
    id: getIdentifier(record, ['id', 'uuid', 'slug']) ?? `course-${index}`,
    title: getString(record, ['title', 'name', 'course_name', 'subject_name']) ?? 'دورة بدون عنوان',
    instructor:
      getString(teacher, ['name', 'full_name']) ??
      getString(record, ['teacher_name', 'instructor_name', 'teacher']) ??
      'المعلم غير محدد',
    rating: getNumber(record, ['rating', 'avg_rating', 'average_rating', 'reviews_avg_rating']),
    price: formatPrice(getNumber(record, ['price', 'sale_price', 'discount_price', 'final_price'])),
    image_url: normalizeImageUrl(
      getString(record, ['image_url', 'image', 'thumbnail', 'cover_image', 'photo']) ??
        getString(media, ['url', 'full_url']) ??
        null,
    ),
  };
}

export async function getCourses(token: string) {
  const payload = await apiRequest<CoursesResponse>('/api/courses', {
    method: 'GET',
    token,
  });

  return extractCourseList(payload).map(mapCourse);
}
