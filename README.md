# Portfolio — Simon Mersich

Portfolio personal (trabajo para el colegio), en español. Basado en el moodboard de Figma:
https://www.figma.com/design/CX6ac9YEwoeZboAPx7BmTx

- **Portada con scroll:** agujero negro → la Tierra → una Apple II 3D que entra volando con los proyectos en la pantalla.
- **Secciones:** un objeto 3D por sección en un solo canvas de three.js (`src/lib/three/objects.ts`, `story.ts`): Unitree G1, Marte, impresora de comandas, teléfono, medalla, cinturón negro y la Apple II.
- **G1:** convertido del URDF oficial de Unitree con `bun scripts/g1-to-glb.ts` y comprimido con `gltf-transform simplify` + `meshopt`.
- **Easter egg:** escribí `ye`.

## Comandos

```sh
bun install
bun run dev       # desarrollo
bun run build     # sitio estático en ./build
bun run deploy    # build + wrangler deploy (Cloudflare)
```

Sin WebGPU (Firefox, Safari viejo) se ven imágenes fijas en lugar de los renders en vivo.

## Créditos

- Agujero negro y Tierra: ejemplos de [vgpu](https://github.com/vercel-labs/vgpu) (MIT, © Vercel), en `src/lib/gpu/`.
- Apple II 3D: “Apple II Computer” de dark_igorek en Sketchfab (CC BY 4.0). Comprimido con gltf-transform.
- Foto del Unitree G1: Sayanesy, Wikimedia Commons (CC0).
- S1094b: HiRISE, NASA/JPL-Caltech/UArizona.
