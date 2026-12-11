import { prisma } from '../config/db';
import ExcelJS from 'exceljs';

// ═════════════════════════════════════════════
// Reportes base
// ═════════════════════════════════════════════
export const inventarioActual = () =>
  prisma.producto.findMany({
    select: {
      codigo: true,
      nombre_producto: true,
      cantidad_inicial: true,
      entrada_producto: true,
      salida_producto: true,
      inven_actual: true,
      precio_unitario: true,
      fecha: true,
    },
    orderBy: { nombre_producto: 'asc' },
  });

export const movimientosPorFecha = async (desde: Date, hasta: Date) => {
  const [entradas, salidas] = await Promise.all([
    prisma.entrada.findMany({
      where: { fecha: { gte: desde, lte: hasta } },
      orderBy: { fecha: 'asc' },
    }),
    prisma.salida.findMany({
      where: { fecha: { gte: desde, lte: hasta } },
      orderBy: { fecha: 'asc' },
    }),
  ]);
  return { entradas, salidas };
};

export const productosBajoStock = (umbral = 20) =>
  prisma.producto.findMany({
    where: { inven_actual: { lt: umbral } },
    orderBy: { inven_actual: 'asc' },
    select: {
      codigo: true,
      nombre_producto: true,
      inven_actual: true,
    },
  });

// ═════════════════════════════════════════════
// Dashboard: KPIs + gráficos + últimos movimientos
// ═════════════════════════════════════════════
export const getDashboardData = async () => {
  const [productos, entradas, salidas] = await Promise.all([
    prisma.producto.findMany(),
    prisma.entrada.findMany({ orderBy: { fecha: 'desc' } }),
    prisma.salida.findMany({ orderBy: { fecha: 'desc' } }),
  ]);

  const totalProductos    = productos.length;
  const totalUnidades     = productos.reduce((s, p) => s + p.inven_actual, 0);
  const valorInventario   = productos.reduce(
    (s, p) => s + p.inven_actual * Number(p.precio_unitario), 0
  );
  const productosBajo     = productos.filter(p => p.inven_actual > 0 && p.inven_actual < 20).length;
  const productosAgotados = productos.filter(p => p.inven_actual === 0).length;

  const meses: Record<string, { entradas: number; salidas: number }> = {};
  const hoy = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    meses[key] = { entradas: 0, salidas: 0 };
  }

  entradas.forEach((e) => {
    const d = new Date(e.fecha);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (meses[key]) meses[key].entradas += e.cantidad_entrada;
  });
  salidas.forEach((s) => {
    const d = new Date(s.fecha);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (meses[key]) meses[key].salidas += s.cantidad_salida;
  });

  const NOMBRES_MES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const mesesArray = Object.entries(meses).map(([key, val]) => {
    const [y, m] = key.split('-');
    return {
      label: `${NOMBRES_MES[parseInt(m, 10) - 1]} ${y.slice(2)}`,
      entradas: val.entradas,
      salidas: val.salidas,
    };
  });

  const topProductos = [...productos]
    .map(p => ({
      nombre: p.nombre_producto,
      valor: p.inven_actual * Number(p.precio_unitario),
    }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);

  const distribucion = {
    ok:      productos.filter(p => p.inven_actual >= 50).length,
    bajo:    productos.filter(p => p.inven_actual > 0 && p.inven_actual < 50).length,
    agotado: productos.filter(p => p.inven_actual === 0).length,
  };

  const ultimos = [
    ...entradas.slice(0, 5).map(e => ({
      tipo: 'entrada', codigo: e.codigo, producto: e.nombre_producto,
      cantidad: e.cantidad_entrada, fecha: e.fecha,
    })),
    ...salidas.slice(0, 5).map(s => ({
      tipo: 'salida', codigo: s.codigo, producto: s.nombre_producto,
      cantidad: s.cantidad_salida, fecha: s.fecha,
    })),
  ]
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 10);

  return {
    kpis: { totalProductos, totalUnidades, valorInventario, productosBajoStock: productosBajo, productosAgotados },
    meses: mesesArray,
    topProductos,
    distribucion,
    ultimos,
  };
};

