import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { Order, OrderStatus, PaymentStatus } from '@/types';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const CACHE_FILE = path.join('/tmp', 'tayna_orders_sync.json');

function mapStatusToFulfillment(status: string): string {
  switch (status) {
    case 'pending':
    case 'awaiting_deposit':
      return 'pending_confirmation';
    case 'deposited':
      return 'confirmed';
    case 'awaiting_shipment':
      return 'preparing';
    case 'shipping':
      return 'shipping';
    case 'delivered':
    case 'fully_paid':
      return 'delivered';
    case 'cancelled':
      return 'cancelled';
    default:
      return status || 'pending_confirmation';
  }
}

function dbToOrder(row: any, paymentsList: any[] = []): Order {
  // Ưu tiên danh sách payments từ bảng payment_transactions nếu có
  const mappedPayments = paymentsList.length > 0
    ? paymentsList.map((p) => ({
        id: p.id,
        orderId: p.order_id,
        date: p.transaction_date || p.created_at,
        amount: Number(p.amount) || 0,
        paymentMethod: p.payment_method || 'bank_transfer',
        content: p.note || undefined,
        transactionCode: p.transaction_code,
        receiptCode: p.receipt_code,
        payerName: p.payer_name || undefined,
        bankName: p.bank_account || undefined,
        receiptImageUrl: p.receipt_image_url || undefined,
        verified: p.status === 'posted',
        note: p.note || undefined,
        isDeposit: Boolean(p.is_deposit),
      }))
    : (row.payments || []);

  const totalPaid = mappedPayments.reduce((s: number, p: any) => s + (p.amount || 0), 0) || Number(row.total_paid) || 0;
  const totalDeposit = mappedPayments.filter((p: any) => p.isDeposit).reduce((s: number, p: any) => s + (p.amount || 0), 0) || Number(row.total_deposit) || 0;
  const totalPayable = Number(row.total_amount) || Number(row.total_payable_by_customer) || 0;
  const remainingBalance = Math.max(0, totalPayable - totalPaid);

  let paymentStatus: PaymentStatus = row.payment_status || 'unpaid';
  if (totalPaid <= 0) {
    paymentStatus = 'unpaid';
  } else if (totalPaid < totalPayable) {
    paymentStatus = 'partially_paid';
  } else {
    paymentStatus = 'fully_paid';
  }

  return {
    id: row.id,
    orderCode: row.order_code,
    createdAt: row.created_at,
    expectedDeliveryDate: row.expected_delivery_date || undefined,
    deliveredDate: row.delivered_date || row.delivered_at || undefined,
    customer: row.customer || {},
    items: row.items || [],
    totalItemAmount: Number(row.subtotal) || Number(row.total_item_amount) || 0,
    discountAmount: Number(row.discount_amount) || Number(row.discount) || 0,
    discountNote: row.discount_note || undefined,
    shipping: row.shipping || {},
    totalPayableByCustomer: totalPayable,
    totalPaid: totalPaid,
    totalDeposit: totalDeposit,
    remainingBalance: remainingBalance,
    status: row.status as OrderStatus,
    paymentStatus: paymentStatus,
    totalCostAmount: Number(row.total_cost_amount) || 0,
    taynaShippingCost: Number(row.tayna_shipping_cost) || 0,
    otherInternalCosts: Number(row.other_internal_costs) || 0,
    grossProfit: Number(row.gross_profit) || 0,
    netProfit: Number(row.net_profit) || 0,
    payments: mappedPayments,
    htxSlips: row.htx_slips || [],
    notes: row.notes || undefined,
    createdBy: row.created_by || undefined,
  };
}

function orderToDb(order: Order, customerId?: string): any {
  const fulfillment = mapStatusToFulfillment(order.status);
  const totalPayable = order.totalPayableByCustomer || 0;
  const subtotal = order.totalItemAmount || 0;
  const shippingFee = order.shipping?.customerShippingFee || 0;

  return {
    id: order.id && order.id.length === 36 && order.id.includes('-') ? order.id : undefined,
    order_code: order.orderCode,
    created_at: order.createdAt || new Date().toISOString(),
    expected_delivery_date: order.expectedDeliveryDate || null,
    delivered_date: order.deliveredDate || null,
    delivered_at: order.deliveredDate || null,
    customer_id: customerId || order.customer?.id || null,
    customer: order.customer || {},
    items: order.items || [],
    subtotal: subtotal,
    total_item_amount: subtotal,
    discount: order.discountAmount || 0,
    discount_amount: order.discountAmount || 0,
    discount_note: order.discountNote || null,
    shipping_fee: shippingFee,
    shipping: order.shipping || {},
    total_amount: totalPayable,
    total_payable_by_customer: totalPayable,
    total_paid: order.totalPaid || 0,
    total_deposit: order.totalDeposit || 0,
    remaining_balance: order.remainingBalance || 0,
    status: order.status || 'pending',
    fulfillment_status: fulfillment,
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
    updated_at: new Date().toISOString(),
  };
}

