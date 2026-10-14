---
name: memoria-spot-ui
description: >
  Memoria Spot UI: Sistema de diseño y guía de estilos frosted glass para embellecer
  aplicaciones nuevas o existentes sin imponer layouts rígidos. Proporciona materiales
  neutros (pearl frost en claro, smoke glass en oscuro), geometría concéntrica,
  botones adaptativos (48px en móvil, 44px en desktop sin márgenes exteriores forzados),
  reglas de contraste verificadas y señales cromáticas estrictas. Úsalo para crear
  o restilizar cualquier interfaz visual (botones, tarjetas, formularios, navbars, modales, dashboards).
---

# Memoria Spot UI — Sistema de Estilos y Guía de Restyling

Memoria Spot UI es un **lenguaje visual de diseño y estilizado**, no una plantilla monolítica. Su propósito es dotar a cualquier aplicación —sea un dashboard, un formulario, una herramienta SaaS, una app móvil o un visor— de una estética premium tipo cristal esmerilado (*Apple/frosted glass*), con rigor matemático en sus radios y estricto respeto al contraste WCAG.

> **Principio Clave:** La skill se enfoca en **estilos, tokens y coherencia visual**, no en forzar componentes idénticos. Puedes aplicarla a páginas existentes para mejorar sus componentes actuales sin tener que reemplazarlos, o crear componentes nuevos con libertad estructural manteniendo la firma visual.

---

## 1. Integración Rápida

1. **Hoja de estilos**: Importa `assets/memoria-ui.css` o añade sus tokens y utilidades (`.glass`, `.glass-strong`, `.pill-btn`, `.pill`, `.panel`, `.panel-inner`, `.panel-chip`) a tu CSS principal.
2. **Tailwind v4 / v3**:
   - Tailwind v4: `@custom-variant dark (&:where(.dark, .dark *));`
   - Tailwind v3: `darkMode: ["class"]`
