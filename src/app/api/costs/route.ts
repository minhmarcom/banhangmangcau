import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// POST: Sửa giá vốn & chi phí nội bộ tùy thời điểm để tính lời lỗ chính xác
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      orderId,
      totalCostAmount,
      taynaShippingCost = 0,
      otherInternalCosts = 0,
      itemsCostJson,
      performedBy = 'Admin TAYNA',
    } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Thiếu orderId' },
        { status: 400 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: 'Supabase client chưa được khởi tạo' },
        { status: 500 }
      );
    }

    const { data, error } = await supabase.rpc('update_order_costs', {
      p_order_id: orderId,
      p_total_cost_amount: Number(totalCostAmount) || 0,
      p_tayna_shipping_cost: Number(taynaShippingCost) || 0,
      p_other_internal_costs: Number(otherInternalCosts) || 0,
      p_items_cost_json: itemsCostJson || null,
      p_performed_by: performedBy,
    });

    if (error) {
      console.error('Lỗi khi gọi update_order_costs RPC:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Lỗi API /api/costs:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}