// ═════════════════════════════════════════════
// Utilidades comunes (fechas y moneda)
// ═════════════════════════════════════════════
function fechaISO(d: Date | string): string {
  const date = new Date(d);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fechaLegible(d: Date = new Date()): string {
  const meses = [
    'enero','febrero','marzo','abril','mayo','junio',
    'julio','agosto','septiembre','octubre','noviembre','diciembre',
  ];
  return `${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}`;
}

function formatoMoneda(n: number): string {
  return 'C$ ' + n.toLocaleString('es-NI', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// ═════════════════════════════════════════════
// CSV
// ═════════════════════════════════════════════
function escapeCSV(value: any, sep: string): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(sep) || /["\n\r]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function toCSV(
  titulo: string,
  subtitulo: string,
  headers: string[],
  rows: any[][],
  sep = ',',
  totales?: [string, string | number][]
): string {
  const lines: string[] = [];

  lines.push(`sep=${sep}`);
  lines.push(escapeCSV(titulo, sep));
  lines.push(escapeCSV(subtitulo, sep));
  lines.push(escapeCSV(`Fecha de elaboración: ${fechaLegible()}`, sep));
  lines.push('');

  lines.push(headers.map(h => escapeCSV(h, sep)).join(sep));
  for (const row of rows) {
    lines.push(row.map(c => escapeCSV(c, sep)).join(sep));
  }

  if (totales && totales.length > 0) {
    lines.push('');
    lines.push(escapeCSV('TOTALES', sep));
    for (const [label, value] of totales) {
      lines.push(escapeCSV(label, sep) + sep + escapeCSV(value, sep));
    }
  }

  return '\uFEFF' + lines.join('\r\n');
}

export const inventarioCSV = async (sep = ','): Promise<string> => {
  const productos = await inventarioActual();

  const headers = [
    'Código', 'Nombre', 'Inicial', 'Entradas', 'Salidas', 'Stock',
    'Precio Unitario (C$)', 'Valor (C$)', 'Fecha',
  ];

  const rows = productos.map(p => [
    p.codigo,
    p.nombre_producto,
    p.cantidad_inicial,
    p.entrada_producto,
    p.salida_producto,
    p.inven_actual,
    Number(p.precio_unitario).toFixed(2),
    (p.inven_actual * Number(p.precio_unitario)).toFixed(2),
    fechaISO(p.fecha),
  ]);

  const totalInicial       = productos.reduce((s, p) => s + p.cantidad_inicial, 0);
  const totalEntradas      = productos.reduce((s, p) => s + p.entrada_producto, 0);
  const totalSalidas       = productos.reduce((s, p) => s + p.salida_producto, 0);
  const totalUnidadesStock = productos.reduce((s, p) => s + p.inven_actual, 0);
  const valorTotal         = productos.reduce(
    (s, p) => s + p.inven_actual * Number(p.precio_unitario), 0
  );

  const totales: [string, string | number][] = [
    ['Total de productos', productos.length],
    ['Unidades iniciales totales', totalInicial],
    ['Unidades entradas totales', totalEntradas],
    ['Unidades salidas totales', totalSalidas],
    ['Unidades en stock totales', totalUnidadesStock],
    ['Valor total del inventario', formatoMoneda(valorTotal)],
    ['Productos agotados', productos.filter(p => p.inven_actual === 0).length],
    ['Productos con bajo stock (<20)', productos.filter(p => p.inven_actual > 0 && p.inven_actual < 20).length],
  ];

  return toCSV(
    'Sistema de inventario',
    'Reporte de inventario de productos',
    headers,
    rows,
    sep,
    totales
  );
};

export const movimientosCSV = async (
  desde: Date,
  hasta: Date,
  sep = ','
): Promise<string> => {
  const { entradas, salidas } = await movimientosPorFecha(desde, hasta);

  const headers = [
    'Tipo', 'ID', 'Código', 'Producto', 'Cantidad',
    'Precio Unitario (C$)', 'Total (C$)', 'Fecha', 'Usuario',
  ];

  const rows = [
    ...entradas.map(e => [
      'ENTRADA', e.id, e.codigo, e.nombre_producto, e.cantidad_entrada,
      Number(e.precio_unitario).toFixed(2),
      (e.cantidad_entrada * Number(e.precio_unitario)).toFixed(2),
      fechaISO(e.fecha), e.usuarioCodigo || '',
    ]),
    ...salidas.map(s => [
      'SALIDA', s.id, s.codigo, s.nombre_producto, s.cantidad_salida,
      Number(s.precio_unitario).toFixed(2),
      (s.cantidad_salida * Number(s.precio_unitario)).toFixed(2),
      fechaISO(s.fecha), s.usuarioCodigo || '',
    ]),
  ].sort((a, b) => String(a[7]).localeCompare(String(b[7])));

  const unidadesEntrada = entradas.reduce((s, e) => s + e.cantidad_entrada, 0);
  const unidadesSalida  = salidas.reduce((s, s2) => s + s2.cantidad_salida, 0);
  const valorEntradas   = entradas.reduce((s, e) => s + e.cantidad_entrada * Number(e.precio_unitario), 0);
  const valorSalidas    = salidas.reduce((s, s2) => s + s2.cantidad_salida * Number(s2.precio_unitario), 0);
  const balance         = valorEntradas - valorSalidas;

  const totales: [string, string | number][] = [
    ['Total de movimientos', entradas.length + salidas.length],
    ['Total de entradas', entradas.length],
    ['Total de salidas', salidas.length],
    ['Unidades totales entradas', unidadesEntrada],
    ['Unidades totales salidas', unidadesSalida],
    ['Valor total de entradas', formatoMoneda(valorEntradas)],
    ['Valor total de salidas', formatoMoneda(valorSalidas)],
    ['Balance (entradas - salidas)', formatoMoneda(balance)],
  ];

  return toCSV(
    'Sistema de inventario',
    `Reporte de movimientos del ${fechaISO(desde)} al ${fechaISO(hasta)}`,
    headers,
    rows,
    sep,
    totales
  );
};

export const bajoStockCSV = async (umbral: number, sep = ','): Promise<string> => {
  const productos = await productosBajoStock(umbral);

  const headers = ['Código', 'Nombre', 'Stock Actual', 'Estado'];
  const rows = productos.map(p => [
    p.codigo, p.nombre_producto, p.inven_actual,
    p.inven_actual === 0 ? 'AGOTADO' : 'BAJO',
  ]);

  const totales: [string, string | number][] = [
    ['Total de productos bajo stock', productos.length],
    ['Productos agotados', productos.filter(p => p.inven_actual === 0).length],
    ['Productos con stock bajo', productos.filter(p => p.inven_actual > 0).length],
    ['Unidades totales en estos productos', productos.reduce((s, p) => s + p.inven_actual, 0)],
  ];

  return toCSV(
    'Sistema de inventario',
    `Reporte de productos con stock bajo (umbral: ${umbral})`,
    headers,
    rows,
    sep,
    totales
  );
};

// ═════════════════════════════════════════════
// XLSX
// ═════════════════════════════════════════════
interface XLSXConfig {
  titulo: string;
  subtitulo: string;
  headers: string[];
  rows: (string | number)[][];
  totales?: [string, string | number][];
  columnWidths?: number[];
}

function formatearXLSX(cfg: XLSXConfig): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sistema de inventario';
  wb.created = new Date();

  const ws = wb.addWorksheet('Reporte', {
    views: [{ state: 'frozen', ySplit: 6 }],
  });

  const numCols = cfg.headers.length;

  ws.mergeCells(1, 1, 1, numCols);
  const c1 = ws.getCell(1, 1);
  c1.value = cfg.titulo;
  c1.font = { bold: true, size: 16, color: { argb: 'FF1F2937' } };
  c1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 24;

  ws.mergeCells(2, 1, 2, numCols);
  const c2 = ws.getCell(2, 1);
  c2.value = cfg.subtitulo;
  c2.font = { bold: true, size: 12, color: { argb: 'FF374151' } };
  c2.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(3, 1, 3, numCols);
  const c3 = ws.getCell(3, 1);
  c3.value = `Fecha de elaboración: ${fechaLegible()}`;
  c3.font = { italic: true, size: 11, color: { argb: 'FF6B7280' } };
  c3.alignment = { horizontal: 'center' };

  const headerRow = ws.getRow(6);
  cfg.headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF667EEA' },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top:    { style: 'thin', color: { argb: 'FF3B4FA0' } },
      left:   { style: 'thin', color: { argb: 'FF3B4FA0' } },
      right:  { style: 'thin', color: { argb: 'FF3B4FA0' } },
      bottom: { style: 'thin', color: { argb: 'FF3B4FA0' } },
    };
  });
  headerRow.height = 22;

  cfg.rows.forEach((row, rIdx) => {
    const dataRow = ws.getRow(7 + rIdx);
    row.forEach((val, cIdx) => {
      const cell = dataRow.getCell(cIdx + 1);
      cell.value = val;
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left:   { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right:  { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
      if (rIdx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF9FAFB' },
        };
      }
      if (typeof val === 'number') {
        cell.alignment = { horizontal: 'right' };
      }
    });
  });

  if (cfg.totales && cfg.totales.length > 0) {
    const totalStart = 7 + cfg.rows.length + 2;

    ws.mergeCells(totalStart, 1, totalStart, numCols);
    const tTitulo = ws.getCell(totalStart, 1);
    tTitulo.value = 'TOTALES';
    tTitulo.font = { bold: true, size: 13, color: { argb: 'FF1F2937' } };
    tTitulo.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF3C7' },
    };
    tTitulo.alignment = { horizontal: 'left', vertical: 'middle' };
    tTitulo.border = {
      bottom: { style: 'medium', color: { argb: 'FFF59E0B' } },
    };
    ws.getRow(totalStart).height = 22;

    cfg.totales.forEach(([label, value], tIdx) => {
      const tRow = ws.getRow(totalStart + 1 + tIdx);
      const lc = tRow.getCell(1);
      lc.value = label;
      lc.font = { bold: true };

      const vc = tRow.getCell(2);
      vc.value = value;
      vc.font = { bold: true, color: { argb: 'FF1F2937' } };
      vc.alignment = { horizontal: 'right' };

      if (typeof value === 'string' && value.startsWith('C$')) {
        vc.font = { bold: true, size: 12, color: { argb: 'FF059669' } };
      }
    });
  }

  if (cfg.columnWidths) {
    cfg.columnWidths.forEach((w, i) => {
      ws.getColumn(i + 1).width = w;
    });
  }

  return wb;
}

