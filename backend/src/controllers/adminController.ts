import { Request, Response } from 'express';
import { pool, query } from '../config/database';
import { asPlainObject, parseNonNegativeInt, parsePositiveInt, parsePositivePrice } from '../utils/http';
import {
  PRODUCTS_UPLOAD_DIR,
  assertValidImageMagicBytes,
  resolveSafeUploadPath,
  safeUnlink
} from '../middleware/upload';

const ALLOWED_ORDER_STATUSES = new Set(['pending_payment', 'paid', 'shipping', 'completed', 'cancelled']);
const ALLOWED_TRANSITIONS: Record<string, Set<string>> = {
  pending_payment: new Set(['paid', 'cancelled']),
  payment_review: new Set(['pending_payment', 'paid', 'cancelled']),
  paid: new Set(['shipping', 'completed', 'cancelled']),
  shipping: new Set(['completed', 'cancelled']),
  completed: new Set([]),
  cancelled: new Set([])
};

async function verifyCategoryExists(categoryId: number | null): Promise<boolean> {
  if (categoryId === null) return true;
  const cats: any[] = await query('SELECT id FROM categories WHERE id = ?', [categoryId]);
  return cats.length > 0;
}

export async function listAllProducts(_req: Request, res: Response) {
  const rows = await query(
    `SELECT p.*, c.name AS category
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY p.id DESC`
  );
  res.json({ data: rows });
}

export async function addProduct(req: Request, res: Response) {
  const body = asPlainObject(req.body);
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim().slice(0, 2000);
  const price = parsePositivePrice(body.price);
  const stock = parseNonNegativeInt(body.stock ?? 0);
  const rawCat = body.category_id;
  let categoryId: number | null = null;

  if (req.file) {
    try {
      assertValidImageMagicBytes(req.file.path, req.file.mimetype);
    } catch (err: any) {
      return res.status(422).json({ message: err.message });
    }
  }

  try {
    if (rawCat !== undefined && rawCat !== null && String(rawCat).trim() !== '') {
      categoryId = parsePositiveInt(rawCat);
      if (!categoryId || !(await verifyCategoryExists(categoryId))) {
        safeUnlink(req.file?.path);
        return res.status(422).json({ message: 'รหัสหมวดหมู่ไม่ถูกต้องหรือไม่พบหมวดหมู่' });
      }
    }

    if (name.length < 2 || name.length > 180 || price === null || stock === null) {
      safeUnlink(req.file?.path);
      return res.status(422).json({ message: 'กรุณาตรวจสอบชื่อ ราคา (>0) และจำนวนคงเหลือ (>=0)' });
    }

    const image = req.file ? `uploads/products/${req.file.filename}` : null;
    const result: any = await query(
      'INSERT INTO products(category_id,name,description,price,stock,image_path) VALUES(?,?,?,?,?,?)',
      [categoryId, name, description, price, stock, image]
    );
    res.status(201).json({ message: 'เพิ่มสินค้าแล้ว', id: Number(result.insertId) });
  } catch (e) {
    safeUnlink(req.file?.path);
    throw e;
  }
}

export async function updateProduct(req: Request, res: Response) {
  const body = asPlainObject(req.body);
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    safeUnlink(req.file?.path);
    return res.status(422).json({ message: 'รหัสสินค้าไม่ถูกต้อง' });
  }

  if (req.file) {
    try {
      assertValidImageMagicBytes(req.file.path, req.file.mimetype);
    } catch (err: any) {
      return res.status(422).json({ message: err.message });
    }
  }

  try {
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim().slice(0, 2000);
    const price = parsePositivePrice(body.price);
    const stock = parseNonNegativeInt(body.stock);
    const rawCat = body.category_id;
    let categoryId: number | null = null;

    if (rawCat !== undefined && rawCat !== null && String(rawCat).trim() !== '') {
      categoryId = parsePositiveInt(rawCat);
      if (!categoryId || !(await verifyCategoryExists(categoryId))) {
        safeUnlink(req.file?.path);
        return res.status(422).json({ message: 'รหัสหมวดหมู่ไม่ถูกต้องหรือไม่พบหมวดหมู่' });
      }
    }

    if (name.length < 2 || name.length > 180 || price === null || stock === null) {
      safeUnlink(req.file?.path);
      return res.status(422).json({ message: 'กรุณาตรวจสอบข้อมูลสินค้าให้ถูกต้อง' });
    }

    const existing: any[] = await query('SELECT id, image_path FROM products WHERE id = ?', [id]);
    if (!existing.length) {
      safeUnlink(req.file?.path);
      return res.status(404).json({ message: 'ไม่พบสินค้า' });
    }

    const oldImage = existing[0].image_path as string | null;
    const nextImage = req.file ? `uploads/products/${req.file.filename}` : oldImage;
    await query(
      'UPDATE products SET category_id=?, name=?, description=?, price=?, stock=?, image_path=? WHERE id=?',
      [categoryId, name, description, price, stock, nextImage, id]
    );

    if (req.file && oldImage && oldImage !== nextImage) {
      const refs: any[] = await query('SELECT COUNT(*) AS cnt FROM products WHERE image_path = ?', [oldImage]);
      if (Number(refs[0]?.cnt || 0) === 0) {
        safeUnlink(resolveSafeUploadPath(PRODUCTS_UPLOAD_DIR, oldImage));
      }
    }

    res.json({ message: 'แก้ไขสินค้าแล้ว' });
  } catch (e) {
    safeUnlink(req.file?.path);
    throw e;
  }
}

