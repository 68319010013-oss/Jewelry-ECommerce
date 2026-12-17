import { Response } from 'express';
import fs from 'fs';
import { AuthRequest } from '../types';
import { pool, query } from '../config/database';
import { createOrder } from '../services/orderService';
import { asPlainObject, HttpError, parseNonNegativeInt, parsePositiveInt } from '../utils/http';
import {
  SLIPS_UPLOAD_DIR,
  assertValidImageMagicBytes,
  resolveSafeUploadPath,
  safeUnlink
} from '../middleware/upload';

export async function me(req: AuthRequest, res: Response) {
  res.json({ user: req.user });
}

export async function updateProfile(req: AuthRequest, res: Response) {
  const body = asPlainObject(req.body);
  const fullName = String(body.full_name || '').trim();
  const phoneRaw = body.phone !== undefined && body.phone !== null ? String(body.phone).trim() : '';
  const phone = phoneRaw || null;

  if (fullName.length < 2 || fullName.length > 150) {
    return res.status(422).json({ message: 'ชื่อ-นามสกุลต้องมี 2–150 ตัวอักษร' });
  }
  if (phone && !/^[0-9]{10}$/.test(phone)) {
    return res.status(422).json({ message: 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักเท่านั้น' });
  }

  await query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, req.user!.id]);
  res.json({
    message: 'บันทึกข้อมูลส่วนตัวแล้ว',
    user: { ...req.user!, full_name: fullName, phone }
  });
}

export async function getCart(req: AuthRequest, res: Response) {
  const rows = await query(
    `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock, p.image_path,
      ROUND(ci.quantity * p.price, 2) AS subtotal
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = ? AND p.is_active = 1
     ORDER BY ci.created_at DESC`,
    [req.user!.id]
  );
  res.json({ data: rows });
}

