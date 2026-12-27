import { Mesh, MeshBasicMaterial, Scene, WebGLRenderTarget } from 'three';

export function createArchitectureUpload(ctx, renderer, camera) {
  const scope = ctx.resources.createScope('architecture-upload');
  const target = scope.trackRenderTarget(new WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false }));
  // A lightless staging scene would compile an extra copy of each city shader.
  // Three uploads every attribute before drawing; a single basic program also
  // binds the index buffer. Real shader warmup uses the lit scene separately.
  const staging = scope.trackMaterial(new MeshBasicMaterial({
    colorWrite: false, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
  }));
  const scene = new Scene();
  const proxy = new Mesh(undefined, staging);
  proxy.frustumCulled = false;
  scene.add(proxy);

  return function uploadArchitecture(mesh) {
    if (ctx.state.contextLost || mesh.material.visible === false) return false;
    const { material, geometry, visible, frustumCulled } = mesh;
    const mask = mesh.layers.mask;
    const { start, count } = geometry.drawRange;
    const previous = renderer.getRenderTarget();
    const shadows = renderer.shadowMap;
    const { autoUpdate, needsUpdate } = shadows;
    try {
      geometry.setDrawRange(0, 3);
      shadows.autoUpdate = shadows.needsUpdate = false;
      renderer.setRenderTarget(target);
      if (mesh.isInstancedMesh) {
        // The instance buffers and their disposal listener belong to the real mesh.
        mesh.material = staging;
        mesh.visible = true;
        mesh.frustumCulled = false;
        mesh.layers.mask = camera.layers.mask;
        renderer.render(mesh, camera);
      } else {
        proxy.layers.mask = camera.layers.mask;
        proxy.geometry = geometry;
        renderer.render(scene, camera);
      }
      return !renderer.getContext().isContextLost();
    } finally {
      proxy.geometry = null;
      mesh.material = material;
      mesh.layers.mask = mask;
      mesh.visible = visible;
      mesh.frustumCulled = frustumCulled;
      geometry.setDrawRange(start, count);
      shadows.autoUpdate = autoUpdate;
      shadows.needsUpdate = needsUpdate;
      renderer.setRenderTarget(previous);
    }
  };
}
