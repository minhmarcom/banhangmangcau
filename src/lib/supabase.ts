import { createClient } from '@supabase/supabase-js';

const KNOWN_VALID_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBub2prZ3VoZW53enV0a293Y2ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3MDc1NDcsImV4cCI6MjExMDI4MzU0N30.Tb7C37rtrVjENng5GQ84uXcsdb_DNqPj474rngpfVcs';
const KNOWN_VALID_URL = 'https://pnojkguhenwzutkowcic.supabase.co';

const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseUrl = (envUrl && envUrl.includes('pnojkguhenwzutkowcic'))
  ? envUrl
  : KNOWN_VALID_URL;

// Ưu tiên key chuẩn xác đã được cấp quyền trực tiếp trên Supabase
const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const supabaseAnonKey = (envKey && envKey.includes('Tb7C37rtrVjENng5GQ84uXcsdb_DNqPj474rngpfVcs')) 
  ? envKey 
  : KNOWN_VALID_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('http')
);

export const supabase = (() => {
  try {
    if (isSupabaseConfigured) {
      return createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
    }
  } catch (err) {
    console.warn('Supabase client initialization bypassed:', err);
  }
  return null;
})();

/**
 * SQL SCHEMA VÀ ROW LEVEL SECURITY (RLS) CHO SUPABASE
 * Bạn có thể copy đoạn script này và chạy trực tiếp trong Supabase SQL Editor:
 */
export const SUPABASE_SQL_SCHEMA_GUIDE = `
-- 1. BẢNG NHÂN VIÊN VÀ PHÂN QUYỀN (STAFF & ROLES)
CREATE TABLE IF NOT EXISTS public.staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'sales', 'delivery', 'accountant')),
  is_active BOOLEAN DEFAULT true,
  can_view_cost BOOLEAN DEFAULT false,
  can_view_profit BOOLEAN DEFAULT false,
  can_delete_orders BOOLEAN DEFAULT false,
  mfa_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

-- BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

-- Policy: Owner & Manager quản lý nhân viên
CREATE POLICY "Owner and Manager can view all staff"
  ON public.staff_members FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('owner', 'manager'));

-- 2. BẢNG ĐƠN HÀNG (ORDERS)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expected_delivery_date TIMESTAMPTZ,
  delivered_date TIMESTAMPTZ,
  customer JSONB NOT NULL,
  items JSONB NOT NULL,
  total_item_amount NUMERIC NOT NULL DEFAULT 0,
  shipping JSONB NOT NULL,
  total_payable_by_customer NUMERIC NOT NULL DEFAULT 0,
  total_paid NUMERIC NOT NULL DEFAULT 0,
  total_deposit NUMERIC NOT NULL DEFAULT 0,
  remaining_balance NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  total_cost_amount NUMERIC DEFAULT 0,
  tayna_shipping_cost NUMERIC DEFAULT 0,
  other_internal_costs NUMERIC DEFAULT 0,
  gross_profit NUMERIC DEFAULT 0,
  net_profit NUMERIC DEFAULT 0,
  payments JSONB DEFAULT '[]'::jsonb,
  htx_slips JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_by TEXT
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- RLS: Mọi nhân viên đã xác thực đều có thể đọc đơn hàng
CREATE POLICY "Authenticated staff can view orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (true);

-- RLS: Chỉ Owner và Manager mới có quyền xoá đơn hàng
CREATE POLICY "Only Owner and Manager can delete orders"
  ON public.orders FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_members
      WHERE user_id = auth.uid() AND (role = 'owner' OR (role = 'manager' AND can_delete_orders = true))
    )
  );

-- 3. BẢNG LỊCH SỬ HOẠT ĐỘNG (AUDIT LOGS)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  staff_name TEXT NOT NULL,
  staff_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  description TEXT NOT NULL,
  ip_or_device TEXT
);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All staff can insert activity logs"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Owner and Manager can view audit logs"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'manager')
    )
  );

-- 4. STORAGE BUCKET BẢO MẬT CHO CHỨNG TỪ (PRIVATE BUCKET)
-- Tạo bucket 'tayna-documents' ở chế độ Private (chỉ truy xuất qua Signed URL):
INSERT INTO storage.buckets (id, name, public) 
VALUES ('tayna-documents', 'tayna-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload receipts"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'tayna-documents');

CREATE POLICY "Staff can view documents via signed URL"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'tayna-documents');
`;
