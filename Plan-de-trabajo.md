## Plan de trabajo autónomo (para agente de código)

### 0) Preparación y reglas

1. Crear rama: `redesign-magicui`.
2. Instalar dependencias y verificar comandos existentes:

   * `pnpm -v` (o `npm/yarn`)
   * `pnpm install`
3. Al final del trabajo: `pnpm build` y `pnpm astro check` si existe.

---

## 1) Infra: Astro + Tailwind + MagicUI

### 1.1 Agregar React a Astro (requisito para MagicUI)

* Ejecutar: `npx astro add react`
* Verificar que `@astrojs/react` quedó en `astro.config.mjs`.

MagicUI para Astro se integra con React + Tailwind y recomienda desactivar los base styles automáticos. ([svgl.app][1])

### 1.2 Ajustar Tailwind integration para MagicUI

**Archivo:** `astro.config.mjs`

* Modificar la integración de tailwind a:

```js
tailwind({ applyBaseStyles: false })
```

Esto está recomendado en la guía de Astro de MagicUI. ([svgl.app][1])

### 1.3 Crear `globals.css` y conectarlo al layout

**Crear:** `src/styles/globals.css`

* Contenido mínimo:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* tokens simples */
:root {
  --bg: 255 255 255;
  --fg: 17 24 39;
  --muted: 107 114 128;
  --card: 255 255 255;
  --border: 229 231 235;
}

.dark {
  --bg: 3 7 18;
  --fg: 226 232 240;
  --muted: 148 163 184;
  --card: 9 13 25;
  --border: 30 41 59;
}

body { background: rgb(var(--bg)); color: rgb(var(--fg)); }
```

**En el layout principal** (ej. `src/layouts/Layout.astro`):

* Importar `globals.css`.

### 1.4 Asegurar animación de Marquee (importantísimo)

El efecto “franjas/spinner” se basará en **Marquee** de MagicUI. Para evitar que en prod se quede estático, el agente debe **garantizar** keyframes/animations en Tailwind.

**Archivo:** `tailwind.config.mjs`

* Agregar:

```js
theme: {
  extend: {
    keyframes: {
      marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-100%)" } },
      "marquee-vertical": { from: { transform: "translateY(0)" }, to: { transform: "translateY(-100%)" } },
    },
    animation: {
      marquee: "marquee var(--duration, 40s) linear infinite",
      "marquee-vertical": "marquee-vertical var(--duration, 40s) linear infinite",
    },
  },
}
```

---

## 2) Base de componentes MagicUI (copiar a repo)

### 2.1 Crear carpetas de UI

* `src/components/magicui/` para componentes copiados del doc.
* `src/components/react/` para wrappers o secciones React.

### 2.2 Copiar Marquee

* Crear: `src/components/magicui/marquee.tsx`
* Copiar el código del componente **Marquee** desde la doc de MagicUI.
  (El agente debe pegarlo tal cual y solo adaptar imports/rutas.)

Referencia del componente Marquee en MagicUI. ([svgl.app][1])

### 2.3 Alias `@/` (si no existe)

**Archivo:** `tsconfig.json`

* Asegurar:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

---

## 3) Tema claro/oscuro (2 temas, estable)

### 3.1 Script de tema en `Layout.astro`

El agente debe implementar un script inline que:

* Lea `localStorage.theme` (`light|dark|system`)
* Aplique `.dark` en `<html>`
* Soporte cambios de sistema cuando esté en `system`

Esto debe quedar **antes** de que cargue el body para evitar “flash”.

### 3.2 UI del toggle

Puede ser:

* Botón Astro simple (con `onclick="__setTheme('dark')"` etc)
* O React con un toggle bonito (opcional).
  Lo importante: **persistencia** y que realmente cambie clases.

---

## 4) Datos centralizados (para evitar hardcode)

### 4.1 Crear `src/data/site.ts`

El agente debe mover contenido a data.
Mínimo:

* `profile`
* `projects`
* `experience`
* `education`
* `tech` (lista final: la que me diste)

**Obligatorio: lista tech final**

```ts
export const tech = [
  { title: "Python", search: "Python" },
  { title: "Pandas", search: "Pandas" },
  { title: "NumPy", search: "NumPy" },
  { title: "Jupyter", search: "Jupyter" },
  { title: "PostgreSQL", search: "PostgreSQL" },
  { title: "Docker", search: "Docker" },
  { title: "Git", search: "Git" },
];
```

---

## 5) Logos SVGL: descarga automática + manifest (sin errores)

SVGL provee API REST con:

* Base: `https://api.svgl.app`
* Search: `?search=<title>`
* “route” puede ser string o `{ light, dark }` ([svgl.app][1])

