# Third-party sources

- [xikhar/papercraft](https://github.com/xikhar/papercraft) — MIT; see vendor/papercraft/LICENSE. Original artwork and example code retain their authorship.
- [Cuongyd196/cit-voice-studio](https://github.com/Cuongyd196/cit-voice-studio) — Apache-2.0; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md in the submodule. Includes VieNeu-TTS by its original authors.
- [Cuongyd196/remotion-cuongit-template](https://github.com/Cuongyd196/remotion-cuongit-template) — MIT; see its LICENSE. The Remotion framework itself has a separate license: https://www.remotion.dev/docs/license.
- Three.js r187 — MIT; installed npm package includes LICENSE.
- Models and fonts: retain all separate upstream licenses, notices and model restrictions. VieNeu v3 Turbo and MOSS ONNX are identified as Apache-2.0 in CIT's THIRD-PARTY-NOTICES.md; verify actual downloaded files and versions before distribution.
- No ownership claim over upstream code or model weights. Studio-specific integration is distinct from the upstream sources.

This repository pins source revisions; transitive dependencies and model downloads require their own license/security review before packaging or commercial release.

- `studio/worlds/village/character.js` adapts the original MIT Papercraft gardener character construction and stride. Retain upstream copyright/license; costumes adapted. Village layout and project data are new.