export const inventarioXLSX = async (): Promise<ExcelJS.Buffer> => {
  const productos = await inventarioActual();
  const headers = [
    'Código', 'Nombre', 'Inicial', 'Entradas', 'Salidas', 'Stock',
    'Precio Unitario (C$)', 'Valor (C$)', 'Fecha',
  ];

  const rows = productos.map(p => [
    p.codigo,
    p.nombre_producto,
    p.cantidad_inicial,
    p.entrada_producto,
    p.salida_producto,
    p.inven_actual,
    Number(Number(p.precio_unitario).toFixed(2)),
    Number((p.inven_actual * Number(p.precio_unitario)).toFixed(2)),
    fechaISO(p.fecha),
  ]);

  const totalInicial       = productos.reduce((s, p) => s + p.cantidad_inicial, 0);
  const totalEntradas      = productos.reduce((s, p) => s + p.entrada_producto, 0);
  const totalSalidas       = productos.reduce((s, p) => s + p.salida_producto, 0);
  const totalUnidadesStock = productos.reduce((s, p) => s + p.inven_actual, 0);
  const valorTotal         = productos.reduce(
    (s, p) => s + p.inven_actual * Number(p.precio_unitario), 0
  );

  const totales: [string, string | number][] = [
    ['Total de productos', productos.length],
    ['Unidades iniciales totales', totalInicial],
    ['Unidades entradas totales', totalEntradas],
    ['Unidades salidas totales', totalSalidas],
    ['Unidades en stock totales', totalUnidadesStock],
    ['Valor total del inventario', formatoMoneda(valorTotal)],
    ['Productos agotados', productos.filter(p => p.inven_actual === 0).length],
    ['Productos con bajo stock (<20)', productos.filter(p => p.inven_actual > 0 && p.inven_actual < 20).length],
  ];

  const wb = formatearXLSX({
    titulo: 'Sistema de inventario',
    subtitulo: 'Reporte de inventario de productos',
    headers,
    rows,
    totales,
    columnWidths: [12, 28, 10, 10, 10, 10, 18, 16, 12],
  });

  return wb.xlsx.writeBuffer();
};

