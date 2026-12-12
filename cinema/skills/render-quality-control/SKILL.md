---
name: render-quality-control
description: Validate deliverables before claiming quality.
---
# render-quality-control

## Workflow
Render one representative still before sequence. Use CPU draft resolution and samples; denoise; save actual images and logs. Check PNG dimensions, exact frame count, ffprobe codecs, duration and decode.

## Acceptance
Human visual review is mandatory; list known limitations. Use H264 yuv420p faststart mobile review; do not claim audio if silent.

## Project constraints
Local/offline production after dependency installation. Original assets or explicitly licensed sources only. Preserve existing Three.js engine and validate all changed interfaces. See cinema/README.md and reading_room.py for the phase 1 prototype. This is a repository-local engineering guide, not an installed agent capability.