### 5.1 Script: `scripts/fetch-svgl-logos.mjs`

El agente debe crear un script Node (sin TS para que corra fácil) que:

**Entrada**

* Usa la lista `tech` de `src/data/site.ts` (import dinámico) o la duplica.

**Proceso por cada tecnología**

1. Llamar:

   * `GET https://api.svgl.app?search=${encodeURIComponent(search)}`
2. Elegir el “mejor match”:

   * normalizar `title` (lowercase, sin espacios/guiones)
   * preferir igualdad exacta con `tech.title`
   * si no hay exacta, tomar primera con `includes`
3. Resolver `route`:

   * Si `route` es string → descargar 1 svg
   * Si es objeto `{light,dark}` → descargar 2
4. Guardar en:

   * `src/assets/logos/<safeName>.svg`
   * `src/assets/logos/<safeName>-dark.svg` (si aplica)
5. Generar manifest:

   * `src/data/tech-logos.generated.json`

**Manifest esperado (ejemplo)**

```json
[
  { "title": "Python", "light": "/src/assets/logos/python.svg", "dark": null },
  { "title": "PostgreSQL", "light": "/src/assets/logos/postgresql.svg", "dark": "/src/assets/logos/postgresql-dark.svg" }
]
```

**Reglas anti-bug**

* Si no encuentra match: log warning y continuar.
* Para “Git”: evitar confusión con “GitHub”.

  * Regla: si existe un item con `title === "Git"`, usar ese.
* Para “PostgreSQL”: si no aparece exacto, fallback:

  * segundo intento `search=postgres`
* No fallar el script por 1 logo: continuar y reportar al final.

### 5.2 Agregar comando en package.json

**Archivo:** `package.json`

* Agregar:

```json
"scripts": {
  "logos:fetch": "node scripts/fetch-svgl-logos.mjs"
}
```

---

## 6) Nueva sección “Technologies” con efecto franjas/spinner (Marquee multi-fila)

### 6.1 Componente React: `src/components/react/TechStripes.tsx`

Objetivo visual: 3 franjas horizontales (estilo “spinner”) con movimiento infinito.

**Requisitos funcionales**

* Renderizar 3 filas (3 Marquees):

  * fila 1: left→right (normal)
  * fila 2: right→left (`reverse`)
  * fila 3: left→right
* Duraciones distintas:

  * `--duration: 24s`, `34s`, `44s`
* Un mismo set de logos, pero *repetido* para llenar ancho.

**Item UI (pill minimal)**

* Card/chip:

  * borde `border border-[rgb(var(--border))]`
  * fondo `bg-[rgb(var(--card))]`
  * padding `px-3 py-2`
  * icono 20–24px + texto opcional (yo recomiendo sin texto o texto en `text-xs text-[rgb(var(--muted))]`)
* Soporte dark:

  * si el manifest trae `dark`, usar `dark:block` y `dark:hidden`.

**Máscara para bordes (premium)**

* En el contenedor general del stripe:

  * usar `mask-image: linear-gradient(...)` (o `overflow-hidden` + gradient overlay)
  * Debe verse desvanecido en los extremos.

### 6.2 Sección Astro: `src/sections/Technologies.astro`

* Título: “Technologies”
* Subtítulo: “Stack enfocado en ciencia de datos y desarrollo.”
* Montar:

```astro
---
import TechStripes from "@/components/react/TechStripes";
---
<section id="technologies" class="py-16">
  <TechStripes client:load />
</section>
```

---

## 7) Integración en la home + orden de secciones

**Archivo:** `src/pages/index.astro`
Orden recomendado:

1. Hero
2. Projects
3. Experience
4. **Technologies (nuevo)**
5. About
6. Education
7. Contact

---

## 8) Validación final (checklist obligatorio)

* `pnpm run logos:fetch` descarga y genera `tech-logos.generated.json`
* `pnpm dev`:

  * Marquee animado
  * 3 franjas visibles
  * Dark/Light correcto
* `pnpm build` ok
* En móvil: las franjas no rompen layout (overflow controlado)
* “Git” no termina siendo GitHub (validación manual rápida)

---

### Nota rápida (para el agente)

No intentes “adivinar slugs”. Siempre usa `?search=` como indica la API, y decide por matching del campo `title`. Eso evita el 90% de errores con SVGL. ([svgl.app][1])

Si quieres, en el siguiente paso te redacto también el **pseudo-código exacto** del script `fetch-svgl-logos.mjs` (con matching robusto para Git/PostgreSQL) y el esqueleto del `TechStripes.tsx` para que el agente solo copie/pegue.

[1]: https://svgl.app/docs/api?utm_source=chatgpt.com "API Reference Svgl"
