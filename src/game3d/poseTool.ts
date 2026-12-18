import type { Bone, Object3D } from "three";
import type { Prop } from "../game/practice/work";

// Hệ trục cục bộ MakeHuman. Bút và phấn đi theo cổ tay, điện thoại áp sát tai.
export function poseTool(b: Bone[], prop: Exclude<Prop, "off">, tool: Object3D, seconds: number) {
  const motion = Math.sin(seconds * 5);
  if (prop === "phone") {
    b[24].rotation.set(-1.2, .64, .44);
    b[25].rotation.set(-1.68, .97, .15);
    b[26].rotation.set(-.01, -.09, -.09);
    b[44].rotation.set(.04, 0, .04);
    tool.position.set(-.028, -.051, .059);
    // Giữ cạnh dài của máy dọc theo thân người.
    tool.quaternion.copy(b[26].quaternion).premultiply(b[25].quaternion)
      .premultiply(b[24].quaternion).invert();
    tool.rotateY(Math.PI / 2);
  } else if (prop === "chalk") {
    b[24].rotation.set(-1.54, .16 + .09 * motion, .67);
    b[25].rotation.set(.11, .09, .1);
    b[26].rotation.set(.01, -.12, -.1);
    tool.position.set(-.031, -.055, .087);
    tool.rotation.set(.1, 0, 1.2);
    b[44].rotation.x = -.1;
  } else {
    const s = prop === "paper" ? 1 : -1;
    const shoulder = s === 1 ? 5 : 24;
    b[shoulder].rotation.set(-.27, -.19*s, -.57*s);
    b[shoulder+1].rotation.set(-.51, -.18*s, -.37*s);
    b[shoulder+2].rotation.set(0, .07*s, .06*s + (s === -1 ? motion*.13 : 0));
    tool.position.set(.028*s, -.051, .059);
    tool.rotation.set(s === 1 ? .15 : .6, 0, s === 1 ? 0 : 1.07);
    b[44].rotation.x = .25;
  }
}
