import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { compile } from "sass";

await rm("dist", { recursive: true, force: true });

const { metafile } = await build({
  entryPoints: { renderer: "src/renderer.tsx" },
  outdir: "dist",
  assetNames: "assets/[name]-[hash]",
  chunkNames: "chunks/[name]-[hash]",
  bundle: true,
  metafile: true,
  minify: true,
  jsx: "automatic",
  format: "iife",
  globalName: "astraBackgroundsRenderer",
  target: "chrome140",
  legalComments: "external",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".png": "dataurl", ".webp": "dataurl", ".mp4": "file" },
  plugins: [{
    name: "scss-modules",
    setup(builder) {
      builder.onLoad({ filter: /\.module\.scss$/ }, ({ path }) => ({
        contents: compile(path).css,
        loader: "local-css",
      }));
    },
  }],
});

const packageRoots = new Set();
for (const input of Object.keys(metafile.inputs)) {
  const match = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (match) packageRoots.add(match[1]);
}

const notices = [];
for (const root of [...packageRoots].sort()) {
  const files = await readdir(root);
  for (const file of files.filter(name => /^(license|licence|notice)(\.|$)/i.test(name))) {
    const text = await readFile(path.join(root, file), "utf8");
    notices.push(root + "/" + file + "\n\n" + text.trimEnd());
  }
}
await writeFile("dist/DEPENDENCY_LICENSES.txt", notices.join("\n\n---\n\n") + "\n");
