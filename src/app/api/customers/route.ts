import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { Customer } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('total_spent', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const mapped: Customer[] = data.map((row: any) => ({
          id: row.id,
          name: row.full_name,
          phone: row.phone,
          address: row.address || '',
          totalOrders: row.total_orders || 0,
          totalSpent: Number(row.total_spent) || 0,
          debtAmount: Number(row.debt_amount) || 0,
          notes: row.note || undefined,
          lastOrderDate: row.updated_at || row.created_at,
        }));
        return NextResponse.json({ success: true, customers: mapped, source: 'supabase' });
      }
    }
    return NextResponse.json({ success: true, customers: [], source: 'empty' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const customer = body.customer;
    if (!customer || !customer.phone) {
      return NextResponse.json({ success: false, error: 'Thiếu thông tin khách hàng hoặc số điện thoại' }, { status: 400 });
    }

    if (supabase) {
      const row = {
        full_name: customer.name || 'Khách hàng',
        phone: customer.phone.trim(),
        address: customer.address || '',
        total_orders: customer.totalOrders || 1,
        total_spent: customer.totalSpent || 0,
        debt_amount: customer.debtAmount || 0,
        note: customer.notes || null,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('customers')
        .upsert(row, { onConflict: 'phone' })
        .select('*')
        .single();

      if (error) {
        console.error('Lỗi lưu khách hàng Supabase:', error);
        throw error;
      }

      return NextResponse.json({ success: true, customer: data });
    }

    return NextResponse.json({ success: false, error: 'Supabase chưa kết nối' }, { status: 500 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
