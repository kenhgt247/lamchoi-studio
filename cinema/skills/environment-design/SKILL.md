---
name: environment-design
description: Create reusable scene packs.
---
# environment-design

## Workflow
Build logical floor/wall openings, consistent units, detailed props, layered foreground/middle/background. Prefer instanced repeated objects. Track source and license for every external asset.

## Acceptance
Check scale, camera clearance, collisions, missing textures and asset manifest.

## Project constraints
Local/offline production after dependency installation. Original assets or explicitly licensed sources only. Preserve existing Three.js engine and validate all changed interfaces. See cinema/README.md and reading_room.py for the phase 1 prototype. This is a repository-local engineering guide, not an installed agent capability.