export async function deleteProduct(req: Request, res: Response) {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(422).json({ message: 'รหัสสินค้าไม่ถูกต้อง' });

  const result: any = await query('UPDATE products SET is_active=0 WHERE id=?', [id]);
  if (!result.affectedRows) return res.status(404).json({ message: 'ไม่พบสินค้า' });
  res.json({ message: 'ปิดการขายสินค้าแล้ว' });
}

export async function restoreProduct(req: Request, res: Response) {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(422).json({ message: 'รหัสสินค้าไม่ถูกต้อง' });

  const result: any = await query('UPDATE products SET is_active=1 WHERE id=?', [id]);
  if (!result.affectedRows) return res.status(404).json({ message: 'ไม่พบสินค้า' });
  res.json({ message: 'เปิดขายสินค้าอีกครั้งแล้ว' });
}

export async function allOrders(_req: Request, res: Response) {
  const orders: any[] = await query(
    `SELECT o.*, u.email,
      (SELECT p.status FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment_status,
      (SELECT p.note FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment_note,
      EXISTS(SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.slip_path IS NOT NULL) AS has_slip
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ORDER BY o.id DESC`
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

export async function updateOrder(req: Request, res: Response) {
  const body = asPlainObject(req.body);
  const orderId = parsePositiveInt(req.params.id);
  const nextStatus = String(body.status || '');
  const note = body.note ? String(body.note).trim().slice(0, 255) : null;

  if (!orderId || !ALLOWED_ORDER_STATUSES.has(nextStatus)) {
    return res.status(422).json({ message: 'ข้อมูลคำสั่งซื้อหรือสถานะไม่ถูกต้อง' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const orders: any[] = await conn.query('SELECT id, status FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (!orders.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'ไม่พบคำสั่งซื้อ' });
    }

    const currentStatus = String(orders[0].status);
    if (currentStatus === nextStatus) {
      await conn.commit();
      return res.json({ message: 'สถานะคำสั่งซื้อเป็นปัจจุบันแล้ว' });
    }

    const allowedNext = ALLOWED_TRANSITIONS[currentStatus];
    if (!allowedNext || !allowedNext.has(nextStatus)) {
      await conn.rollback();
      return res.status(422).json({ message: `ไม่สามารถเปลี่ยนสถานะจาก ${currentStatus} เป็น ${nextStatus} ได้` });
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);

    if (nextStatus === 'paid') {
      await conn.query(
        "UPDATE payments SET status = 'approved', note = COALESCE(?, note), reviewed_at = NOW() WHERE order_id = ? AND status = 'submitted'",
        [note, orderId]
      );
    } else if (nextStatus === 'pending_payment' && currentStatus === 'payment_review') {
      // Admin rejected payment slip and returned order to pending_payment for re-upload.
      await conn.query(
        "UPDATE payments SET status = 'rejected', note = COALESCE(?, 'หลักฐานไม่ชัดเจน กรุณาแนบสลิปใหม่'), reviewed_at = NOW() WHERE order_id = ? AND status = 'submitted'",
        [note, orderId]
      );
    } else if (nextStatus === 'cancelled') {
      // Restore stock atomically in deterministic product_id order.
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
      await conn.query(
        "UPDATE payments SET status = 'rejected', note = COALESCE(?, note), reviewed_at = NOW() WHERE order_id = ? AND status = 'submitted'",
        [note, orderId]
      );
    }

    await conn.commit();
    res.json({ message: 'ปรับปรุงสถานะแล้ว' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
