import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../config/db';

const ACCESS_TOKEN_TTL = '2h';
const REFRESH_TOKEN_DAYS = 7;

// ═════════════════════════════════════════════
// Generadores de tokens
// ═════════════════════════════════════════════
function generateAccessToken(usuario: { codigo_usuario: string; nombre: string; rol: string }) {
  return jwt.sign(
    { sub: usuario.codigo_usuario, nombre: usuario.nombre, rol: usuario.rol },
    process.env.JWT_SECRET!,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex');
}

async function persistRefreshToken(usuarioId: string): Promise<string> {
  const token = generateRefreshToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

  await prisma.refreshToken.create({
    data: { token, usuarioId, expiresAt },
  });

  return token;
}

// ═════════════════════════════════════════════
// Login
// ═════════════════════════════════════════════
export const login = async (codigo_usuario: string, clave_usuario: string) => {
  const usuario = await prisma.usuario.findUnique({
    where: { codigo_usuario },
  });
  if (!usuario) throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });

  const valid = await bcrypt.compare(clave_usuario, usuario.clave_usuario);
  if (!valid) throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });

  const accessToken = generateAccessToken(usuario);
  const refreshToken = await persistRefreshToken(usuario.codigo_usuario);

  await prisma.auditLog.create({
    data: {
      actorId: usuario.codigo_usuario,
      action: 'LOGIN',
      resource: 'Usuario',
      targetId: usuario.codigo_usuario,
    },
  });

  return {
    accessToken,
    refreshToken,
    usuario: {
      codigo_usuario: usuario.codigo_usuario,
      nombre: usuario.nombre,
      rol: usuario.rol,
    },
  };
};

// ═════════════════════════════════════════════
// Refresh (rotación de tokens)
// ═════════════════════════════════════════════
export const refresh = async (refreshToken: string) => {
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw Object.assign(new Error('Refresh token requerido'), { status: 400 });
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { usuario: true },
  });

  if (!stored) {
    throw Object.assign(new Error('Refresh token inválido'), { status: 401 });
  }

  if (stored.expiresAt < new Date()) {
    // Token expirado → eliminarlo y devolver 401
    await prisma.refreshToken.delete({ where: { id: stored.id } }).catch(() => {});
    throw Object.assign(new Error('Refresh token expirado'), { status: 401 });
  }

  // Rotación: eliminar el token usado y crear uno nuevo
  await prisma.refreshToken.delete({ where: { id: stored.id } }).catch(() => {});

  const newAccessToken = generateAccessToken(stored.usuario);
  const newRefreshToken = await persistRefreshToken(stored.usuario.codigo_usuario);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

// ═════════════════════════════════════════════
// Logout (revoca el refresh token)
// ═════════════════════════════════════════════
export const logout = async (refreshToken: string | undefined) => {
  if (refreshToken) {
    await prisma.refreshToken
      .deleteMany({ where: { token: refreshToken } })
      .catch(() => {});
  }
};

// ═════════════════════════════════════════════
// Revocar TODOS los tokens de un usuario
// (útil si se cambia contraseña o rol)
// ═════════════════════════════════════════════
export const revokeAllUserTokens = async (usuarioId: string) => {
  await prisma.refreshToken
    .deleteMany({ where: { usuarioId } })
    .catch(() => {});
};

// ═════════════════════════════════════════════
// Register
// ═════════════════════════════════════════════
export const register = async (data: {
  codigo_usuario: string;
  nombre: string;
  clave_usuario: string;
  rol?: 'ADMIN' | 'VENDEDOR' | 'AUDITOR';
}) => {
  const hash = await bcrypt.hash(data.clave_usuario, 10);
  return prisma.usuario.create({
    data: {
      codigo_usuario: data.codigo_usuario,
      nombre: data.nombre,
      clave_usuario: hash,
      rol: data.rol || 'VENDEDOR',
    },
    select: { codigo_usuario: true, nombre: true, rol: true },
  });
};