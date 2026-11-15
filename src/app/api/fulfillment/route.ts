import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// POST: Cập nhật trạng thái giao hàng độc lập (Fulfillment Status)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { orderId, status, deliveredAt, performedBy = 'Admin TAYNA' } = body;

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: 'Thiếu orderId hoặc trạng thái giao hàng' },
        { status: 400 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: 'Supabase client chưa được khởi tạo' },
        { status: 500 }
      );
    }

    // Gọi RPC update_order_fulfillment
    const { data, error } = await supabase.rpc('update_order_fulfillment', {
      p_order_id: orderId,
      p_status: status,
      p_delivered_at: deliveredAt || (status === 'delivered' ? new Date().toISOString() : null),
      p_performed_by: performedBy,
    });

    if (error) {
      console.error('Lỗi khi gọi update_order_fulfillment RPC:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Lỗi API /api/fulfillment:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}
