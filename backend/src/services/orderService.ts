import crypto from 'crypto';
import { pool } from '../config/database';
import { asPlainObject } from '../utils/http';




const MAX_PENDING_ORDERS_PER_USER = 5;

export async function createOrder(userId: number, rawBody: unknown) {
  const body = asPlainObject(rawBody);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const pendingRows: any[] = await conn.query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE user_id = ? AND status = 'pending_payment' FOR UPDATE",
      [userId]
    );
    if (Number(pendingRows[0]?.cnt || 0) >= MAX_PENDING_ORDERS_PER_USER) {
      throw new Error('คุณมีคำสั่งซื้อที่รอชำระเงินครบ 5 รายการแล้ว กรุณาชำระเงินหรือยกเลิกรายการเดิมก่อน');
    }

    const userRows: any[] = await conn.query('SELECT full_name, phone FROM users WHERE id=?', [userId]);
    const customer = String(body.customer_name || userRows[0]?.full_name || '').trim();
    const phone = String(body.phone || userRows[0]?.phone || '').trim();
    const address = String(body.shipping_address || '').trim();

    if (customer.length < 2 || customer.length > 150) {
      throw new Error('กรุณากรอกชื่อผู้รับให้ถูกต้อง (2–150 ตัวอักษร)');
    }
    if (!/^[0-9]{10}$/.test(phone)) {
      throw new Error('เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักเท่านั้น');
    }
    if (address.length < 8 || address.length > 1000) {
      throw new Error('กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน');
    }

    // Lock rows in deterministic product_id order to prevent deadlocks under concurrent checkouts.
    const items: any[] = await conn.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock, p.is_active
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?
       ORDER BY ci.product_id ASC
       FOR UPDATE`,
      [userId]
    );
    if (!items.length) {
      throw new Error('ตะกร้าสินค้าว่าง');
    }

    let total = 0;
    for (const item of items) {
      if (Number(item.is_active) !== 1) {
        throw new Error(`สินค้า ${item.name} ปิดการขายแล้ว กรุณานำออกจากตะกร้า`);
      }
      const qty = Number(item.quantity);
      const stock = Number(item.stock);
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
        throw new Error(`จำนวนสินค้า ${item.name} ไม่ถูกต้อง`);
      }
      if (stock < qty) {
        throw new Error(`สินค้า ${item.name} มีจำนวนไม่เพียงพอ (คงเหลือ ${stock} ชิ้น)`);
      }
      total += Number(item.price) * qty;
    }
    total = Math.round(total * 100) / 100;

    const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    const randSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderNo = `JWL${stamp}${randSuffix}`;

    const result: any = await conn.query(
      'INSERT INTO orders(order_no,user_id,customer_name,phone,shipping_address,total_amount) VALUES(?,?,?,?,?,?)',
      [orderNo, userId, customer, phone, address, total]
    );

    for (const item of items) {
      const qty = Number(item.quantity);
      const line = Math.round(Number(item.price) * qty * 100) / 100;
      await conn.query(
        'INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity,line_total) VALUES(?,?,?,?,?,?)',
        [result.insertId, item.product_id, item.name, item.price, qty, line]
      );
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, item.product_id]);
    }

    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
    await conn.commit();
    return { order_id: Number(result.insertId), order_no: orderNo, total_amount: total };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
