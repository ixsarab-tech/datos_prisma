import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';

export const login = async (codigo_usuario: string, clave_usuario: string) => {
  const usuario = await prisma.usuario.findUnique({
    where: { codigo_usuario },
  });
  if (!usuario) throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });

  const valid = await bcrypt.compare(clave_usuario, usuario.clave_usuario);
  if (!valid) throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });

  const token = jwt.sign(
    { sub: usuario.codigo_usuario, nombre: usuario.nombre, rol: usuario.rol },
    process.env.JWT_SECRET!,
    { expiresIn: '8h' }
  );

  await prisma.auditLog.create({
    data: {
      actorId: usuario.codigo_usuario,
      action: 'LOGIN',
      resource: 'Usuario',
      targetId: usuario.codigo_usuario,
    },
  });

  return {
    token,
    usuario: {
      codigo_usuario: usuario.codigo_usuario,
      nombre: usuario.nombre,
      rol: usuario.rol,
    },
  };
};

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