3. **Arranque de tema anti-destello**: Inserta `assets/theme-prepaint.html` en el `<head>` y utiliza el hook de tema (`useTheme` con clave `memoria-theme`).
4. **Tipografía**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`; `font-mono` para valores numéricos y tablas.

---

## 2. Botones y Controles Adaptativos

Los botones son elementos de primer orden y **no deben estar encerrados en contenedores con paddings o márgenes exteriores forzados** (como antiguos wrappers innecesarios).

### Regla de Dimensiones:
- **En Móviles (< 768px)**: Los botones de icono y controles táctiles tienen un tamaño de **48px** (`w-12 h-12`).
- **En Desktop (≥ 768px)**: Los botones se adaptan dinámicamente a **44px** (`w-11 h-11` o clase `.pill-btn`).
- **Píldoras de texto densas**: Altura de 32px (`h-8 px-3 text-[11px]`).

```css
/* Token adaptativo en CSS */
:root { --ui-btn: 48px; }
@media (min-width: 768px) { :root { --ui-btn: 44px; } }
```

### Variantes de Botones:
1. **Botón de Icono Flotante (Standalone)**:
   `<button class="glass pill-btn" aria-label="Acción"><Icon className="w-4 h-4" /></button>`
   Flota directamente con su propio cristal y sombra, sin wrappers con márgenes extras.
2. **Botón Primario de Acción**:
   `h-12 w-full rounded-full bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 active:scale-[0.98] transition-all`
   (Un solo botón primario sólido relleno por vista).
3. **Botón Secundario / Outline**:
   `h-12 rounded-full bg-black/[0.04] dark:bg-black/[0.20] border border-black/[0.06] dark:border-white/[0.14] text-[#46464b] dark:text-white/85 hover:text-neutral-900 dark:hover:text-white`
4. **Píldora de Opciones / Segmentado (`.pill`)**:
   `pill` con estado seleccionado `aria-pressed="true"` (oscurece en claro, ilumina en oscuro: `bg-black/[0.08] dark:bg-white/[0.10]`).

---

## 3. Guía de Restyling para Proyectos Existentes

Cuando recibas un proyecto ya existente, **no borres ni reemplaces sus componentes por un HUD genérico**. Aplica los estilos directamente:

### A. Restilizar Botones Existentes:
- Reemplaza botones planos o con colores saturados genéricos por el material correspondiente:
  - Botones circulares/icono ➔ añadir `.glass .pill-btn` (tamaño 48px móvil / 44px desktop). Eliminar márgenes artificiales de divs contenedores.
  - Botones de acción ➔ convertir a píldora redondeada (`rounded-full`) o con radio concéntrico al contenedor, aplicando el relleno monocromático neutral.

### B. Restilizar Tarjetas y Secciones:
- Cambia fondos blancos opacos (`bg-white` o `bg-slate-900`) por `.glass` (`bg-[#c6c6cc]/50 dark:bg-[#1e1e20]/[0.66]` con backdrop blur).
- Revisa los radios con la **regla concéntrica**: `radio exterior = radio interior + padding entre ellos`.
  - Ejemplo: Si el contenedor tiene `p-3` (12px) y aloja una tarjeta interior con radio 16px, el contenedor exterior debe ser `rounded-[28px]` (`16 + 12 = 28`). Documenta siempre el cálculo en un comentario: `{/* pad 12 + inner r16 = 28 */}`.

### C. Restilizar Formularios e Inputs:
- Convierte inputs en **pozos neutros** inset:
  `h-12 rounded-full px-5 bg-black/[0.04] dark:bg-black/[0.20] border border-black/[0.10] dark:border-white/[0.18] text-neutral-900 dark:text-white placeholder:text-[#46464b] dark:placeholder:text-white/70`
- Anillo de foco accesible: `focus-visible:ring-2 focus-visible:ring-sky-700 dark:focus-visible:ring-sky-200`.

### D. Restilizar Cabeceras y Barras de Navegación:
- Navbars estándar o barras superiores: pueden mantener su posición y estructura semántica (`<header>`, `<nav>`), aplicando `.glass` con bordes hairline (`border-b border-black/[0.07] dark:border-white/[0.14]`).

---

## 4. Materiales y Tokens de Color

### Principio: Superficies Neutras, Color como Señal
Las superficies, bordes, tarjetas y textos corporales son monocromáticos neutros. El color **solo** se utiliza como **señal informativa** (puntos de estado, iconos clave, líneas de progreso o anillos de foco). Nunca rellenes una tarjeta o botón con un degradado o color saturado.

### Los Dos Materiales Canónicos:
- **Light — "Pearl Frost":** Cristal translúcido al 50% (`rgba(198,198,204,0.50)`) sobre fondo perla `#c8c8cd`, tinta `#171717` y desenfoque de 40px.
- **Dark — "Smoke Glass":** Grafito translúcido al 66% (`rgba(30,30,32,0.66)`) sobre fondo `#0a0a0c`, tinta `#ffffff` y desenfoque de 32px.
- **Comportamiento en interacción:** En modo oscuro, el *hover* **oscurece** (`bg-black/[0.14]`), mientras que el estado activo/presionado (*pressed*) **ilumina** (`bg-white/[0.10]`).

### Jerarquía de Texto (Text Floor):
| Nivel | Modo Claro | Modo Oscuro |
| --- | --- | --- |
| **Principal** | `text-neutral-900` (`#171717`) | `text-white` |
| **Secundario** | `text-neutral-800` (`#262626`) | `text-white/85` |
| **Terciario / Suelo mínimo** | `text-[#46464b]` | `text-white/85` |
| **Placeholders en pozo** | `placeholder:text-[#46464b]` | `placeholder:text-white/70` |

> [!IMPORTANT]
> **Nunca uses `text-neutral-500` o `text-gray-400` en modo claro**, ya que caen por debajo de 4.5:1 de contraste sobre cristal perla. El gris más claro permitido en claro es `#46464b`.

### Señales Cromáticas (Luz vs Oscuridad):
- **Éxito / Óptimo**: Claro: `bg-emerald-700` / `text-emerald-900`. Oscuro: `bg-emerald-300` / `text-emerald-100`.
- **Advertencia**: Claro: `bg-amber-800` / `text-amber-900`. Oscuro: `bg-amber-300` / `text-amber-200`.
- **Peligro / Crítico**: Claro: `bg-red-700` / `text-red-900`. Oscuro: `bg-red-200` / `text-red-100`.
- **Info / Foco**: Claro: `text-sky-900` / `ring-sky-700`. Oscuro: `text-sky-100` / `ring-sky-200`.
- Cada señal de color debe ir **siempre acompañada de palabras descriptivas** (ej. "Nivel Óptimo", "Desconectado").

---

## 5. Checklist de Verificación de Estilos

Antes de dar por completado un diseño o restyling:
- [ ] Los botones de icono son adaptativos: 48px en móvil (< 768px), 44px en desktop (≥ 768px).
- [ ] Los botones no tienen paddings o márgenes exteriores residuales de contenedores.
- [ ] Toda superficie flotante o tarjeta utiliza `.glass` (o `.glass-strong` para modales y menús).
- [ ] Todo radio anidado cumple la regla concéntrica `outer = inner + pad` con comentario explícito.
- [ ] Ningún texto en modo claro cae por debajo de `#46464b`.
- [ ] Las señales de color están reservadas exclusivamente a estados y contrastadas por modo.
- [ ] La aplicación responde limpiamente a `.dark` en `<html>` con persistencia `memoria-theme`.
