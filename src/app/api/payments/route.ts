import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// POST: Ghi nhận thanh toán / đặt cọc qua RPC Supabase (Atomic & Idempotent)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      orderId,
      amount,
      paymentMethod = 'bank_transfer',
      isDeposit = false,
      transactionType = 'payment',
      transactionDate,
      note,
      payerName,
      bankAccount,
      receiptImageUrl,
      idempotencyKey,
      createdBy = 'Admin TAYNA',
    } = body;

    if (!orderId || !amount || Number(amount) <= 0) {
      return NextResponse.json(
        { success: false, error: 'Thiếu thông tin đơn hàng hoặc số tiền không hợp lệ' },
        { status: 400 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: 'Supabase client chưa được khởi tạo' },
        { status: 500 }
      );
    }

    // Gọi RPC record_payment trong PostgreSQL
    const { data, error } = await supabase.rpc('record_payment', {
      p_order_id: orderId,
      p_amount: Number(amount),
      p_payment_method: paymentMethod,
      p_is_deposit: Boolean(isDeposit),
      p_transaction_date: transactionDate || new Date().toISOString(),
      p_note: note || null,
      p_payer_name: payerName || null,
      p_bank_account: bankAccount || null,
      p_receipt_image_url: receiptImageUrl || null,
      p_idempotency_key: idempotencyKey || null,
      p_created_by: createdBy,
      p_transaction_type: transactionType || 'payment',
    });

    if (error) {
      console.error('Lỗi khi gọi record_payment RPC:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Lỗi API /api/payments:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}

// DELETE: Hủy giao dịch thanh toán bị nhầm lẫn
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const transactionId = searchParams.get('id');
    const reason = searchParams.get('reason') || 'Nhân viên hủy do nhập nhầm';

    if (!transactionId) {
      return NextResponse.json(
        { success: false, error: 'Thiếu transactionId' },
        { status: 400 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: 'Supabase client chưa được khởi tạo' },
        { status: 500 }
      );
    }

    const { data, error } = await supabase.rpc('void_payment_transaction', {
      p_transaction_id: transactionId,
      p_reason: reason,
      p_performed_by: 'Admin TAYNA',
    });

    if (error) {
      console.error('Lỗi khi gọi void_payment_transaction RPC:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Lỗi xóa giao dịch:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// GET: Lấy danh sách giao dịch của đơn hàng
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');

    if (!supabase) {
      return NextResponse.json({ success: false, transactions: [] });
    }

    let query = supabase
      .from('payment_transactions')
      .select('*')
      .eq('status', 'posted')
      .order('transaction_date', { ascending: false });

    if (orderId) {
      query = query.eq('order_id', orderId);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, transactions: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
