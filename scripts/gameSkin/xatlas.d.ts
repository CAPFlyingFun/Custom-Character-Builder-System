// xatlasjs's Node build has no types of its own: what `make.mts` uses of it.
declare module 'xatlasjs/dist/node/api.mjs' {
  export const Api: (create: unknown) => new (onLoad: () => void, locateFile: (path: string, dir: string) => string) => unknown;
}
declare module 'xatlasjs/dist/node/xatlas.js' {
  const create: unknown;
  export default create;
}
