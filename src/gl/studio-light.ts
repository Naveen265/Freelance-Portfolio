import { BackSide, BoxGeometry, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, WebGLRenderer } from 'three'

/** A dark garage with strip lights, baked once, so the paint has something to reflect. */
export function garageLight(renderer: WebGLRenderer) {
  const scene = new Scene()
  const box = new BoxGeometry()
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, level: number) => {
    const mesh = new Mesh(box, new MeshBasicMaterial({ color: 0xffffff }))
    mesh.material.color.setScalar(level)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  const room = new Mesh(box, new MeshBasicMaterial({ color: 0x18181a, side: BackSide }))
  room.scale.set(24, 12, 24)
  scene.add(room)
  for (const z of [-5.5, -1.8, 1.8, 5.5]) add(17, 0.1, 0.55, 0, 5.4, z, 16)
  add(0.2, 3.2, 14, 11, 1.5, 0, 2.2)
  add(0.2, 3.2, 14, -11, 1.5, 0, 2.2)
  add(16, 0.5, 0.2, 0, 1.2, -11, 6)
  add(16, 0.5, 0.2, 0, 1.2, 11, 6)
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(scene, 0.015)
  pmrem.dispose()
  return target
}
