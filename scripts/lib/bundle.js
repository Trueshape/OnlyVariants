// Read the data out of snapcomplete's JS bundle by running it in a sandbox.
import vm from 'vm';

// The bundle is: <imports/sentry>; import{<export> as FN}from"./<module>.js";
// var DATA=FN({...big data...}); export{DATA as default};
// Both names are minifier output and change between deploys, so they're read
// from the bundle. FN is stubbed as identity (the real decoding happens in
// the caller) and DATA is exposed instead of ES-exported.
function patchBundle(content) {
  const head = content.match(
    /^[\s\S]*?import\s*\{\s*[\w$]+ as ([\w$]+)\s*\}\s*from\s*"[^"]*";\s*(?=var ([\w$]+)=\1\()/
  );
  const tail = head && new RegExp(`export\\s*\\{\\s*${head[2].replaceAll('$', '\\$')} as default\\s*\\};?`);
  if (!tail || !tail.test(content)) {
    throw new Error(
      "Il formato del bundle di snapcomplete e' cambiato: aggiorna le regex in lib/bundle.js"
    );
  }
  return `const ${head[1]} = (x) => x;\n${content
    .slice(head[0].length)
    .replace(tail, `globalThis.__extractedData = ${head[2]};`)}`;
}

// The bundle is third-party code: the context gets no object from this process
// (any one of them, even console, leads back to it) and can't build code from
// strings. Its promise callbacks run inside the timeout too, not after it in
// this process. `vm` is still not a formal security boundary.
export function extractBundleData(content) {
  const context = vm.createContext(Object.create(null), {
    codeGeneration: { strings: false, wasm: false },
    microtaskMode: 'afterEvaluate',
  });
  vm.runInContext(patchBundle(content), context, { timeout: 10000 });
  return context.__extractedData;
}
