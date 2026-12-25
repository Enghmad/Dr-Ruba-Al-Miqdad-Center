const rawApiUrl =
  (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL ||
  'http://localhost:4000/api';

const normalizedBase = rawApiUrl.trim().replace(/\/+$/, '');

export const API_BASE_URL = normalizedBase.endsWith('/api')
  ? normalizedBase
  : `${normalizedBase}/api`;

const STORAGE_PREFIX = 'medical_center_db_sync_v2_';
const UNSUPPORTED_STORAGE_KEY = `${STORAGE_PREFIX}unsupported_collections_v1`;

export type SystemDbCollection =
  | 'all_system_inputs'
  | 'patients_registry'
  | 'patient_stage_updates'
  | 'latest_vitals'
  | 'clinical_visits_snapshot'
  | 'doctor_custom_entries'
  | 'financial_records_snapshot'
  | 'financial_edits'
  | 'syp_financial_ids'
  | 'pending_shamcash_requests'
  | 'confirmed_payments'
  | 'live_notifications'
  | 'schedule_overrides'
  | 'profile_details'
  | 'accounts_registry'
  | 'doctors_registry'
  | 'staff_registry';

const memoryUnsupportedCollections = new Set<string>();

function readUnsupportedCollections(): Set<string> {
  if (memoryUnsupportedCollections.size > 0) {
    return memoryUnsupportedCollections;
  }
  try {
    const raw = sessionStorage.getItem(UNSUPPORTED_STORAGE_KEY);
    if (!raw) return memoryUnsupportedCollections;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      parsed.forEach((item) => {
        if (typeof item === 'string' && item) {
          memoryUnsupportedCollections.add(item);
        }
      });
    }
  } catch {
    // ignore storage errors
  }
  return memoryUnsupportedCollections;
}

function markCollectionUnsupported(collection: string): void {
  const set = readUnsupportedCollections();
  set.add(collection);
  try {
    sessionStorage.setItem(UNSUPPORTED_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
}

function isCollectionUnsupported(collection: string): boolean {
  return readUnsupportedCollections().has(collection);
}

export function loadLocalState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveLocalState<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // تجاهل في حال امتلاء التخزين المحلي
  }
}

/**
 * حفظ أي مدخل أو مجموعة بيانات في قاعدة البيانات عبر Backend API + حفظ محلي فوري
 */
export async function persistToDatabase<T>(
  collection: SystemDbCollection | string,
  payload: T,
  method: 'POST' | 'PUT' | 'PATCH' = 'POST'
): Promise<{ ok: boolean; syncedWithServer: boolean }> {
  saveLocalState(collection, payload);

  if (isCollectionUnsupported(collection)) {
    return { ok: true, syncedWithServer: false };
  }

  try {
    const res = await fetch(`${API_BASE_URL}/${collection}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        collection,
        updatedAt: new Date().toISOString(),
        data: payload,
      }),
    });

    if (res.status === 404 || res.status === 405) {
      markCollectionUnsupported(collection);
      return { ok: true, syncedWithServer: false };
    }

    return { ok: true, syncedWithServer: res.ok };
  } catch {
    return { ok: true, syncedWithServer: false };
  }
}

/**
 * جلب أحدث حالة محفوظة من قاعدة البيانات عند الإقلاع مع الرجوع للتخزين المحلي كاحتياط
 */
export async function fetchFromDatabase<T>(
  collection: SystemDbCollection | string,
  fallback: T
): Promise<T> {
  const localData = loadLocalState<T>(collection, fallback);

  if (isCollectionUnsupported(collection)) {
    return localData;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/${collection}`);
    if (res.status === 404 || res.status === 405) {
      markCollectionUnsupported(collection);
      return localData;
    }
    if (!res.ok) return localData;
    const json = await res.json();
    if (json && json.data !== undefined && json.data !== null) {
      saveLocalState(collection, json.data);
      return json.data as T;
    }
    return localData;
  } catch {
    return localData;
  }
}