export async function addCart(req: AuthRequest, res: Response) {
  const body = asPlainObject(req.body);
  const productId = parsePositiveInt(body.product_id);
  const qty = parsePositiveInt(body.quantity ?? 1, 99);
  if (!productId || !qty) {
    return res.status(422).json({ message: 'ข้อมูลสินค้าหรือจำนวนไม่ถูกต้อง' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const products: any[] = await conn.query(
      'SELECT stock FROM products WHERE id = ? AND is_active = 1 FOR UPDATE',
      [productId]
    );
    if (!products.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'ไม่พบสินค้าหรือสินค้าปิดการขายแล้ว' });
    }
    const stock = Number(products[0].stock);

    const existing: any[] = await conn.query(
      'SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ? FOR UPDATE',
      [req.user!.id, productId]
    );
    const currentQty = existing.length ? Number(existing[0].quantity) : 0;
    const nextQty = currentQty + qty;

    if (nextQty > 99) {
      await conn.rollback();
      return res.status(422).json({ message: 'สามารถสั่งซื้อได้สูงสุด 99 ชิ้นต่อรายการ' });
    }

    if (stock < nextQty) {
      await conn.rollback();
      return res.status(422).json({
        message: stock === 0
          ? 'สินค้าหมดชั่วคราว'
          : `สินค้าคงเหลือ ${stock} ชิ้น (ในตะกร้ามีแล้ว ${currentQty} ชิ้น)`
      });
    }

    await conn.query(
      'INSERT INTO cart_items(user_id,product_id,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)',
      [req.user!.id, productId, qty]
    );
    await conn.commit();
    res.json({ message: 'เพิ่มสินค้าในตะกร้าแล้ว' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function updateCartQty(req: AuthRequest, res: Response) {
  const body = asPlainObject(req.body);
  const productId = parsePositiveInt(body.product_id);
  const qty = parseNonNegativeInt(body.quantity, 99);
  if (!productId || qty === null) {
    return res.status(422).json({ message: 'ข้อมูลสินค้าหรือจำนวนไม่ถูกต้อง' });
  }

  if (qty === 0) {
    await query('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user!.id, productId]);
    return res.json({ message: 'นำสินค้าออกจากตะกร้าแล้ว' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const products: any[] = await conn.query(
      'SELECT stock FROM products WHERE id = ? AND is_active = 1 FOR UPDATE',
      [productId]
    );
    if (!products.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'ไม่พบสินค้า' });
    }
    const stock = Number(products[0].stock);
    if (stock < qty) {
      await conn.rollback();
      return res.status(422).json({ message: `สินค้าคงเหลือ ${stock} ชิ้น` });
    }

    const result: any = await conn.query(
      'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
      [qty, req.user!.id, productId]
    );
    if (!result.affectedRows) {
      await conn.rollback();
      return res.status(404).json({ message: 'ไม่พบสินค้านี้ในตะกร้า' });
    }
    await conn.commit();
    res.json({ message: 'อัปเดตจำนวนสินค้าแล้ว' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function removeCart(req: AuthRequest, res: Response) {
  const body = asPlainObject(req.body);
  const productId = parsePositiveInt(body.product_id);
  if (!productId) {
    return res.status(422).json({ message: 'รหัสสินค้าไม่ถูกต้อง' });
  }
  await query('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user!.id, productId]);
  res.json({ message: 'นำสินค้าออกจากตะกร้าแล้ว' });
}

export async function placeOrder(req: AuthRequest, res: Response) {
  try {
    const order = await createOrder(req.user!.id, req.body);
    res.status(201).json({ message: 'สร้างคำสั่งซื้อแล้ว', ...order });
  } catch (e: any) {
    throw new HttpError(422, e.message || 'ไม่สามารถสร้างคำสั่งซื้อได้');
  }
}

export async function cancelMyOrder(req: AuthRequest, res: Response) {
  const orderId = parsePositiveInt(req.params.id);
  if (!orderId) {
    return res.status(422).json({ message: 'รหัสคำสั่งซื้อไม่ถูกต้อง' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const orders: any[] = await conn.query(
      "SELECT id, status FROM orders WHERE id = ? AND user_id = ? FOR UPDATE",
      [orderId, req.user!.id]
    );
    if (!orders.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'ไม่พบคำสั่งซื้อ' });
    }
    if (orders[0].status !== 'pending_payment') {
      await conn.rollback();
      return res.status(422).json({ message: 'สามารถยกเลิกได้เฉพาะคำสั่งซื้อที่รอชำระเงินเท่านั้น' });
    }

    await conn.query("UPDATE orders SET status = 'cancelled' WHERE id = ?", [orderId]);
    const items: any[] = await conn.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id ASC',
      [orderId]
    );
    for (const item of items) {
      if (item.product_id) {
        await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [
          Number(item.quantity),
          Number(item.product_id)
        ]);
      }
    }
    await conn.commit();
    res.json({ message: 'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้าแล้ว' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function myOrders(req: AuthRequest, res: Response) {
  const orders: any[] = await query(
    `SELECT o.id, o.order_no, o.customer_name, o.phone, o.shipping_address, o.total_amount, o.status, o.created_at,
      (SELECT p.status FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment_status,
      (SELECT p.note FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment_note,
      EXISTS(SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.slip_path IS NOT NULL) AS has_slip
     FROM orders o
     WHERE o.user_id = ?
     ORDER BY o.id DESC`,
    [req.user!.id]
  );

  if (orders.length > 0) {
    const orderIds = orders.map((o) => Number(o.id));
    const placeholders = orderIds.map(() => '?').join(',');
    const allItems: any[] = await query(
      `SELECT order_id, product_id, product_name, unit_price, quantity, line_total
       FROM order_items
       WHERE order_id IN (${placeholders})`,
      orderIds
    );
    const itemsByOrder = new Map<number, any[]>();
    for (const it of allItems) {
      const oid = Number(it.order_id);
      if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
      itemsByOrder.get(oid)!.push(it);
    }
    for (const order of orders) {
      order.items = itemsByOrder.get(Number(order.id)) || [];
    }
  }

  res.json({ data: orders });
}

export async function uploadPayment(req: AuthRequest, res: Response) {
  const body = asPlainObject(req.body);
  const orderId = parsePositiveInt(body.order_id);
  if (!orderId) {
    safeUnlink(req.file?.path);
    return res.status(422).json({ message: 'รหัสคำสั่งซื้อไม่ถูกต้อง' });
  }
  if (!req.file) {
    return res.status(422).json({ message: 'กรุณาแนบสลิป' });
  }

  try {
    assertValidImageMagicBytes(req.file.path, req.file.mimetype);
  } catch (err: any) {
    return res.status(422).json({ message: err.message });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const rows: any[] = await conn.query(
      "SELECT id FROM orders WHERE id = ? AND user_id = ? AND status = 'pending_payment' FOR UPDATE",
      [orderId, req.user!.id]
    );
    if (!rows.length) {
      await conn.rollback();
      safeUnlink(req.file.path);
      return res.status(404).json({ message: 'ไม่พบคำสั่งซื้อที่รอชำระเงิน' });
    }

    const slip = `uploads/slips/${req.file.filename}`;
    await conn.query("INSERT INTO payments(order_id,slip_path,status) VALUES(?,?,'submitted')", [orderId, slip]);
    await conn.query("UPDATE orders SET status = 'payment_review' WHERE id = ?", [orderId]);
    await conn.commit();
    res.status(201).json({ message: 'ส่งหลักฐานการชำระเงินแล้ว' });
  } catch (e) {
    await conn.rollback();
    safeUnlink(req.file.path);
    throw e;
  } finally {
    conn.release();
  }
}

export async function getPaymentSlip(req: AuthRequest, res: Response) {
  const orderId = parsePositiveInt(req.params.orderId);
  if (!orderId) {
    return res.status(422).json({ message: 'รหัสคำสั่งซื้อไม่ถูกต้อง' });
  }

  const rows: any[] = await query(
    `SELECT o.user_id, p.slip_path
     FROM orders o
     JOIN payments p ON p.order_id = o.id
     WHERE o.id = ?
     ORDER BY p.id DESC
     LIMIT 1`,
    [orderId]
  );

  if (!rows.length || !rows[0].slip_path) {
    return res.status(404).json({ message: 'ไม่พบหลักฐานการชำระเงิน' });
  }

  const isOwner = Number(rows[0].user_id) === req.user!.id;
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึงหลักฐานการชำระเงินนี้' });
  }

  const filePath = resolveSafeUploadPath(SLIPS_UPLOAD_DIR, rows[0].slip_path);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'ไม่พบไฟล์สลิป' });
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.sendFile(filePath);
}
