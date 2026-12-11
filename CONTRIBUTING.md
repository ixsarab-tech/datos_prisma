# Guía de contribución

## Flujo de trabajo

1. Fork del repositorio
2. Crear rama: `git checkout -b feature/nueva-funcionalidad`
3. Hacer cambios
4. Verificar tipos: `npx tsc --noEmit`
5. Commit con mensaje descriptivo: `git commit -m "feat: añade filtro por rango de fechas"`
6. Push: `git push origin feature/nueva-funcionalidad`
7. Abrir Pull Request

## Convenciones de código

### TypeScript
- `strict: true` siempre
- Nombres en español para variables de negocio
- Nombres en inglés para utilidades técnicas (`apiFetch`, `handleError`)
- Comentarios en español

### Commits (Conventional Commits)
- `feat:` nueva funcionalidad
- `fix:` corrección de bug
- `docs:` documentación
- `refactor:` refactorización
- `style:` formato (no lógica)
- `test:` tests
- `chore:` mantenimiento

### Estructura de archivos
- Un archivo por módulo (`producto.service.ts`, `producto.controller.ts`)
- Middlewares en `src/middlewares/`
- Schemas Zod en `src/schemas/`
- Rutas en `src/routes/`

## Antes de hacer PR

```bash
npx tsc --noEmit              # Sin errores de tipos
docker-compose up -d --build  # Docker funciona
# Probar login, CRUD y reportes