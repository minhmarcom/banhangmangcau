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

    // 1. Kiểm tra tài khoản Quản trị viên Master
    if (username === MASTER_USER && password === MASTER_PASS) {
      return NextResponse.json({
        success: true,
        user: {
          username: 'admintayna',
          displayName: 'Quản Trị Viên (OWNER)',
          role: 'owner',
        },
      });
    }

    // 2. Kiểm tra tài khoản nhân viên (nếu được truyền lên từ phía dữ liệu mã hóa hoặc db)
    if (body.staffCredentials && Array.isArray(body.staffCredentials)) {
      const matched = body.staffCredentials.find(
        (s: any) =>
          ((s.email && s.email.toLowerCase() === username) || (s.phone && s.phone === username)) &&
          (password === s.pinCode || password === MASTER_PASS)
      );

      if (matched) {
        return NextResponse.json({
          success: true,
          user: {
            username: matched.email || matched.phone,
            displayName: matched.name,
            role: matched.role,
            staffId: matched.id,
          },
        });
      }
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
