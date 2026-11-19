// PostgREST helpers for Supabase table CRUD using the service_role key.
import { getSupabase } from './supabaseClient.ts';

const restBase = (ref) => `https://${ref}.supabase.co/rest/v1`;
const headers = (key, extra = {}) => ({
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
  ...extra,
});

export async function listRows(base44, table, opts = {}) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`${restBase(projectRef)}/${table}`);
  url.searchParams.set('select', opts.select || '*');
  if (opts.order) url.searchParams.set('order', `${opts.order}.${opts.ascending ? 'asc' : 'desc'}`);
  url.searchParams.set('limit', String(opts.limit || 100));
  if (opts.filter) {
    for (const [k, v] of Object.entries(opts.filter)) url.searchParams.set(k, `eq.${v}`);
  }
  const res = await fetch(url, {
    headers: headers(serviceRoleKey),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase list ${table} failed: ${res.status} ${await res.text()}`);
  return await res.json();
}

// Call a Postgres function (RPC) with the service_role key. The functions used
// here take their own row locks, so a multi-step change (capacity check, claim,
// promotion) happens inside one transaction rather than across separate calls.
export async function rpc(base44, fn, args = {}) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const res = await fetch(`${restBase(projectRef)}/rpc/${fn}`, {
    method: 'POST',
    headers: headers(serviceRoleKey),
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Supabase rpc ${fn} failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

export async function createRow(base44, table, body) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const res = await fetch(`${restBase(projectRef)}/${table}`, {
    method: 'POST',
    headers: headers(serviceRoleKey, { Prefer: 'return=representation' }),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase create ${table} failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return Array.isArray(data) ? data[0] : data;
}

export async function updateRow(base44, table, id, body) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const res = await fetch(`${restBase(projectRef)}/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: headers(serviceRoleKey, { Prefer: 'return=representation' }),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase update ${table} failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return Array.isArray(data) ? data[0] : data;
}

// Update the rows matching an explicit filter (all conditions AND-ed). Unlike
// updateRow, every condition is applied and the updated rows are returned, so
// the caller can tell whether the update actually applied: no rows means the
// filter no longer matched (used for conditional, non-duplicating check-ins).
export async function updateRowWhere(base44, table, filter, body) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`${restBase(projectRef)}/${table}`);
  for (const [key, value] of Object.entries(filter)) url.searchParams.set(key, `eq.${value}`);
  const res = await fetch(url, {
    method: 'PATCH',
    headers: headers(serviceRoleKey, { Prefer: 'return=representation' }),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase update ${table} failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return Array.isArray(data) ? data : [data];
}

export async function deleteRow(base44, table, id) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const res = await fetch(`${restBase(projectRef)}/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: headers(serviceRoleKey),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase delete ${table} failed: ${res.status} ${await res.text()}`);
  return true;
}

export async function upsertRow(base44, table, body, opts = {}) {
  const { projectRef, serviceRoleKey } = await getSupabase(base44);
  const url = new URL(`${restBase(projectRef)}/${table}`);
  if (opts.onConflict) url.searchParams.set('on_conflict', opts.onConflict);
  const res = await fetch(url, {
    method: 'POST',
    headers: headers(serviceRoleKey, { Prefer: 'resolution=merge-duplicates,return=representation' }),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Supabase upsert ${table} failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return Array.isArray(data) ? data[0] : data;
}