---
name: facial-animation
description: Create believable expressions and dialogue.
---
# facial-animation

## Workflow
Use neutral face and named expression/viseme shape keys on consistent topology. Separate eye aim, eyelid blink, brows and jaw. Align phoneme timings to actual WAV; do not call RMS lip sync phoneme recognition.

## Acceptance
Inspect expression extremes and intermediate blends; compare speech playback to mouth timing.

## Project constraints
Local/offline production after dependency installation. Original assets or explicitly licensed sources only. Preserve existing Three.js engine and validate all changed interfaces. See cinema/README.md and reading_room.py for the phase 1 prototype. This is a repository-local engineering guide, not an installed agent capability.
