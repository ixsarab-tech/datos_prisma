import bcrypt from 'bcrypt';
import { prisma } from '../config/db';
import { revokeAllUserTokens } from './auth.service';

type Rol = 'ADMIN' | 'VENDEDOR' | 'AUDITOR';

export const listarUsuarios = () =>
  prisma.usuario.findMany({
    select: { codigo_usuario: true, nombre: true, rol: true, createdAt: true },
    orderBy: { codigo_usuario: 'asc' },
  });

export const cambiarRol = async (codigo_usuario: string, rol: 'ADMIN' | 'VENDEDOR' | 'AUDITOR') => {
  const result = await prisma.usuario.update({
    where: { codigo_usuario },
    data: { rol },
    select: { codigo_usuario: true, nombre: true, rol: true },
  });
  // Revocar todas las sesiones activas para forzar re-login
  await revokeAllUserTokens(codigo_usuario);
  return result;
};

export const resetearClave = async (codigo_usuario: string, nuevaClave: string) => {
  const hash = await bcrypt.hash(nuevaClave, 10);
  const result = await prisma.usuario.update({
    where: { codigo_usuario },
    data: { clave_usuario: hash },
    select: { codigo_usuario: true, nombre: true },
  });
  await revokeAllUserTokens(codigo_usuario);
  return result;
};

export const eliminarUsuario = (codigo_usuario: string) =>
  prisma.usuario.delete({ where: { codigo_usuario } });

export const listarLista = () =>
  prisma.usuario.findMany({
    select: { codigo_usuario: true, nombre: true },
    orderBy: { codigo_usuario: 'asc' },
  });