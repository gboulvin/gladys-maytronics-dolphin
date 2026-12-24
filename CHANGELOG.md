# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the Maytronics Dolphin integration, created from the Gladys JavaScript template.
- Dolphin pool robot device (MyDolphin Plus cloud account): cleaning switch, time left, error code, LED and Wi-Fi signal.
- Scene triggers: robot state changed, cleaning finished, robot error.
- Scene actions: start a cleaning cycle, stop the robot, bring it to the edge, refresh its status.
- "Pool robot" dashboard widget with start, stop and pick-up buttons.
- "Test the connection" button in the configuration.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1): no bump needed.

### Removed

- The template demo devices (weather station, switch, light, plug, motion sensor, camera), their Open-Meteo driver, demo scene entries, widget, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-maytronics-dolphin/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-maytronics-dolphin/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-maytronics-dolphin/releases/tag/v1.1.0
