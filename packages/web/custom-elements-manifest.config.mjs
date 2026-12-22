/**
 * Internal state starts with `_`; `emit(type)` in the base class is read as an event called "type", and
 * `define(tag, ctor)` in index.js, as an element called "tag" (real names always have a hyphen).
 */
const publicOnly = {
  name: 'misty-public-only',
  packageLinkPhase({ customElementsManifest }) {
    for (const module of customElementsManifest.modules) {
      module.exports = module.exports?.filter(({ kind, name }) => kind !== 'custom-element-definition' || name.includes('-'));
    }
    for (const declaration of customElementsManifest.modules.flatMap((module) => module.declarations ?? [])) {
      for (const list of ['attributes', 'members']) {
        if (declaration[list]) declaration[list] = declaration[list].filter(({ name }) => !name?.startsWith('_'));
      }
      if (declaration.events) declaration.events = declaration.events.filter(({ name }) => name !== 'type');
    }
  },
};

export default {
  globs: ['src/**/*.js'],
  outdir: '.',
  litelement: true,
  quiet: true,
  packagejson: false, // package.json already points to the manifest
  plugins: [publicOnly],
};
