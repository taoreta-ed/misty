/** Internal state starts with `_`; `emit(type)` in the base class is read as an event called "type". */
const publicOnly = {
  name: 'misty-public-only',
  packageLinkPhase({ customElementsManifest }) {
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
