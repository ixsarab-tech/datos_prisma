-- =========================================================
-- Base de datos: inven_prisma
-- Script completo: tablas + datos de prueba
-- =========================================================

CREATE DATABASE IF NOT EXISTS inven_prisma
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inven_prisma;

-- ---------------------------------------------------------
-- 1. TABLA usuario
-- ---------------------------------------------------------
CREATE TABLE usuario (
  codigo_usuario VARCHAR(10) NOT NULL,
  nombre         VARCHAR(80) NOT NULL,
  clave_usuario  VARCHAR(120) NOT NULL,
  createdAt      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (codigo_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 2. TABLA productos
-- ---------------------------------------------------------
CREATE TABLE productos (
  codigo           VARCHAR(10)    NOT NULL,
  nombre_producto  VARCHAR(80)    NOT NULL,
  cantidad_inicial INT            NOT NULL,
  entrada_producto INT            NOT NULL DEFAULT 0,
  salida_producto  INT            NOT NULL DEFAULT 0,
  inven_actual     INT            NOT NULL,
  precio_unitario  DECIMAL(12,2)  NOT NULL,
  fecha            DATE           NOT NULL,
  PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 3. TABLA entradas
-- ---------------------------------------------------------
CREATE TABLE entradas (
  id               INT NOT NULL AUTO_INCREMENT,
  codigo           VARCHAR(10)   NOT NULL,
  nombre_producto  VARCHAR(80)   NOT NULL,
  cantidad_entrada INT           NOT NULL,
  precio_unitario  DECIMAL(12,2) NOT NULL,
  fecha            DATE          NOT NULL,
  usuarioCodigo    VARCHAR(10)   NULL,
  PRIMARY KEY (id),
  KEY entradas_codigo_idx  (codigo),
  KEY entradas_usuario_idx (usuarioCodigo),
  CONSTRAINT entradas_codigo_fk  FOREIGN KEY (codigo)        REFERENCES productos(codigo)        ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT entradas_usuario_fk FOREIGN KEY (usuarioCodigo) REFERENCES usuario(codigo_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 4. TABLA salidas
-- ---------------------------------------------------------
CREATE TABLE salidas (
  id              INT NOT NULL AUTO_INCREMENT,
  codigo          VARCHAR(10)   NOT NULL,
  nombre_producto VARCHAR(80)   NOT NULL,
  cantidad_salida INT           NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  fecha           DATE          NOT NULL,
  usuarioCodigo   VARCHAR(10)   NULL,
  PRIMARY KEY (id),
  KEY salidas_codigo_idx  (codigo),
  KEY salidas_usuario_idx (usuarioCodigo),
  CONSTRAINT salidas_codigo_fk  FOREIGN KEY (codigo)        REFERENCES productos(codigo)        ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT salidas_usuario_fk FOREIGN KEY (usuarioCodigo) REFERENCES usuario(codigo_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 5. TABLA audit_log
-- ---------------------------------------------------------
CREATE TABLE audit_log (
  id        VARCHAR(36) NOT NULL,
  actorId   VARCHAR(10) NULL,
  action    VARCHAR(50) NOT NULL,
  resource  VARCHAR(50) NOT NULL,
  targetId  VARCHAR(50) NULL,
  oldValues JSON        NULL,
  newValues JSON        NULL,
  ip        VARCHAR(45) NULL,
  userAgent VARCHAR(255) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY audit_actor_idx  (actorId),
  KEY audit_action_idx (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 6. TABLA refresh_tokens
-- ---------------------------------------------------------
CREATE TABLE refresh_tokens (
  id        VARCHAR(36)  NOT NULL,
  token     VARCHAR(191) NOT NULL,
  usuarioId VARCHAR(10)  NOT NULL,
  expiresAt DATETIME(3)  NOT NULL,
  createdAt DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY refresh_tokens_token_key (token),
  KEY refresh_tokens_usuario_idx (usuarioId),
  CONSTRAINT refresh_tokens_usuario_fk FOREIGN KEY (usuarioId) REFERENCES usuario(codigo_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================================================
-- DATOS DE PRUEBA
-- Contraseña para todos los usuarios: Admin123!
-- =========================================================

-- 5 USUARIOS (reemplaza TU_HASH_BCRYPT por el valor generado)
INSERT INTO usuario (codigo_usuario, nombre, clave_usuario) VALUES
('USER000001', 'Administrador General',   '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO'),
('USER000002', 'Vendedor Principal',      '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO'),
('USER000003', 'Vendedor Secundario',     '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO'),
('USER000004', 'Bodeguero de Inventario', '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO'),
('USER000005', 'Auditor de Sistemas',     '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO');

-- 40 PRODUCTOS (con agregados ya calculados y consistentes)
INSERT INTO productos
(codigo, nombre_producto, cantidad_inicial, entrada_producto, salida_producto, inven_actual, precio_unitario, fecha) VALUES
('PROD000001','Laptop HP ProBook',     50,  20,  5,  65,  1500.00,'2025-12-01'),
('PROD000002','Mouse Logitech M170',  200, 100, 50, 250,    25.50,'2025-12-01'),
('PROD000003','Teclado Mecánico',     150,  50, 20, 180,    45.00,'2025-12-01'),
('PROD000004','Monitor 24 Pulgadas',   30,  10,  3,  37,   250.00,'2025-12-01'),
('PROD000005','Disco SSD 1TB',         80,  30, 10, 100,   120.00,'2025-12-01'),
('PROD000006','Memoria RAM 16GB',      60,  20,  8,  72,    85.00,'2025-12-01'),
('PROD000007','Webcam HD 1080p',       40,  15,  5,  50,    60.00,'2025-12-01'),
('PROD000008','Auriculares Sony',      70,  25, 12,  83,    95.00,'2025-12-01'),
('PROD000009','Impresora Láser',       15,   5,  2,  18,   350.00,'2025-12-01'),
('PROD000010','Tablet Samsung A9',     25,   8,  4,  29,   400.00,'2025-12-01'),
('PROD000011','Resma Papel A4',       500, 200, 80, 620,     4.50,'2025-12-01'),
('PROD000012','Bolígrafo Azul',      1000, 500,200,1300,     0.50,'2025-12-01'),
('PROD000013','Grapadora Metálica',   100,  40, 15, 125,     8.00,'2025-12-01'),
('PROD000014','Perforadora',           80,   0,  0,  80,    12.00,'2025-12-01'),
('PROD000015','Carpetas Legajo',      300,   0,  0, 300,     2.00,'2025-12-01'),
('PROD000016','Tijeras de Acero',     120,   0,  0, 120,     6.50,'2025-12-01'),
('PROD000017','Regla 30cm',           250,   0,  0, 250,     1.20,'2025-12-01'),
('PROD000018','Marcador Negro',       400,   0,  0, 400,     1.50,'2025-12-01'),
('PROD000019','Cinta Adhesiva',       500,   0,  0, 500,     0.80,'2025-12-01'),
('PROD000020','Agenda 2026',           90,   0,  0,  90,    15.00,'2025-12-01'),
('PROD000021','Martillo de Acero',     60,  20,  8,  72,    18.00,'2025-12-01'),
('PROD000022','Destornillador Set',   150,  60, 25, 185,     7.50,'2025-12-01'),
('PROD000023','Taladro Eléctrico',     25,   0,  0,  25,    85.00,'2025-12-01'),
('PROD000024','Llave Inglesa',         80,   0,  0,  80,    22.00,'2025-12-01'),
('PROD000025','Cinta Métrica 5m',     120,   0,  0, 120,     9.00,'2025-12-01'),
('PROD000026','Alicate Universal',    100,   0,  0, 100,    14.00,'2025-12-01'),
('PROD000027','Sierra Manual',         45,   0,  0,  45,    25.00,'2025-12-01'),
('PROD000028','Nivel de Burbuja',      35,   0,  0,  35,    30.00,'2025-12-01'),
('PROD000029','Metro Láser',           20,   0,  0,  20,    75.00,'2025-12-01'),
('PROD000030','Caja Herramientas',     55,   0,  0,  55,    40.00,'2025-12-01'),
('PROD000031','Guantes Seguridad',    200, 100, 40, 260,     5.00,'2025-12-01'),
('PROD000032','Casco Protección',      80,  40, 15, 105,    25.00,'2025-12-01'),
('PROD000033','Botas Seguridad',       60,  30, 10,  80,    65.00,'2025-12-01'),
('PROD000034','Chaleco Reflectivo',   100,   0,  0, 100,    18.00,'2025-12-01'),
('PROD000035','Extintor 5kg',          40,   0,  0,  40,    55.00,'2025-12-01'),
('PROD000036','Botiquín Primeros Aux', 30,   0,  0,  30,    35.00,'2025-12-01'),
('PROD000037','Lámpara LED',          150,  50, 20, 180,    12.00,'2025-12-01'),
('PROD000038','Cable Eléctrico 10m',  200,  80, 30, 250,     8.50,'2025-12-01'),
('PROD000039','Multímetro Digital',    25,   0,  0,  25,    60.00,'2025-12-01'),
('PROD000040','Cautín Eléctrico',      70,   0,  0,  70,    15.00,'2025-12-01');

-- 20 ENTRADAS
INSERT INTO entradas (codigo, nombre_producto, cantidad_entrada, precio_unitario, fecha, usuarioCodigo) VALUES
('PROD000001','Laptop HP ProBook',     20, 1500.00,'2026-01-15','USER000001'),
('PROD000002','Mouse Logitech M170',  100,   25.50,'2026-01-16','USER000002'),
('PROD000003','Teclado Mecánico',      50,   45.00,'2026-01-17','USER000002'),
('PROD000004','Monitor 24 Pulgadas',   10,  250.00,'2026-01-18','USER000001'),
('PROD000005','Disco SSD 1TB',         30,  120.00,'2026-01-19','USER000004'),
('PROD000006','Memoria RAM 16GB',      20,   85.00,'2026-01-20','USER000004'),
('PROD000007','Webcam HD 1080p',       15,   60.00,'2026-02-02','USER000002'),
('PROD000008','Auriculares Sony',      25,   95.00,'2026-02-05','USER000002'),
('PROD000009','Impresora Láser',        5,  350.00,'2026-02-10','USER000001'),
('PROD000010','Tablet Samsung A9',      8,  400.00,'2026-02-15','USER000001'),
('PROD000011','Resma Papel A4',       200,    4.50,'2026-03-01','USER000004'),
('PROD000012','Bolígrafo Azul',       500,    0.50,'2026-03-03','USER000004'),
('PROD000013','Grapadora Metálica',    40,    8.00,'2026-03-05','USER000002'),
('PROD000021','Martillo de Acero',     20,   18.00,'2026-04-01','USER000004'),
('PROD000022','Destornillador Set',    60,    7.50,'2026-04-05','USER000004'),
('PROD000031','Guantes Seguridad',    100,    5.00,'2026-05-02','USER000001'),
('PROD000032','Casco Protección',      40,   25.00,'2026-05-04','USER000001'),
('PROD000033','Botas Seguridad',       30,   65.00,'2026-05-06','USER000004'),
('PROD000037','Lámpara LED',           50,   12.00,'2026-06-01','USER000002'),
('PROD000038','Cable Eléctrico 10m',   80,    8.50,'2026-06-05','USER000004');

-- 20 SALIDAS
INSERT INTO salidas (codigo, nombre_producto, cantidad_salida, precio_unitario, fecha, usuarioCodigo) VALUES
('PROD000001','Laptop HP ProBook',       5, 1500.00,'2026-07-02','USER000002'),
('PROD000002','Mouse Logitech M170',    50,   25.50,'2026-07-05','USER000002'),
('PROD000003','Teclado Mecánico',       20,   45.00,'2026-07-08','USER000002'),
('PROD000004','Monitor 24 Pulgadas',     3,  250.00,'2026-07-11','USER000002'),
('PROD000005','Disco SSD 1TB',          10,  120.00,'2026-07-14','USER000002'),
('PROD000006','Memoria RAM 16GB',        8,   85.00,'2026-07-17','USER000002'),
('PROD000007','Webcam HD 1080p',         5,   60.00,'2026-08-02','USER000002'),
('PROD000008','Auriculares Sony',       12,   95.00,'2026-08-05','USER000002'),
('PROD000009','Impresora Láser',         2,  350.00,'2026-08-09','USER000002'),
('PROD000010','Tablet Samsung A9',       4,  400.00,'2026-08-13','USER000002'),
('PROD000011','Resma Papel A4',         80,    4.50,'2026-09-01','USER000002'),
('PROD000012','Bolígrafo Azul',        200,    0.50,'2026-09-04','USER000002'),
('PROD000013','Grapadora Metálica',     15,    8.00,'2026-09-07','USER000002'),
('PROD000021','Martillo de Acero',       8,   18.00,'2026-10-01','USER000002'),
('PROD000022','Destornillador Set',     25,    7.50,'2026-10-05','USER000002'),
('PROD000031','Guantes Seguridad',      40,    5.00,'2026-10-10','USER000002'),
('PROD000032','Casco Protección',       15,   25.00,'2026-11-02','USER000002'),
('PROD000033','Botas Seguridad',        10,   65.00,'2026-11-05','USER000002'),
('PROD000037','Lámpara LED',            20,   12.00,'2026-11-08','USER000002'),
('PROD000038','Cable Eléctrico 10m',    30,    8.50,'2026-11-12','USER000002');

-- 3 AUDIT LOGS de ejemplo
INSERT INTO audit_log (id, actorId, action, resource, targetId, ip, userAgent) VALUES
(UUID(), 'USER000001', 'LOGIN',     'Usuario', 'USER000001', '127.0.0.1', 'Setup-Script'),
(UUID(), 'USER000002', 'LOGIN',     'Usuario', 'USER000002', '127.0.0.1', 'Setup-Script'),
(UUID(), 'USER000001', 'SEED_DATA', 'Sistema', 'inven_prisma', '127.0.0.1', 'Setup-Script');