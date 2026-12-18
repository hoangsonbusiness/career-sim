import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as layout from "../../src/game3d/layout.ts";

test("BUG-010 AC-031-37 hai đầu dây theo vectors-badge và mặt thẻ sát áo thật", async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  for (const [name, start, end] of JSON.parse(readFileSync("tests/spec-031/vectors-badge.json"))) {
    const file = "/game3d/people/" + name + ".glb";
    const bytes = readFileSync("public" + file);
    const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "");
    scene.updateMatrixWorld();
    let surface = -Infinity;
    scene.traverse(mesh => {
      if (!mesh.isSkinnedMesh || !["fabric", "suit"].includes(mesh.material.name)) return;
      const chest = mesh.skeleton.getBoneByName("spine01");
      const v = new Vector3();
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, v);
        chest.worldToLocal(mesh.localToWorld(v));
        if (Math.abs(v.x) < .03 && Math.abs(v.y + .157) < .022) surface = Math.max(surface, v.z);
      }
    });
    const path = layout.badgePath(file);
    assert.equal(path[0][2], start);
    assert.deepEqual(path.at(-1), [0, -.157, end]);
    assert.ok(end - start >= .05);
    const gap = end - surface;
    assert.ok(gap >= .006 && gap <= .018, name + " hở " + gap + " m");
  }
  assert.deepEqual(layout.badgePath("unknown.glb"), layout.badgePath("shirt.glb"));
});
