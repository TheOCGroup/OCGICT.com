import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const output = path.resolve(process.argv[2] ?? "dist/wichita-source.json");
await mkdir(path.dirname(output), { recursive: true });
const bundled = path.resolve("dist/wichita-source-builder.mjs");
await build({
  stdin: {
    contents: [
      'export { buildWichitaResidence } from "./client/src/evolution/wichitaResidenceBuilder.ts";',
      'export { ASSEMBLIES } from "./client/src/evolution/choreography.ts";',
      'export * from "./client/src/vendor/three.module.min.js";',
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  alias: { "@": path.resolve("client/src") },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: bundled,
});
const THREE = await import(pathToFileURL(bundled).href);
const materialMap = {};
const materials = new Proxy(materialMap, {
  get(bank, name) {
    if (!bank[name]) {
      const material = new THREE.MeshStandardMaterial({
        transparent: ["glass", "limestoneHero", "heroTrim"].includes(name),
      });
      material.name = name;
      bank[name] = material;
    }
    return bank[name];
  },
});
const house = THREE.buildWichitaResidence(materials, false, 1);
house.root.updateMatrixWorld(true);
const meshes = {};
const next = new THREE.Matrix4();
const world = new THREE.Matrix4();

function collect(root) {
  const entries = [];
  root.traverse(object => {
    if (!object.isMesh) return;
    const { geometry, material } = object;
    const key = geometry.id;
    if (!(key in meshes)) {
      meshes[key] = {
        positions: Array.from(geometry.attributes.position.array),
        uvs: geometry.attributes.uv ? Array.from(geometry.attributes.uv.array) : null,
        indices: geometry.index ? Array.from(geometry.index.array) : null,
      };
    }
    const push = matrix => entries.push({
      geometry: key,
      material: material.name,
      matrix: matrix.toArray(),
      castShadow: object.castShadow,
    });
    if (object.isInstancedMesh) {
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, next);
        push(world.multiplyMatrices(object.matrixWorld, next));
      }
    } else {
      push(object.matrixWorld);
    }
  });
  return entries;
}

const assembly = THREE.ASSEMBLIES.map(meta => ({
  id: meta.id,
  offset: meta.explodedOffset,
  rotation: meta.explodedRot,
  parts: collect(house.assemblies[meta.id]),
}));
assembly.find(item => item.id === "cladding").parts.push(...collect(house.heroLimestonePanel));
await writeFile(output, JSON.stringify({ units: "metres", assembly, meshes }));
console.log(output, assembly.map(item => [item.id, item.parts.length]));
