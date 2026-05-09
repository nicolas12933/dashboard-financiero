# FP&A Dashboard — Guía de Setup Completa

Dashboard financiero ejecutivo para control de gestión, FP&A y CFO.

---

## 1. Instalación local

```bash
# Clona o descarga el proyecto
cd financial-dashboard

# Instala dependencias
npm install

# Configura variables de entorno
cp .env.example .env
# Edita .env con tu URL de Google Sheets (ver sección 2)

# Inicia en modo desarrollo
npm run dev
# Abre http://localhost:5173
```

---

## 2. Configuración de Google Sheets

### Paso 1 — Prepara tu hoja
Asegúrate de que tu Google Sheet tenga estas columnas exactas (fila 1 = headers):

```
Fecha | Fecha valuta | Descripción operación | Monto | Operación - Número | TIPO | TIPO COMP | SERIE | NÚMERO | RAZÓN SOCIAL | DESCRIPCIÓN | CENTRO DE COSTOS
```

### Paso 2 — Publica la hoja como CSV
1. Abre tu Google Sheet
2. `Archivo` → `Compartir` → `Publicar en la web`
3. En "Hoja", selecciona tu hoja de datos (ej: `Hoja1`)
4. En formato, selecciona `Valores separados por comas (.csv)`
5. Haz clic en `Publicar` y confirma
6. Copia la URL que aparece — se verá así:
   ```
   https://docs.google.com/spreadsheets/d/XXXXXXX/pub?gid=0&single=true&output=csv
   ```

### Paso 3 — Configura .env
```env
VITE_GOOGLE_SHEETS_URL=https://docs.google.com/spreadsheets/d/TU_ID/pub?gid=0&single=true&output=csv
VITE_REFRESH_INTERVAL=300000
```

> **Nota sobre Montos:** El campo `Monto` debe ser numérico. Los egresos deben ser negativos (ej: `-15000`) y los ingresos positivos (ej: `50000`). Si tus datos usan otra convención, ajusta la función `parseAmount` en `src/hooks/useGoogleSheets.js`.

---

## 3. Deploy en Vercel

### Opción A — Deploy automático desde GitHub
1. Sube el proyecto a un repositorio GitHub
2. Ve a [vercel.com](https://vercel.com) y conecta tu cuenta de GitHub
3. Importa el repositorio
4. En **Environment Variables**, agrega:
   - `VITE_GOOGLE_SHEETS_URL` = tu URL de Google Sheets
5. Haz clic en **Deploy**
6. Vercel te dará una URL pública como `https://tu-dashboard.vercel.app`

### Opción B — Deploy con Vercel CLI
```bash
npm install -g vercel
vercel login
vercel
# Sigue las instrucciones. Cuando pregunte por env vars, agrega VITE_GOOGLE_SHEETS_URL
```

---

## 4. Cómo cambiar la fuente de datos

Para apuntar a una hoja diferente:

1. Publica la nueva hoja en Google Sheets (mismo proceso)
2. Cambia `VITE_GOOGLE_SHEETS_URL` en Vercel → Settings → Environment Variables
3. Redeploya (o el cambio aplica al siguiente deploy)

Si tus columnas tienen nombres diferentes, edita `COL_MAP` en `src/hooks/useGoogleSheets.js`:
```js
const COL_MAP = {
  fecha: 'Fecha',           // ← cambia por el nombre exacto de tu columna
  monto: 'Monto',
  razonSocial: 'RAZÓN SOCIAL',
  centroCostos: 'CENTRO DE COSTOS',
  // ...
}
```

---

## 5. Personalización

### Cambiar moneda
Busca `S/` en `src/utils/financialCalcs.js` y reemplaza por `$`, `€`, etc.

### Cambiar el intervalo de actualización
En `.env`:
```
VITE_REFRESH_INTERVAL=60000   # 1 minuto
VITE_REFRESH_INTERVAL=300000  # 5 minutos (default)
VITE_REFRESH_INTERVAL=900000  # 15 minutos
```

### Ajustar umbral de anomalías
En `src/utils/financialCalcs.js`, función `detectAnomalies`:
```js
// Z-score > 2.5 = estándar estadístico. Sube a 3.0 para menos alertas.
export function detectAnomalies(data, threshold = 2.5)
```

---

## 6. Secciones del dashboard

| Tab | Contenido |
|-----|-----------|
| **Resumen ejecutivo** | KPIs, flujo mensual, centros de costos, top proveedores, insights |
| **Flujo de caja** | Mensual / diario / heatmap, acumulado, forecast simple |
| **Gastos** | Por CC, semáforo MoM, Pareto 80/20, evolución |
| **Proveedores** | HHI, concentración, tabla detallada con riesgo |
| **Operativo** | Por tipo de op, frecuencia diaria, histograma, anomalías Z-score |
| **Tabla** | Búsqueda, filtros, paginación, exportación CSV |

---

## 7. Estructura de carpetas

```
src/
├── components/
│   ├── kpis/KPICard.jsx          # Tarjeta de KPI
│   ├── insights/InsightPanel.jsx  # Panel de insights automáticos
│   └── layout/
│       ├── Navbar.jsx             # Navegación superior
│       └── Panel.jsx              # Contenedor reutilizable
├── hooks/
│   └── useGoogleSheets.js         # Conexión a Google Sheets + datos demo
├── pages/
│   ├── Executive.jsx              # Resumen ejecutivo
│   ├── CashFlow.jsx               # Flujo de caja
│   ├── Expenses.jsx               # Análisis de gastos
│   ├── Providers.jsx              # Análisis de proveedores
│   ├── Operations.jsx             # Análisis operativo + anomalías
│   └── TableView.jsx              # Tabla inteligente
└── utils/
    └── financialCalcs.js          # Todos los cálculos financieros
```
