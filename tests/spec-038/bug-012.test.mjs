import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {Vector3} from "three";

test("BUG-012 AC-038-04 khi nhấc máy, điện thoại ở bên tai phải của người nghe", async () => {
  const {poseTool} = await import("../../src/game3d/poseTool.ts");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const bytes = readFileSync("public/game3d/people/minh.glb");
  const {scene} = await loader.parseAsync(Uint8Array.from(bytes).buffer,"");
  let bones;
  scene.traverse(node=>{ if(node.isSkinnedMesh) bones=node.skeleton.bones; });
  const phone = new (await import("three")).Group();
  bones[26].add(phone);
  poseTool(bones, "phone", phone, 0);
  const center = bones[44].worldToLocal(phone.getWorldPosition(new Vector3()));
  assert.ok(center.x < -.07 && center.x > -.14, JSON.stringify(center));
  assert.ok(Math.abs(center.y) < .06 && Math.abs(center.z) < .055);
});
