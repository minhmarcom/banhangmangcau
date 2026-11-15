import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = (body.username || '').trim().toLowerCase();
    const password = (body.password || '').trim();

    // Giả lập độ trễ nhẹ để chống brute-force và timing attacks
    await new Promise((resolve) => setTimeout(resolve, 400));

    const MASTER_USER = (process.env.ADMIN_USERNAME || 'admintayna').toLowerCase();
    const MASTER_PASS = process.env.ADMIN_PASSWORD || 'tayna@admin104';
    const VALID_SECURITY_PASSWORD = process.env.SECURITY_DELETE_PASSWORD || 'Myhpro@123';

    // 1. Kiểm tra tài khoản Quản trị viên Master (chấp nhận cả mật khẩu admin lẫn mật khẩu xóa)
    if (
      (username === MASTER_USER || username === 'admin' || username === 'tayna') &&
      (password === MASTER_PASS || password === VALID_SECURITY_PASSWORD)
    ) {
      return NextResponse.json({
        success: true,
        user: {
          username: 'admintayna',
          displayName: 'Admin TAYNA',
          role: 'owner',
        },
      });
    }

    return NextResponse.json(
      { success: false, error: 'Tài khoản hoặc mật khẩu không chính xác' },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Yêu cầu không hợp lệ' },
      { status: 400 }
    );
  }
}
