Renderers copiados de vgpu (MIT, © Vercel) — apps/docs/examples/optimized-black-hole y earth.
Cambios: imports .wgsl resueltos con @vgpu/wgsl/loader-vite; en earth se quitó lil-gui y el zoom con la rueda (bloqueaba el scroll),
y se agregó `setView()` para manejar la cámara desde el scroll.
