---
name: blender-python
description: Build repeatable headless scenes in Blender.
---
# blender-python

## Workflow
Start with read_factory_settings(use_empty=True); use explicit names and deterministic seeds. Validate version, selected device, dimensions, camera and output path. Invoke blender -b --python-exit-code 1 --python script.py -- args. Save editable .blend before rendering.

## Acceptance
Fail on exceptions or missing files; record scene-report.json, version, object counts and render settings.

## Project constraints
Local/offline production after dependency installation. Original assets or explicitly licensed sources only. Preserve existing Three.js engine and validate all changed interfaces. See cinema/README.md and reading_room.py for the phase 1 prototype. This is a repository-local engineering guide, not an installed agent capability.
