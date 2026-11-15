import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';
import fs from 'fs';
import path from 'path';

const CACHE_FILE = path.join('/tmp', 'tayna_orders_sync.json');

function dbToOrder(row: any): Order {
  return {
    id: row.id,
    orderCode: row.order_code,
    createdAt: row.created_at,
    expectedDeliveryDate: row.expected_delivery_date || undefined,
    deliveredDate: row.delivered_date || undefined,
    customer: row.customer || {},
    items: row.items || [],
    totalItemAmount: Number(row.total_item_amount) || 0,
    shipping: row.shipping || {},
    totalPayableByCustomer: Number(row.total_payable_by_customer) || 0,
    totalPaid: Number(row.total_paid) || 0,
    totalDeposit: Number(row.total_deposit) || 0,
    remainingBalance: Number(row.remaining_balance) || 0,
    status: row.status,
    paymentStatus: row.payment_status,
    totalCostAmount: Number(row.total_cost_amount) || 0,
    taynaShippingCost: Number(row.tayna_shipping_cost) || 0,
    otherInternalCosts: Number(row.other_internal_costs) || 0,
    grossProfit: Number(row.gross_profit) || 0,
    netProfit: Number(row.net_profit) || 0,
    payments: row.payments || [],
    htxSlips: row.htx_slips || [],
    notes: row.notes || undefined,
    createdBy: row.created_by || undefined,
  };
}

function orderToDb(order: Order): any {
  return {
    id: order.id && order.id.length === 36 && order.id.includes('-') ? order.id : undefined,
    order_code: order.orderCode,
    created_at: order.createdAt || new Date().toISOString(),
    expected_delivery_date: order.expectedDeliveryDate || null,
    delivered_date: order.deliveredDate || null,
    customer: order.customer || {},
    items: order.items || [],
    total_item_amount: order.totalItemAmount || 0,
    shipping: order.shipping || {},
    total_payable_by_customer: order.totalPayableByCustomer || 0,
    total_paid: order.totalPaid || 0,
    total_deposit: order.totalDeposit || 0,
    remaining_balance: order.remainingBalance || 0,
    status: order.status || 'pending',
    payment_status: order.paymentStatus || 'unpaid',
    total_cost_amount: order.totalCostAmount || 0,
    tayna_shipping_cost: order.taynaShippingCost || 0,
    other_internal_costs: order.otherInternalCosts || 0,
    gross_profit: order.grossProfit || 0,
    net_profit: order.netProfit || 0,
    payments: order.payments || [],
    htx_slips: order.htxSlips || [],
    notes: order.notes || null,
    created_by: order.createdBy || null,
  };
}

// GET: Lấy toàn bộ đơn hàng từ Supabase PostgreSQL (loại bỏ đơn đã xóa)
export async function GET() {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = data.map(dbToOrder);
        return NextResponse.json({ success: true, orders: mapped, source: 'supabase' });
      }
      if (error) {
        console.error('Supabase query error', error);
        return NextResponse.json({ 
          success: false, 
          error: error.message, 
          details: error, 
          source: 'supabase_error',
          supabaseUrlEnv: process.env.NEXT_PUBLIC_SUPABASE_URL || 'using_fallback',
        });
      }
    } else {
      return NextResponse.json({ success: false, error: 'supabase client is null', source: 'supabase_null' });
    }

    // Fallback nếu chưa kết nối hoặc lỗi
    if (fs.existsSync(CACHE_FILE)) {
      const data = fs.readFileSync(CACHE_FILE, 'utf-8');
      return NextResponse.json({ success: true, orders: JSON.parse(data), source: 'local_cache' });
    }

    return NextResponse.json({ success: true, orders: [], source: 'empty' });
  } catch (err) {
    return NextResponse.json({ success: false, orders: [] }, { status: 500 });
  }
}

// POST: Thêm hoặc Cập nhật đơn hàng lên Supabase PostgreSQL
export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (supabase) {
      // 1. Thao tác lưu 1 đơn hàng (Create or Update)
      if (body.order) {
        const row = orderToDb(body.order);
        const { error } = await supabase
          .from('orders')
          .upsert(row, { onConflict: 'order_code' });

        if (error) {
          console.error('Supabase upsert order error', error);
          throw error;
        }
        return NextResponse.json({ success: true, message: 'Đã lưu đơn lên Supabase PostgreSQL' });
      }

      // 2. Thao tác đồng bộ danh sách đơn hàng (Batch Sync)
      if (Array.isArray(body.orders)) {
        if (body.orders.length > 0) {
          const rows = body.orders.map(orderToDb);
          const { error: batchError } = await supabase.from('orders').upsert(rows, { onConflict: 'order_code' });
          if (batchError) {
            console.error('Supabase batch upsert error:', batchError);
            throw batchError;
          }
        }
        return NextResponse.json({ success: true, count: body.orders.length, message: 'Đã đồng bộ lên Supabase' });
      }
    }

    // Backup cache cục bộ
    if (Array.isArray(body.orders)) {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(body.orders, null, 2), 'utf-8');
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('API Orders POST error', err);
    return NextResponse.json({ success: false, error: err.message || 'Lỗi lưu đơn hàng' }, { status: 400 });
  }
}

// DELETE: Xóa đơn hàng trên Supabase PostgreSQL
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('id');
    const orderCode = searchParams.get('orderCode');
    const deleteAll = searchParams.get('all') === 'true';

    if (supabase) {
      if (deleteAll) {
        const { error } = await supabase.from('orders').delete().neq('order_code', '');
        if (error) {
          console.error('Supabase deleteAll error:', error);
          throw error;
        }
        if (fs.existsSync(CACHE_FILE)) {
          fs.writeFileSync(CACHE_FILE, JSON.stringify([], null, 2), 'utf-8');
        }
        return NextResponse.json({ success: true, message: 'Đã xóa toàn bộ đơn hàng trên PostgreSQL' });
      }

      const cleanCode = orderCode ? orderCode.replace('#', '').trim() : '';
      if (cleanCode) {
        const { error } = await supabase.from('orders').delete().eq('order_code', cleanCode);
        if (error) {
          console.error('Supabase delete by code error:', error);
        }
      }

      if (orderId) {
        if (orderId.length === 36 && orderId.includes('-')) {
          const { error } = await supabase.from('orders').delete().eq('id', orderId);
          if (error) {
            console.error('Supabase delete by id error:', error);
          }
        } else {
          const cleanId = orderId.replace('#', '').trim();
          await supabase.from('orders').delete().eq('order_code', cleanId);
        }
      }

      // Xóa khỏi cache tạm nếu có
      if (fs.existsSync(CACHE_FILE)) {
        try {
          const raw = fs.readFileSync(CACHE_FILE, 'utf-8');
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            const remaining = list.filter((o: any) => o.orderCode !== cleanCode && o.id !== orderId);
            fs.writeFileSync(CACHE_FILE, JSON.stringify(remaining, null, 2), 'utf-8');
          }
        } catch {}
      }

      return NextResponse.json({ success: true, message: 'Đã xóa đơn hàng thành công trên Supabase' });
    }

    return NextResponse.json({ success: false, error: 'Thiếu thông số xóa' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
