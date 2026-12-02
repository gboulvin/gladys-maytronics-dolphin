# Maytronics Dolphin

Robots de piscine Dolphin (MyDolphin Plus)

_Intégration Maytronics Dolphin pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. Follow the progress in the [issues](https://github.com/gboulvin/gladys-maytronics-dolphin/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Maytronics Dolphin** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-maytronics-dolphin · Open in a codespace: https://codespaces.new/gboulvin/gladys-maytronics-dolphin

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-maytronics-dolphin:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
