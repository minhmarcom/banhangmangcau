import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { HTXInvoice } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SETTINGS_KEY = 'htx_invoices';

function normalizeInvoices(raw: any): HTXInvoice[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && item.id && item.invoiceDate)
    .map((item) => ({
      id: String(item.id),
      invoiceDate: String(item.invoiceDate).slice(0, 10),
      amount: Math.max(0, Number(item.amount) || 0),
      note: item.note ? String(item.note) : '',
      slipImageUrl: item.slipImageUrl ? String(item.slipImageUrl) : undefined,
      createdAt: item.createdAt ? String(item.createdAt) : new Date().toISOString(),
      updatedAt: item.updatedAt ? String(item.updatedAt) : undefined,
    }))
    .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate) || b.createdAt.localeCompare(a.createdAt));
}

async function loadInvoicesFromSupabase(): Promise<HTXInvoice[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .maybeSingle();

  if (error) {
    console.error('Lỗi đọc htx_invoices từ Supabase:', error);
    return [];
  }
  return normalizeInvoices(data?.value?.invoices);
}

async function saveInvoicesToSupabase(invoices: HTXInvoice[]): Promise<HTXInvoice[]> {
  if (!supabase) {
    throw new Error('Supabase chưa được kết nối');
  }
  const normalized = normalizeInvoices(invoices);
  const { error } = await supabase
    .from('system_settings')
    .upsert(
      {
        key: SETTINGS_KEY,
        value: { invoices: normalized },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  if (error) {
    throw error;
  }
  return normalized;
}

export async function GET() {
  try {
    if (!supabase) {
      return NextResponse.json({ success: true, invoices: [], source: 'local' });
    }
    const invoices = await loadInvoicesFromSupabase();
    return NextResponse.json({ success: true, invoices, source: 'supabase' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Lỗi server' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (Array.isArray(body.invoices)) {
      const saved = await saveInvoicesToSupabase(body.invoices);
      return NextResponse.json({ success: true, invoices: saved });
    }

    const incoming = body.invoice as Partial<HTXInvoice> | undefined;
    if (!incoming || !incoming.invoiceDate) {
      return NextResponse.json({ success: false, error: 'Thiếu ngày hóa đơn HTX' }, { status: 400 });
    }

    const amount = Number(incoming.amount);
    if (isNaN(amount) || amount < 0) {
      return NextResponse.json({ success: false, error: 'Số tiền hóa đơn HTX không hợp lệ' }, { status: 400 });
    }

    const current = await loadInvoicesFromSupabase();
    const nowIso = new Date().toISOString();
    const invoiceId = incoming.id || `htx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const idx = current.findIndex((i) => i.id === invoiceId);

    const record: HTXInvoice = {
      id: invoiceId,
      invoiceDate: String(incoming.invoiceDate).slice(0, 10),
      amount,
      note: incoming.note ? String(incoming.note).trim() : '',
      slipImageUrl: incoming.slipImageUrl || undefined,
      createdAt: idx >= 0 ? current[idx].createdAt : (incoming.createdAt || nowIso),
      updatedAt: nowIso,
    };

    const nextList = idx >= 0
      ? current.map((item, i) => (i === idx ? record : item))
      : [record, ...current];

    const saved = await saveInvoicesToSupabase(nextList);
    return NextResponse.json({ success: true, invoice: record, invoices: saved });
  } catch (err: any) {
    console.error('Lỗi API POST /api/htx-invoices:', err);
    return NextResponse.json({ success: false, error: err.message || 'Lỗi server' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await req.json();
        id = body?.id;
      } catch {
        // ignore empty body
      }
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã hóa đơn cần xóa' }, { status: 400 });
    }

    const current = await loadInvoicesFromSupabase();
    const nextList = current.filter((item) => item.id !== id);
    const saved = await saveInvoicesToSupabase(nextList);

    return NextResponse.json({ success: true, invoices: saved });
  } catch (err: any) {
    console.error('Lỗi API DELETE /api/htx-invoices:', err);
    return NextResponse.json({ success: false, error: err.message || 'Lỗi server' }, { status: 400 });
  }
}
