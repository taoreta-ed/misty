/** What the browser, Lit or the package itself call. It exists on the element, but it is not for pages. */
const LIFECYCLE = /Callback$|^(formAssociated|shadowRootOptions|getUpdateComplete)$/;

/**
 * Leaves only the public API (docs/api.md). Private members start with `_` and the ones for subclasses are
 * `@protected`. Also, `emit(type)` in the base class is read as an event called "type", and `define(tag, ctor)` in
 * index.js, as an element called "tag" (real names always have a hyphen).
 */
const publicOnly = {
  name: 'misty-public-only',
  packageLinkPhase({ customElementsManifest }) {
    const isPublic = ({ name, privacy }) =>
      !name?.startsWith('_') && !LIFECYCLE.test(name) && (privacy ?? 'public') === 'public';
    for (const module of customElementsManifest.modules) {
      module.exports = module.exports?.filter(({ kind, name }) => kind !== 'custom-element-definition' || name.includes('-'));
    }
    for (const declaration of customElementsManifest.modules.flatMap((module) => module.declarations ?? [])) {
      for (const list of ['attributes', 'members']) {
        if (declaration[list]) declaration[list] = declaration[list].filter(isPublic);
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
