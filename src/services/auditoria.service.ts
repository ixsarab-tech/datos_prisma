import { prisma } from '../config/db';

export interface FiltrosAuditoria {
  action?: string;
  resource?: string;
  actorId?: string;
  desde?: Date;
  hasta?: Date;
  page?: number;
  limit?: number;
}

export const listarAuditoria = async (filtros: FiltrosAuditoria) => {
  const page = Math.max(1, filtros.page || 1);
  const limit = Math.min(100, Math.max(1, filtros.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = {};

  if (filtros.action)   where.action   = filtros.action;
  if (filtros.resource) where.resource = filtros.resource;
  if (filtros.actorId)  where.actorId  = filtros.actorId;

  if (filtros.desde || filtros.hasta) {
    where.createdAt = {};
    if (filtros.desde) where.createdAt.gte = filtros.desde;
    if (filtros.hasta) where.createdAt.lte = filtros.hasta;
  }

  const [total, registros] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    data: registros,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const obtenerAccionesDisponibles = async () => {
  const acciones = await prisma.auditLog.findMany({
    select: { action: true },
    distinct: ['action'],
    orderBy: { action: 'asc' },
  });
  return acciones.map(a => a.action);
};

export const obtenerRecursosDisponibles = async () => {
  const recursos = await prisma.auditLog.findMany({
    select: { resource: true },
    distinct: ['resource'],
    orderBy: { resource: 'asc' },
  });
  return recursos.map(r => r.resource);
};