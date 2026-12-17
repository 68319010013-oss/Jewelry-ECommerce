import { Request, Response } from 'express';
import { query } from '../config/database';
import { escapeLike, parsePositiveInt } from '../utils/http';

const SORT_SQL: Record<string, string> = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
  name: 'p.name ASC, p.id ASC',
  popular: 'p.id ASC'
};

export async function listProducts(req: Request, res: Response) {
  let sql = `SELECT p.id, p.name, p.description, p.price, p.stock, p.image_path, p.category_id, c.name AS category
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = 1`;
  const args: any[] = [];

  if (req.query.q) {
    const q = String(req.query.q).trim().slice(0, 100);
    if (q) {
      const escaped = `%${escapeLike(q)}%`;
      sql += " AND (p.name LIKE ? ESCAPE '\\\\' OR p.description LIKE ? ESCAPE '\\\\' OR c.name LIKE ? ESCAPE '\\\\')";
      args.push(escaped, escaped, escaped);
    }
  }

  if (req.query.category_id !== undefined && req.query.category_id !== '') {
    const categoryId = parsePositiveInt(req.query.category_id);
    if (!categoryId) {
      return res.status(422).json({ message: 'รหัสหมวดหมู่ไม่ถูกต้อง' });
    }
    sql += ' AND p.category_id = ?';
    args.push(categoryId);
  }

  const sortKey = String(req.query.sort || 'popular');
  const orderBy = SORT_SQL[sortKey] || SORT_SQL.popular;
  const limit = parsePositiveInt(req.query.limit, 100) || 100;
  const page = parsePositiveInt(req.query.page, 1000) || 1;
  const offset = (page - 1) * limit;

  sql += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  args.push(limit, offset);

  res.json({ data: await query(sql, args) });
}

export async function productDetail(req: Request, res: Response) {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(422).json({ message: 'รหัสสินค้าไม่ถูกต้อง' });
  }

  const rows: any[] = await query(
    `SELECT p.id, p.name, p.description, p.price, p.stock, p.image_path, p.category_id, c.name AS category
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? AND p.is_active = 1`,
    [id]
  );
  if (!rows.length) {
    return res.status(404).json({ message: 'ไม่พบสินค้า' });
  }
  res.json({ data: rows[0] });
}

export async function categories(_req: Request, res: Response) {
  const rows = await query(
    `SELECT c.id, c.name, c.description, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
     GROUP BY c.id, c.name, c.description
     ORDER BY c.id ASC`
  );
  res.json({ data: rows });
}
