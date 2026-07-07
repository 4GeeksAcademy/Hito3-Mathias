# Hito3-Mathias

Aplicación web para gestionar un pipeline de candidaturas (reclutamiento), construida con Next.js + TypeScript.

## Qué hace la web

La plataforma permite:

- Ver el listado general de candidaturas con métricas de resumen.
- Filtrar candidaturas por estado, etapa y búsqueda por texto.
- Navegar al detalle de cada candidatura sin recarga completa.
- Editar estado y etapa de una candidatura.
- Ver, crear y eliminar notas asociadas a una candidatura.
- Registrar nuevas candidaturas (POST) y editar datos de candidaturas existentes (PUT).
- Consultar una tabla en gestión con orden por estado, etapa y nombre.

## Páginas principales

- Inicio: listado general y filtros.
	- Ruta: /
	- Incluye navegación a detalle y a gestión de candidatos.

- Detalle de candidatura:
	- Ruta: /candidates/[id]
	- Muestra información completa del candidato.
	- Permite actualizar estado y etapa.
	- Permite administrar notas (crear y eliminar).

- Gestión de candidatos:
	- Ruta: /gestion-candidatos
	- Formulario para crear candidatura (POST /records).
	- Formulario para actualizar candidatura seleccionada (PUT /records/:id).
	- Tabla con filtros de búsqueda, estado y etapa.

## API utilizada

- Base URL:
	- https://playground.4geeks.com/tracker/api/v1

- Endpoints usados:
	- GET /records
	- GET /records/:id
	- PATCH /records/:id
	- PUT /records/:id
	- POST /records
	- GET /records/:id/notes
	- POST /records/:id/notes
	- DELETE /records/:id/notes/:note_id

## Stack técnico

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- ESLint

## Estructura del proyecto

La app se encuentra en:

- uis/talent-pipeline-tracker

Estructura destacada:

- app/
	- page.tsx (inicio)
	- candidates/[id]/page.tsx (detalle)
	- gestion-candidatos/page.tsx (gestión)
- components/candidate-management/
	- CandidateForm.tsx
- services/
	- candidates.ts
- types/
	- candidates.ts

## Cómo ejecutar el proyecto

1. Entrar al proyecto web:

```bash
cd uis/talent-pipeline-tracker
```

2. Instalar dependencias:

```bash
npm install
```

3. Levantar servidor de desarrollo:

```bash
npm run dev
```

4. Abrir en navegador:

- http://localhost:3000

## Scripts útiles

Desde uis/talent-pipeline-tracker:

- npm run dev: inicia entorno de desarrollo.
- npm run lint: ejecuta validaciones de lint.
- npm run build: compila para producción.
- npm run start: ejecuta build de producción.

## Flujo funcional recomendado

1. Entrar al inicio y revisar métricas del pipeline.
2. Filtrar por estado/etapa y búsqueda según necesidad.
3. Entrar al detalle de un candidato para ajustar estado/etapa o notas.
4. Ir a gestión para crear nuevas candidaturas o editar datos generales.
5. Usar la tabla de gestión para seleccionar rápidamente qué candidato editar.