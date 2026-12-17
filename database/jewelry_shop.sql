CREATE DATABASE IF NOT EXISTS jewelry_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jewelry_shop;

SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS cart_items;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS=1;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE products (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id BIGINT UNSIGNED NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  image_path VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_products_active (is_active),
  INDEX idx_products_category (category_id)
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cart_user_product (user_id, product_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(40) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  shipping_address TEXT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending_payment','payment_review','paid','shipping','completed','cancelled') NOT NULL DEFAULT 'pending_payment',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NULL,
  product_name VARCHAR(180) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  method ENUM('bank_transfer') NOT NULL DEFAULT 'bank_transfer',
  slip_path VARCHAR(255) NULL,
  status ENUM('submitted','approved','rejected') NOT NULL DEFAULT 'submitted',
  note VARCHAR(255) NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO categories(id,name,description) VALUES
(1,'สร้อยคอ','สร้อยคอทองคำ โรสโกลด์ และจี้ประดับอัญมณี'),
(2,'แหวน','แหวนเพชร แหวนพลอยแท้ และแหวนแฟชั่นมินิมอล'),
(3,'ต่างหู','ต่างหูมุก ต่างหูห่วง และต่างหูสตั๊ดเพชร'),
(4,'กำไล & สร้อยข้อมือ','กำไลข้อมือและสร้อยข้อมือเทนนิสสุดหรู'),
(5,'จี้ & เซ็ตของขวัญ','จี้อัญมณี เข็มกลัด และเซ็ตเครื่องประดับเข้าชุด');

INSERT INTO products(id,category_id,name,description,price,stock,image_path) VALUES
(1,1,'สร้อยคอมินิมอล','สร้อยคอทองคำ 18K ประดับจี้เพชรเม็ดเดี่ยว ดีไซน์เรียบหรู สวมใส่ได้ทุกวัน',1290.00,24,'uploads/products/prod-01.jpg'),
(2,2,'แหวนแฟชั่น','แหวนโรสโกลด์ 18K ประดับเพชรเม็ดเดี่ยวเจียระไนเหลี่ยมเกสร เปล่งประกายทุกมุมมอง',1190.00,30,'uploads/products/prod-02.jpg'),
(3,3,'ต่างหูมุก','ต่างหูห่วงทองคำ 18K ห้อยไข่มุกน้ำจืดทรงหยดน้ำ สวยสุภาพและสง่างาม',990.00,25,'uploads/products/prod-03.jpg'),
(4,4,'กำไลเรียบหรู','กำไลข้อมือทองคำ 18K แบบบานพับ ประดับคริสตัลพาเว่เรียบหรู',1590.00,15,'uploads/products/prod-04.jpg'),
(5,1,'สร้อยคอไข่มุกน้ำจืด Barocco','สร้อยคอโซ่ทองคำประดับไข่มุกน้ำจืดแท้ทรงบารอก เรียงจังหวะอย่างอ่อนช้อย',1690.00,18,'uploads/products/prod-05.jpg'),
(6,1,'สร้อยคอหัวใจทองคำชมพู','สร้อยคอโรสโกลด์ 18K พร้อมจี้หัวใจทรงอิ่มเงางาม สไตล์โรแมนติก',1490.00,22,'uploads/products/prod-06.jpg'),
(7,1,'สร้อยคอโซ่ก้างปลา Herringbone','สร้อยคอโชกเกอร์ลายก้างปลาแบนเงาวาว 18K สวมใส่รับแนวไหปลาร้าอย่างหรูหรา',1890.00,15,'uploads/products/prod-07.jpg'),
(8,1,'สร้อยคอจี้มรกตทรงเหลี่ยม','สร้อยคอทองคำประดับมรกตสีเขียวสดเจียระไนทรงสี่เหลี่ยมผืนผ้า พร้อมหนามเตย 4 มุม',2890.00,12,'uploads/products/prod-08.jpg'),
(9,1,'สร้อยคอล็อกเกตวินเทจสลักลาย','สร้อยคอจี้ล็อกเกตทรงรีแกะสลักลวดลายพฤกษศาสตร์สไตล์วินเทจ เปิดใส่ภาพได้',2190.00,14,'uploads/products/prod-09.jpg'),
(10,1,'สร้อยคออินฟินิตี้ประดับเพชร','สร้อยคอทองคำประดับสัญลักษณ์อินฟินิตี้ฝังเพชรสังเคราะห์ไมโครพาเว่',1590.00,20,'uploads/products/prod-10.jpg'),
(11,1,'สร้อยคอจี้พระจันทร์เสี้ยว','สร้อยคอทองคำขาวประดับจี้พระจันทร์เสี้ยวและดาวระยิบระยับ',1390.00,25,'uploads/products/prod-11.jpg'),
(12,1,'สร้อยคอจี้แซฟไฟร์ล้อมเพชร','สร้อยคอไพลินสีน้ำเงินเข้มล้อมกรอบเพชรเม็ดเล็ก สง่างามเหนือกาลเวลา',3290.00,10,'uploads/products/prod-12.jpg'),
(13,1,'สร้อยคอล่าเรียตตัววายไข่มุก','สร้อยคอทรงตัววายสายโซ่ระย้าปลายจี้ไข่มุก เหมาะกับชุดราตรีและคอวี',1750.00,16,'uploads/products/prod-13.jpg'),
(14,2,'แหวนเพชรรอบวง Eternity','แหวนทองคำขาวฝังเพชรสังเคราะห์รอบวง สื่อถึงความรักอันเป็นนิรันดร์',2490.00,18,'uploads/products/prod-14.jpg'),
(15,2,'แหวนอะความารีนทรงหยดน้ำ','แหวนพลอยอะความารีนสีฟ้าใสล้อมกรอบเพชร บนตัวเรือนทองคำขาว',2790.00,12,'uploads/products/prod-15.jpg'),
(16,2,'แหวนเกลียวเชือกมินิมอล','แหวนทองคำ 18K ดีไซน์เกลียวเชือก ใส่ซ้อนหลายวงหรือใส่เดี่ยวก็ดูดี',890.00,35,'uploads/products/prod-16.jpg'),
(17,2,'แหวนมอร์แกไนต์สีชมพูพีช','แหวนโรสโกลด์ประดับพลอยมอร์แกไนต์ทรงรี ก้านแหวนฝังเพชรละเอียด',2990.00,11,'uploads/products/prod-17.jpg'),
(18,2,'แหวนซิกเน็ตทรงรีขัดด้าน','แหวนทองคำทรงซิกเน็ตหน้าเรียบขัดซาติน สไตล์คลาสสิกยูนิเซ็กซ์',1650.00,20,'uploads/products/prod-18.jpg'),
(19,2,'แหวนผีเสื้อประดับคริสตัล','แหวนดีไซน์ผีเสื้อประดับเพชรไมโครพาเว่ หวานละมุนและโดดเด่น',1090.00,28,'uploads/products/prod-19.jpg'),
(20,2,'แหวนทับทิมสยามบ่าข้างเพชร','แหวนทองคำประดับทับทิมสีแดงสดเจียระไนเหลี่ยมมรกต พร้อมเพชรทรงบาแกตต์',3690.00,9,'uploads/products/prod-20.jpg'),
(21,2,'แหวนเปิดปลายไข่มุกคู่','แหวนปลายเปิดปรับขนาดได้ ประดับไข่มุกแท้สองเม็ดต่างขนาดอย่างสมดุล',1250.00,22,'uploads/products/prod-21.jpg'),
(22,2,'แหวนมงกุฎเจ้าหญิง Tiara','แหวนทองคำขาวดีไซน์มงกุฎประดับเพชรละเอียด เหมาะสำหรับสวมซ้อนกับแหวนเดี่ยว',1450.00,24,'uploads/products/prod-22.jpg'),
(23,3,'ต่างหูห่วงทรงครัวซองต์','ต่างหูห่วงทองคำทรงอวบนูนมีลวดลายเกลียว น้ำหนักเบา ใส่สบายตลอดวัน',1150.00,26,'uploads/products/prod-23.jpg'),
(24,3,'ต่างหูเพชรเม็ดเดี่ยว Solitaire','ต่างหูสตั๊ดเพชรสังเคราะห์คัตติ้งหัวใจและลูกศร ตัวเรือนหนามเตย 4 ขา',1390.00,32,'uploads/products/prod-24.jpg'),
(25,3,'ต่างหูระย้าสายโซ่ดาว','ต่างหูร้อยสายโซ่ยาวพร้อมจี้ดาวทองคำ พลิ้วไหวรับกับรูปหน้า',890.00,24,'uploads/products/prod-25.jpg'),
(26,3,'ต่างหูห่วงเล็กโรสโกลด์พาเว่','ต่างหูฮักกี้โรสโกลด์ฝังเพชรแถวหน้า สวมใส่ติดหูได้ทุกโอกาส',1290.00,20,'uploads/products/prod-26.jpg'),
(27,3,'ต่างหูพลอยอเมทิสต์ทรงหยดน้ำ','ต่างหูเงินแท้ชุบทองคำขาวประดับอเมทิสต์สีม่วงหรูหรา',1690.00,15,'uploads/products/prod-27.jpg'),
(28,3,'ต่างหูทรงกลีบดอกไม้ซาติน','ต่างหูทองคำรูปกลีบดอกไม้ผิวซาติน พร้อมเกสรไข่มุกกลางดอก',1050.00,21,'uploads/products/prod-28.jpg'),
(29,3,'ต่างหูเอียร์คัฟแบบหนีบมินิมอล','เอียร์คัฟคู่สองดีไซน์ ไม่ต้องเจาะหู ใส่ซ้อนขอบใบหูเพิ่มมิติ',690.00,30,'uploads/products/prod-29.jpg'),
(30,3,'ต่างหูมรกตระย้าประดับเพชร','ต่างหูออกงานประดับมรกตเจียระไนทรงหยดน้ำและระย้าเพชร',2950.00,10,'uploads/products/prod-30.jpg'),
(31,3,'ต่างหูโบว์ริบบิ้นโรสโกลด์','ต่างหูดีไซน์โบว์ผูกริบบิ้น ฝังคริสตัลละเอียด สไตล์เฟมินีน',950.00,27,'uploads/products/prod-31.jpg'),
(32,4,'สร้อยข้อมือเทนนิสเพชร','สร้อยข้อมือเทนนิสทองคำขาวเรียงเพชรสังเคราะห์เต็มเส้น เปล่งประกายรอบข้อมือ',2690.00,14,'uploads/products/prod-32.jpg'),
(33,4,'สร้อยข้อมือไข่มุกน้ำจืดคลาสสิก','สร้อยข้อมือร้อยไข่มุกน้ำจืดคัดเกรดเงางาม พร้อมตะขอตัวเรือนทองคำ',1490.00,19,'uploads/products/prod-33.jpg'),
(34,4,'กำไลตะปูโมเดิร์น 18K','กำไลข้อมือดีไซน์เส้นโค้งทรงร่วมสมัย ผิวเงาเรียบหรู สวมใส่ง่าย',1850.00,17,'uploads/products/prod-34.jpg'),
(35,4,'สร้อยข้อมือโซ่เปเปอร์คลิป','สร้อยข้อมือโซ่ข้อใหญ่สไตล์มินิมอล ใส่เดี่ยวหรือห้อยชาร์มได้',1190.00,25,'uploads/products/prod-35.jpg'),
(36,4,'กำไลเปิดปลายโอนิกซ์ดำ','กำไลข้อมือทองคำปลายเปิดประดับพลอยโอนิกซ์สีดำตัดขอบทอง',1690.00,16,'uploads/products/prod-36.jpg'),
(37,4,'สร้อยข้อมือโคลเวอร์สี่แฉก','สร้อยข้อมือจี้ใบโคลเวอร์สี่แฉกฝังเปลือกหอยมุก สื่อถึงความโชคดี',1350.00,23,'uploads/products/prod-37.jpg'),
(38,4,'กำไลเกลียวบิดโรสโกลด์','กำไลข้อมือโรสโกลด์ลายเกลียวเชือกแบบโปร่งเบา สะท้อนแสงสวย',1390.00,20,'uploads/products/prod-38.jpg'),
(39,4,'สร้อยข้อมือโซ่คู่ประดับซิทริน','สร้อยข้อมือโซ่สองชั้นประดับพลอยซิทรินสีเหลืองอำพัน',1550.00,18,'uploads/products/prod-39.jpg'),
(40,4,'กำไลข้อมือคัฟหน้าเรียบซาติน','กำไลหน้ากว้างแบบเปิด ขอบมนขัดด้านซาติน สไตล์โมเดิร์นลักชัวรี',1790.00,15,'uploads/products/prod-40.jpg'),
(41,5,'เซ็ตไข่มุก Bridal Aurora','เซ็ตสร้อยคอและต่างหูไข่มุกน้ำจืดประดับเพชร สำหรับเจ้าสาวและงานสำคัญ',3490.00,10,'uploads/products/prod-41.jpg'),
(42,5,'จี้เข็มทิศนำทาง North Star','จี้เหรียญทองคำแกะสลักลายดาวเหนือประดับเพชรเม็ดกลาง (ไม่รวมสร้อย)',1190.00,22,'uploads/products/prod-42.jpg'),
(43,5,'เซ็ตสร้อยและแหวนโรสโกลด์','ชุดเครื่องประดับโรสโกลด์จี้กลมล้อมเพชรพร้อมแหวนเข้าชุดในกล่องกำมะหยี่',2890.00,14,'uploads/products/prod-43.jpg'),
(44,5,'จี้อักษรย่อประดับมุก','จี้เหรียญวงกลมขอบบิดเกลียวประดับไข่มุกและคริสตัล ดีไซน์คลาสสิก',990.00,28,'uploads/products/prod-44.jpg'),
(45,5,'เซ็ตมรกต Royal Emerald','เซ็ตเครื่องประดับมรกต 3 ชิ้น (สร้อยคอ ต่างหู แหวน) สุดหรูหรา',4990.00,8,'uploads/products/prod-45.jpg'),
(46,5,'เข็มกลัดช่อดอกไม้ไข่มุก','เข็มกลัดติดอกทรงช่อดอกไม้ทองคำประดับไข่มุกและคริสตัล',1450.00,16,'uploads/products/prod-46.jpg'),
(47,5,'จี้โทแพซสีฟ้า Sky Blue','จี้พลอยบลูโทแพซเจียระไนทรงหมอนสีฟ้าสดใสในกรอบทองคำขาว',1690.00,15,'uploads/products/prod-47.jpg'),
(48,5,'เซ็ตของขวัญ Love Knot','เซ็ตสร้อยคอและต่างหูลายปมรักทองคำ สื่อความหมายดีเหมาะเป็นของขวัญ',2290.00,19,'uploads/products/prod-48.jpg'),
(49,5,'ปิ่นปักผมมุกประดับคริสตัล','เครื่องประดับผมโทนทองแชมเปญประดับไข่มุกและกิ่งคริสตัล',1290.00,20,'uploads/products/prod-49.jpg'),
(50,5,'เซ็ตเครื่องประดับทัวร์มาลีนชมพู','เซ็ตสร้อยคอและต่างหูพลอยทัวร์มาลีนสีชมพู พร้อมกล่องของขวัญลิมิเต็ด',3890.00,9,'uploads/products/prod-50.jpg');

-- รหัสผ่าน Admin123! (bcrypt; hash generated for this project)
INSERT INTO users(full_name,email,phone,password_hash,role)
VALUES ('ผู้ดูแลระบบ','admin@jewelry.local','0800000000',
'$2y$12$pOkvAwqSmxqdfWFN5.qnzujlraxJS2Ubj37wCNFSHONJG7AGR0m5q','admin');
