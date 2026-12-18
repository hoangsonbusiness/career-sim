import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

test("AC-036-08 mỗi mẫu một primitive có nhiều màu đỉnh thật", async () => {
  await MeshoptDecoder.ready;
  for (const file of readdirSync("public/game3d/fittings").filter(f=>f.endsWith(".glb"))) {
    const b = readFileSync("public/game3d/fittings/"+file);
    const end = 20+b.readUInt32LE(12);
    const g = JSON.parse(b.toString("utf8",20,end));
    const prims = g.meshes.flatMap(m=>m.primitives);
    assert.equal(prims.length,1,file);
    const acc = g.accessors[prims[0].attributes.COLOR_0];
    assert.ok(acc,file);
    const v = g.bufferViews[acc.bufferView].extensions.EXT_meshopt_compression;
    const raw = Buffer.alloc(v.count*v.byteStride);
    const start = end+8+(v.byteOffset??0);
    MeshoptDecoder.decodeGltfBuffer(raw,v.count,v.byteStride,b.subarray(start,start+v.byteLength),v.mode,v.filter);
    const colors = new Set();
    for (let i=0;i<acc.count;i++) colors.add(raw.readUIntLE(i*v.byteStride+(acc.byteOffset??0),3));
    assert.ok(colors.size>1,file);
  }
});