// GET: Lấy toàn bộ đơn hàng từ Supabase PostgreSQL (loại bỏ đơn đã xóa)
export async function GET() {
  try {
    if (supabase) {
      // 1. Lấy tất cả đơn hàng chưa bị xóa
      const { data: ordersData, error: ordersErr } = await supabase
        .from('orders')
        .select('*')
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (ordersErr) {
        console.error('Supabase query error', ordersErr);
        return NextResponse.json({ 
          success: false, 
          error: ordersErr.message, 
          source: 'supabase_error' 
        });
      }

      if (Array.isArray(ordersData)) {
        // 2. Lấy toàn bộ giao dịch thanh toán đã ghi nhận
        const { data: txData } = await supabase
          .from('payment_transactions')
          .select('*')
          .eq('status', 'posted');

        const txMap: Record<string, any[]> = {};
        if (Array.isArray(txData)) {
          txData.forEach((tx) => {
            if (!txMap[tx.order_id]) txMap[tx.order_id] = [];
            txMap[tx.order_id].push(tx);
          });
        }

        const mapped = ordersData.map((row) => dbToOrder(row, txMap[row.id] || []));
        return NextResponse.json(
          { success: true, orders: mapped, source: 'supabase' },
          { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
        );
      }
    }

    // Fallback nếu chưa kết nối hoặc lỗi
    if (fs.existsSync(CACHE_FILE)) {
      const data = fs.readFileSync(CACHE_FILE, 'utf-8');
      return NextResponse.json({ success: true, orders: JSON.parse(data), source: 'local_cache' });
    }

    return NextResponse.json({ success: true, orders: [], source: 'empty' });
  } catch (err: any) {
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
        const order: Order = body.order;

        // Upsert thông tin khách hàng vào bảng customers
        let customerId: string | undefined = undefined;
        if (order.customer && order.customer.phone) {
          const { data: custData } = await supabase
            .from('customers')
            .upsert(
              {
                full_name: order.customer.name || 'Khách hàng',
                phone: order.customer.phone,
                address: order.customer.address || '',
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'phone' }
            )
            .select('id')
            .single();

          if (custData) customerId = custData.id;
        }

        const row = orderToDb(order, customerId);
        const { data: savedOrder, error } = await supabase
          .from('orders')
          .upsert(row, { onConflict: 'order_code' })
          .select('id')
          .single();

        if (error) {
          console.error('Supabase upsert order error', error);
          throw error;
        }

        const targetOrderId = savedOrder?.id || order.id;

        // Đồng bộ chi tiết vào bảng order_items nếu có orderId hợp lệ
        if (targetOrderId && Array.isArray(order.items) && order.items.length > 0) {
          try {
            await supabase.from('order_items').delete().eq('order_id', targetOrderId);
            const itemsRows = order.items.map((i) => ({
              order_id: targetOrderId,
              product_name: i.productName,
              package_spec: i.packageSpec || '',
              quantity: i.quantity || 1,
              weight_kg: i.totalWeight || 0,
              unit_price: i.unitPrice || 0,
              cost_price: i.costPricePerUnit || 0,
              line_total: i.totalPrice || 0,
            }));
            await supabase.from('order_items').insert(itemsRows);
          } catch (itemErr) {
            console.error('Lỗi lưu order_items:', itemErr);
          }
        }

        // Tự động ghi nhận giao dịch thanh toán vào payment_transactions nếu đơn có cọc ban đầu
        if (targetOrderId && Array.isArray(order.payments) && order.payments.length > 0) {
          for (const p of order.payments) {
            if (p.amount > 0) {
              const idempotencyKey = `init-${order.orderCode}-${p.id || p.date || p.amount}`;
              await supabase.rpc('record_payment', {
                p_order_id: targetOrderId,
                p_amount: p.amount,
                p_payment_method: p.paymentMethod || 'bank_transfer',
                p_is_deposit: Boolean(p.isDeposit),
                p_transaction_date: p.date || new Date().toISOString(),
                p_note: p.note || p.content || (p.isDeposit ? 'Tiền đặt cọc đơn hàng' : 'Thanh toán tiền hàng'),
                p_payer_name: p.payerName || order.customer?.name || null,
                p_bank_account: p.bankName || null,
                p_receipt_image_url: p.receiptImageUrl || null,
                p_idempotency_key: idempotencyKey,
                p_created_by: 'Admin TAYNA',
              });
            }
          }
        }

        return NextResponse.json({ 
          success: true, 
          message: 'Đã lưu đơn và đồng bộ bảng quan hệ thành công',
          orderId: targetOrderId 
        });
      }

      // 2. Thao tác đồng bộ danh sách đơn hàng (Batch Sync)
      if (Array.isArray(body.orders)) {
        if (body.orders.length > 0) {
          const rows = body.orders.map((o: Order) => orderToDb(o));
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
        await supabase.from('orders').delete().eq('order_code', cleanCode);
      }

      if (orderId) {
        if (orderId.length === 36 && orderId.includes('-')) {
          await supabase.from('orders').delete().eq('id', orderId);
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
