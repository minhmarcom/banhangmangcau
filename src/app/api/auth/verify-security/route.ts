import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const password = (body.password || '').trim();

    // Giả lập trễ nhẹ chống brute-force
    await new Promise((resolve) => setTimeout(resolve, 300));

    const MASTER_PASS = process.env.ADMIN_PASSWORD || 'tayna@admin104';
    const VALID_SECURITY_PASSWORD = process.env.SECURITY_DELETE_PASSWORD || 'Myhpro@123';

    if (password === VALID_SECURITY_PASSWORD || password === MASTER_PASS) {
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: 'Mật khẩu xác nhận không chính xác' },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Yêu cầu không hợp lệ' },
      { status: 400 }
    );
  }
}
