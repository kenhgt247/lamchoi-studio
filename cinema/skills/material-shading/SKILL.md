---
name: material-shading
description: Create readable materials under physical lighting.
---
# material-shading

## Workflow
Use Principled BSDF, proper linear color conversion, scale-aware noise/bump and roughness. Skin may use restrained subsurface, cloth subtle weave, wood grain. Keep maps packed or local.

## Acceptance
Render material swatches in neutral and warm light; detect excessive bump, clipping and missing texture paths.

## Project constraints
Local/offline production after dependency installation. Original assets or explicitly licensed sources only. Preserve existing Three.js engine and validate all changed interfaces. See cinema/README.md and reading_room.py for the phase 1 prototype. This is a repository-local engineering guide, not an installed agent capability.
