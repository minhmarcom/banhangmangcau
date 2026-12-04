import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { DEFAULT_PRICING_TIERS } from '@/lib/constants';
import { PricingTier } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function dbToTier(row: any): PricingTier {
  return {
    id: row.id,
    productType: row.product_type,
    productName: row.product_name,
    packageSpec: row.package_spec,
    minQuantity: Number(row.min_quantity) || 1,
    unit: row.unit,
    price: Number(row.price) || 0,
    shippingSupportNote: row.shipping_support_note || undefined,
    defaultCostPrice: Number(row.default_cost_price) || 0,
  };
}

function tierToDb(tier: PricingTier): any {
  return {
    id: tier.id,
    product_type: tier.productType,
    product_name: tier.productName,
    package_spec: tier.packageSpec,
    min_quantity: tier.minQuantity,
    unit: tier.unit,
    price: tier.price,
    shipping_support_note: tier.shippingSupportNote || null,
    default_cost_price: tier.defaultCostPrice || 0,
  };
}

export async function GET() {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('pricing_tiers')
        .select('*');

      if (!error && Array.isArray(data) && data.length > 0) {
        return NextResponse.json({ success: true, pricingTiers: data.map(dbToTier), source: 'supabase' });
      }
    }
    return NextResponse.json({ success: true, pricingTiers: DEFAULT_PRICING_TIERS, source: 'default' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const tiers: PricingTier[] = body.pricingTiers;
    if (!Array.isArray(tiers)) {
      return NextResponse.json({ success: false, error: 'Thiếu pricingTiers' }, { status: 400 });
    }

    if (supabase) {
      const rows = tiers.map(tierToDb);
      const { error } = await supabase
        .from('pricing_tiers')
        .upsert(rows, { onConflict: 'id' });

      if (error) {
        console.error('Lỗi lưu pricing_tiers:', error);
        throw error;
      }

      // Ghi nhật ký kiểm toán vào audit_logs nếu có thông tin auditLog
      if (body.auditLog) {
        try {
          await supabase.from('audit_logs').insert({
            action: 'update_pricing',
            table_name: 'pricing_tiers',
            record_id: body.auditLog.tierId || 'pricing_tiers',
            performed_by: body.auditLog.performedBy || 'Admin TAYNA',
            old_data: body.auditLog.oldData || null,
            new_data: body.auditLog.newData || null,
          });
        } catch (auditErr) {
          console.warn('Lỗi ghi audit_logs pricing:', auditErr);
        }
      }

      return NextResponse.json({ success: true, count: rows.length, message: 'Đã lưu bảng giá lên Supabase' });
    }
    return NextResponse.json({ success: false, error: 'Supabase chưa kết nối' }, { status: 500 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
