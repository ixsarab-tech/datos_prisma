-- ═══════════════════════════════════════════════════════════
-- Inicialización de la base de datos inven_prisma
-- Se ejecuta automáticamente al crear el contenedor MySQL
-- ═══════════════════════════════════════════════════════════

USE inven_prisma;

-- ─── Tabla usuario ───
CREATE TABLE IF NOT EXISTS usuario (
  codigo_usuario VARCHAR(10) NOT NULL,
  nombre         VARCHAR(80) NOT NULL,
  clave_usuario  VARCHAR(120) NOT NULL,
  rol            ENUM('ADMIN','VENDEDOR','AUDITOR') NOT NULL DEFAULT 'VENDEDOR',
  createdAt      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (codigo_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tabla productos ───
CREATE TABLE IF NOT EXISTS productos (
  codigo           VARCHAR(10)    NOT NULL,
  nombre_producto  VARCHAR(80)    NOT NULL,
  cantidad_inicial INT            NOT NULL DEFAULT 0,
  entrada_producto INT            NOT NULL DEFAULT 0,
  salida_producto  INT            NOT NULL DEFAULT 0,
  inven_actual     INT            NOT NULL DEFAULT 0,
  precio_unitario  DECIMAL(12,2)  NOT NULL,
  fecha            DATE           NOT NULL,
  PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tabla entradas ───
CREATE TABLE IF NOT EXISTS entradas (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tabla salidas ───
CREATE TABLE IF NOT EXISTS salidas (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tabla audit_log ───
CREATE TABLE IF NOT EXISTS audit_log (
  id        VARCHAR(191) NOT NULL,
  actorId   VARCHAR(10) NULL,
  action    VARCHAR(50) NOT NULL,
  resource  VARCHAR(50) NOT NULL,
  targetId  VARCHAR(50) NULL,
  oldValues JSON NULL,
  newValues JSON NULL,
  ip        VARCHAR(45) NULL,
  userAgent VARCHAR(255) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY audit_actor_idx  (actorId),
  KEY audit_action_idx (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tabla refresh_tokens ───
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id        VARCHAR(191) NOT NULL,
  token     VARCHAR(191) NOT NULL,
  usuarioId VARCHAR(10) NOT NULL,
  expiresAt DATETIME(3) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY refresh_tokens_token_key (token),
  KEY refresh_tokens_usuario_idx (usuarioId),
  CONSTRAINT refresh_tokens_usuario_fk FOREIGN KEY (usuarioId) REFERENCES usuario(codigo_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ═══════════════════════════════════════════════════════════
-- SEED DATA
-- ═══════════════════════════════════════════════════════════

-- 5 USUARIOS (contraseña: Admin123!)
INSERT INTO usuario (codigo_usuario, nombre, clave_usuario, rol) VALUES
('USER000001', 'Administrador General',   '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO', 'ADMIN'),
('USER000002', 'Vendedor Principal',      '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO', 'VENDEDOR'),
('USER000003', 'Vendedor Secundario',     '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO', 'VENDEDOR'),
('USER000004', 'Bodeguero de Inventario', '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO', 'AUDITOR'),
('USER000005', 'Auditor de Sistemas',     '$2b$10$h1F4zEXvBHgyNKtf6o6I9urB6P9ALIQmTE8nCOb6CgluB19ON87gO', 'ADMIN');

-- 20 PRODUCTOS (todos con cantidad_inicial=0, stock vendrá de las entradas)
INSERT INTO productos (codigo, nombre_producto, cantidad_inicial, entrada_producto, salida_producto, inven_actual, precio_unitario, fecha) VALUES
('PROD000001', 'Laptop HP ProBook',      0, 0, 0, 0, 1500.00, '2025-12-01'),
('PROD000002', 'Mouse Logitech M170',   0, 0, 0, 0,   25.50, '2025-12-01'),
('PROD000003', 'Teclado Mecánico',      0, 0, 0, 0,   45.00, '2025-12-01'),
('PROD000004', 'Monitor 24 Pulgadas',   0, 0, 0, 0,  250.00, '2025-12-01'),
('PROD000005', 'Disco SSD 1TB',         0, 0, 0, 0,  120.00, '2025-12-01'),
('PROD000006', 'Memoria RAM 16GB',      0, 0, 0, 0,   85.00, '2025-12-01'),
('PROD000007', 'Webcam HD 1080p',       0, 0, 0, 0,   60.00, '2025-12-01'),
('PROD000008', 'Auriculares Sony',      0, 0, 0, 0,   95.00, '2025-12-01'),
('PROD000009', 'Impresora Láser',       0, 0, 0, 0,  350.00, '2025-12-01'),
('PROD000010', 'Tablet Samsung A9',     0, 0, 0, 0,  400.00, '2025-12-01'),
('PROD000011', 'Resma Papel A4',        0, 0, 0, 0,    4.50, '2025-12-01'),
('PROD000012', 'Bolígrafo Azul',        0, 0, 0, 0,    0.50, '2025-12-01'),
('PROD000013', 'Grapadora Metálica',    0, 0, 0, 0,    8.00, '2025-12-01'),
('PROD000014', 'Perforadora',           0, 0, 0, 0,   12.00, '2025-12-01'),
('PROD000021', 'Martillo de Acero',     0, 0, 0, 0,   18.00, '2025-12-01'),
('PROD000022', 'Destornillador Set',    0, 0, 0, 0,    7.50, '2025-12-01'),
('PROD000031', 'Guantes Seguridad',     0, 0, 0, 0,    5.00, '2025-12-01'),
('PROD000032', 'Casco Protección',      0, 0, 0, 0,   25.00, '2025-12-01'),
('PROD000037', 'Lámpara LED',           0, 0, 0, 0,   12.00, '2025-12-01'),
('PROD000038', 'Cable Eléctrico 10m',   0, 0, 0, 0,    8.50, '2025-12-01');

-- ENTRADAS DE APERTURA (enero 2026)
INSERT INTO entradas (codigo, nombre_producto, cantidad_entrada, precio_unitario, fecha, usuarioCodigo) VALUES
('PROD000001', 'Laptop HP ProBook',      50, 1500.00, '2026-01-15', 'USER000001'),
('PROD000002', 'Mouse Logitech M170',   200,   25.50, '2026-01-16', 'USER000002'),
('PROD000003', 'Teclado Mecánico',      120,   45.00, '2026-01-17', 'USER000002'),
('PROD000004', 'Monitor 24 Pulgadas',    30,  250.00, '2026-01-18', 'USER000001'),
('PROD000005', 'Disco SSD 1TB',          60,  120.00, '2026-01-19', 'USER000004'),
('PROD000006', 'Memoria RAM 16GB',       50,   85.00, '2026-01-20', 'USER000004'),
('PROD000007', 'Webcam HD 1080p',        35,   60.00, '2026-02-02', 'USER000002'),
('PROD000008', 'Auriculares Sony',       60,   95.00, '2026-02-05', 'USER000002'),
('PROD000009', 'Impresora Láser',        12,  350.00, '2026-02-10', 'USER000001'),
('PROD000010', 'Tablet Samsung A9',      25,  400.00, '2026-02-15', 'USER000001'),
('PROD000011', 'Resma Papel A4',        500,    4.50, '2026-03-01', 'USER000004'),
('PROD000012', 'Bolígrafo Azul',       1000,    0.50, '2026-03-03', 'USER000004'),
('PROD000013', 'Grapadora Metálica',    100,    8.00, '2026-03-05', 'USER000002'),
('PROD000014', 'Perforadora',            80,   12.00, '2026-04-01', 'USER000004'),
('PROD000021', 'Martillo de Acero',      60,   18.00, '2026-04-05', 'USER000004'),
('PROD000022', 'Destornillador Set',    150,    7.50, '2026-04-10', 'USER000004'),
('PROD000031', 'Guantes Seguridad',     200,    5.00, '2026-05-02', 'USER000001'),
('PROD000032', 'Casco Protección',       80,   25.00, '2026-05-04', 'USER000001'),
('PROD000037', 'Lámpara LED',           150,   12.00, '2026-06-01', 'USER000002'),
('PROD000038', 'Cable Eléctrico 10m',   250,    8.50, '2026-06-05', 'USER000004');

-- SALIDAS (julio - noviembre 2026)
INSERT INTO salidas (codigo, nombre_producto, cantidad_salida, precio_unitario, fecha, usuarioCodigo) VALUES
('PROD000001', 'Laptop HP ProBook',       5, 1500.00, '2026-07-02', 'USER000002'),
('PROD000002', 'Mouse Logitech M170',    50,   25.50, '2026-07-05', 'USER000002'),
('PROD000003', 'Teclado Mecánico',       20,   45.00, '2026-07-08', 'USER000002'),
('PROD000004', 'Monitor 24 Pulgadas',     5,  250.00, '2026-07-11', 'USER000002'),
('PROD000005', 'Disco SSD 1TB',          10,  120.00, '2026-07-14', 'USER000002'),
('PROD000006', 'Memoria RAM 16GB',       10,   85.00, '2026-07-17', 'USER000002'),
('PROD000007', 'Webcam HD 1080p',         5,   60.00, '2026-08-02', 'USER000002'),
('PROD000008', 'Auriculares Sony',        5,   95.00, '2026-08-05', 'USER000002'),
('PROD000009', 'Impresora Láser',         2,  350.00, '2026-08-09', 'USER000002'),
('PROD000010', 'Tablet Samsung A9',       5,  400.00, '2026-08-13', 'USER000002'),
('PROD000011', 'Resma Papel A4',        100,    4.50, '2026-09-01', 'USER000002'),
('PROD000012', 'Bolígrafo Azul',        200,    0.50, '2026-09-04', 'USER000002'),
('PROD000013', 'Grapadora Metálica',     15,    8.00, '2026-09-07', 'USER000002'),
('PROD000014', 'Perforadora',            10,   12.00, '2026-10-01', 'USER000002'),
('PROD000021', 'Martillo de Acero',      10,   18.00, '2026-10-05', 'USER000002'),
('PROD000022', 'Destornillador Set',     30,    7.50, '2026-10-10', 'USER000002'),
('PROD000031', 'Guantes Seguridad',      20,    5.00, '2026-11-02', 'USER000002'),
('PROD000032', 'Casco Protección',       10,   25.00, '2026-11-05', 'USER000002'),
('PROD000037', 'Lámpara LED',            20,   12.00, '2026-11-08', 'USER000002'),
('PROD000038', 'Cable Eléctrico 10m',    50,    8.50, '2026-11-12', 'USER000002');

-- RECALCULAR AGREGADOS en productos
UPDATE productos p
SET
  p.entrada_producto = COALESCE((SELECT SUM(e.cantidad_entrada) FROM entradas e WHERE e.codigo = p.codigo), 0),
  p.salida_producto  = COALESCE((SELECT SUM(s.cantidad_salida)  FROM salidas  s WHERE s.codigo = p.codigo), 0);

UPDATE productos
SET inven_actual = entrada_producto - salida_producto;

-- AUDITORÍA SEED
INSERT INTO audit_log (id, actorId, action, resource, targetId, ip, userAgent) VALUES
(UUID(), 'USER000001', 'SEED_DATA', 'Sistema', 'inven_prisma', '127.0.0.1', 'Docker-Init');