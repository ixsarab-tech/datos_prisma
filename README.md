# 📦 Sistema de Inventario — datos_prisma

Sistema web completo de administración de inventario con roles, auditoría, reportes y dashboard interactivo. Desarrollado para el mercado nicaragüense con moneda local (C$).

[![Node](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-24-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📸 Capturas de pantalla

### 🔐 Login
![Login](docs/capturas/01-login.png)

### 📊 Dashboard con gráficos
![Dashboard modo claro](docs/capturas/02-dashboard-light.png)
![Dashboard modo oscuro](docs/capturas/03-dashboard-dark.png)

### 📦 Inventario
![Inventario](docs/capturas/04-inventario.png)

### 📥 Entradas con filtros
![Entradas](docs/capturas/05-entradas.png)

### 📤 Salidas con validación de stock
![Salidas](docs/capturas/06-salidas.png)

### 📋 Reportes CSV + XLSX
![Reportes](docs/capturas/07-reportes.png)

### 👥 Gestión de usuarios
![Usuarios](docs/capturas/08-usuarios.png)

### 🔍 Auditoría con filtros y diferencias
![Auditoría](docs/capturas/09-auditoria.png)

### 📱 Responsive móvil
![Responsive móvil](docs/capturas/10-responsive.png)

---

## ✨ Características

### 🔐 Autenticación y seguridad
- **JWT** firmado con expiración de 8h
- **bcrypt** con salt 10 para contraseñas
- **Helmet** con CSP estricta
- **Rate limiting** (100 req/15 min)
- **CORS** configurable

### 👥 Sistema de roles (RBAC)
| Rol | Inventario | Entradas/Salidas | Usuarios | Auditoría |
|-----|:----------:|:----------------:|:--------:|:---------:|
| **ADMIN** | CRUD completo | Crear + editar + eliminar | ✅ | ✅ |
| **VENDEDOR** | Solo lectura | Crear | ❌ | ❌ |
| **AUDITOR** | Solo lectura | Solo lectura | ❌ | ❌ |

### 📦 Módulos principales
- **Login** con persistencia en `localStorage`
- **Dashboard** con 3 gráficos (Chart.js) + KPIs + últimos movimientos
- **Inventario** con CRUD completo, búsqueda y paginación (12/pág)
- **Entradas** con filtros avanzados (fecha, producto, usuario)
- **Salidas** con validación de stock en tiempo real
- **Reportes** con exportación CSV y XLSX (ambos con totales)
- **Usuarios** (solo ADMIN) con cambio de rol y reset de contraseña
- **Auditoría** (solo ADMIN) con `oldValues` vs `newValues`

### 🎨 UI/UX
- **Modo oscuro/claro** con persistencia
- **Diseño responsive** (móvil, tablet, desktop)
- **Toasts** para feedback
- **Paginación** en todas las tablas
- **Filtros** en tiempo real

### 🔍 Auditoría
Cada acción registra:
- **Quién** (actor)
- **Qué** (acción + recurso + target)
- **Cuándo** (timestamp)
- **Dónde** (IP + user-agent)
- **Cómo estaba antes** (`oldValues` en UPDATE/DELETE)
- **Cómo quedó** (`newValues`)

Contraseñas **nunca** se almacenan en `audit_log`.

### 📊 Reportes
- **CSV** con separador adaptado al idioma (`;` español, `,` inglés)
- **XLSX** con formato profesional (colores, filas alternadas, totales)
- **Encabezado corporativo** con título, subtítulo y fecha en español
- **Sección TOTALES** para contabilidad

---

## 🛠️ Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| **Frontend** | HTML5 · CSS3 · JavaScript vanilla · Chart.js 4.4 |
| **Backend** | Node.js 22 · Express 5 · TypeScript (strict) |
| **Base de datos** | MySQL 8 · Prisma 7 ORM |
| **Autenticación** | JWT · bcrypt |
| **Validación** | Zod 4 |
| **Seguridad** | Helmet · CORS · express-rate-limit |
| **Logs** | Pino · pino-pretty |
| **Reportes** | ExcelJS |
| **Contenedores** | Docker · docker-compose |
| **Testing** | Pendiente (Vitest + Supertest) |

---

## 🚀 Inicio rápido

### Opción A: Docker (recomendado)

```bash
# 1. Clonar el repo
git clone <url-del-repo> datos_prisma
cd datos_prisma

# 2. Crear .env con secretos
echo JWT_SECRET="tu-secreto-aleatorio-de-64-caracteres" > .env
echo SESSION_SECRET="otro-secreto-aleatorio" >> .env

# 3. Levantar todo
docker-compose up -d --build

# 4. Abrir en el navegador
# http://localhost:3000