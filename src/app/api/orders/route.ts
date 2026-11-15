import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const CACHE_FILE = path.join('/tmp', 'tayna_orders_sync.json');

function readServerOrders(): any[] {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = fs.readFileSync(CACHE_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading server orders cache', err);
  }
  return [];
}

function writeServerOrders(orders: any[]) {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(orders, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing server orders cache', err);
  }
}

// GET: Lấy danh sách đơn hàng đã đồng bộ từ máy chủ
export async function GET() {
  try {
    const orders = readServerOrders();
    return NextResponse.json({ success: true, orders });
  } catch (err) {
    return NextResponse.json({ success: false, orders: [] }, { status: 500 });
  }
}

// POST: Cập nhật hoặc lưu đơn hàng mới / xóa đơn hàng
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orders = Array.isArray(body.orders) ? body.orders : [];
    writeServerOrders(orders);
    return NextResponse.json({ success: true, count: orders.length });
  } catch (err) {
    return NextResponse.json({ success: false, error: 'Không thể đồng bộ đơn hàng' }, { status: 400 });
  }
}
