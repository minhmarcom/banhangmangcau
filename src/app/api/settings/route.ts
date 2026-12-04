import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SETTINGS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'main')
        .single();

      if (!error && data?.value) {
        return NextResponse.json({ success: true, settings: data.value, source: 'supabase' });
      }
    }
    return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS, source: 'default' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const settings = body.settings;
    if (!settings) {
      return NextResponse.json({ success: false, error: 'Thiếu settings' }, { status: 400 });
    }

    if (supabase) {
      const { error } = await supabase
        .from('system_settings')
        .upsert(
          { key: 'main', value: settings, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      if (error) {
        console.error('Lỗi lưu system_settings:', error);
        throw error;
      }
      return NextResponse.json({ success: true, message: 'Đã lưu cấu hình lên Supabase' });
    }
    return NextResponse.json({ success: false, error: 'Supabase chưa kết nối' }, { status: 500 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