export const movimientosXLSX = async (
  desde: Date,
  hasta: Date
): Promise<ExcelJS.Buffer> => {
  const { entradas, salidas } = await movimientosPorFecha(desde, hasta);
  const headers = [
    'Tipo', 'ID', 'Código', 'Producto', 'Cantidad',
    'Precio Unitario (C$)', 'Total (C$)', 'Fecha', 'Usuario',
  ];

  const rows = [
    ...entradas.map(e => [
      'ENTRADA', e.id, e.codigo, e.nombre_producto, e.cantidad_entrada,
      Number(Number(e.precio_unitario).toFixed(2)),
      Number((e.cantidad_entrada * Number(e.precio_unitario)).toFixed(2)),
      fechaISO(e.fecha), e.usuarioCodigo || '',
    ]),
    ...salidas.map(s => [
      'SALIDA', s.id, s.codigo, s.nombre_producto, s.cantidad_salida,
      Number(Number(s.precio_unitario).toFixed(2)),
      Number((s.cantidad_salida * Number(s.precio_unitario)).toFixed(2)),
      fechaISO(s.fecha), s.usuarioCodigo || '',
    ]),
  ].sort((a, b) => String(a[7]).localeCompare(String(b[7])));

  const unidadesEntrada = entradas.reduce((s, e) => s + e.cantidad_entrada, 0);
  const unidadesSalida  = salidas.reduce((s, s2) => s + s2.cantidad_salida, 0);
  const valorEntradas   = entradas.reduce((s, e) => s + e.cantidad_entrada * Number(e.precio_unitario), 0);
  const valorSalidas    = salidas.reduce((s, s2) => s + s2.cantidad_salida * Number(s2.precio_unitario), 0);
  const balance         = valorEntradas - valorSalidas;

  const totales: [string, string | number][] = [
    ['Total de movimientos', entradas.length + salidas.length],
    ['Total de entradas', entradas.length],
    ['Total de salidas', salidas.length],
    ['Unidades totales entradas', unidadesEntrada],
    ['Unidades totales salidas', unidadesSalida],
    ['Valor total de entradas', formatoMoneda(valorEntradas)],
    ['Valor total de salidas', formatoMoneda(valorSalidas)],
    ['Balance (entradas - salidas)', formatoMoneda(balance)],
  ];

  const wb = formatearXLSX({
    titulo: 'Sistema de inventario',
    subtitulo: `Reporte de movimientos del ${fechaISO(desde)} al ${fechaISO(hasta)}`,
    headers,
    rows,
    totales,
    columnWidths: [10, 6, 12, 26, 10, 18, 16, 12, 12],
  });

  return wb.xlsx.writeBuffer();
};

export const bajoStockXLSX = async (umbral: number): Promise<ExcelJS.Buffer> => {
  const productos = await productosBajoStock(umbral);
  const headers = ['Código', 'Nombre', 'Stock Actual', 'Estado'];
  const rows = productos.map(p => [
    p.codigo, p.nombre_producto, p.inven_actual,
    p.inven_actual === 0 ? 'AGOTADO' : 'BAJO',
  ]);

  const totales: [string, string | number][] = [
    ['Total de productos bajo stock', productos.length],
    ['Productos agotados', productos.filter(p => p.inven_actual === 0).length],
    ['Productos con stock bajo', productos.filter(p => p.inven_actual > 0).length],
    ['Unidades totales en estos productos', productos.reduce((s, p) => s + p.inven_actual, 0)],
  ];

  const wb = formatearXLSX({
    titulo: 'Sistema de inventario',
    subtitulo: `Reporte de productos con stock bajo (umbral: ${umbral})`,
    headers,
    rows,
    totales,
    columnWidths: [12, 30, 14, 12],
  });

  return wb.xlsx.writeBuffer();
};