// Turn snapcomplete's data bundle into a script that can run in a sandbox.

// The bundle is: <imports/sentry>; import{<export> as FN}from"./<module>.js";
// var DATA=FN({...big data...}); export{DATA as default};
// Both names are minifier output and change between deploys, so they're read
// from the bundle. FN is stubbed as identity (the real decoding happens in
// the caller) and DATA is exposed instead of ES-exported.
export function patchBundle(content) {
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
