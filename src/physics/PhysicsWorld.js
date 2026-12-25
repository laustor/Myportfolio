import * as CANNON from 'cannon-es';

/**
 * Manages the cannon-es physics world, contact materials, expanded ground box,
 * sleeping optimization, static/dynamic body syncing, and collision dispatch.
 */
export class PhysicsWorld {
  constructor() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, -18, 0);
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    this.world.defaultContactMaterial.friction = 0.35;
    this.world.defaultContactMaterial.restitution = 0.15;

    this.groundMaterial = new CANNON.Material('ground');
    this.rampMaterial = new CANNON.Material('ramp');
    this.wheelMaterial = new CANNON.Material('wheel');
    this.propMaterial = new CANNON.Material('prop');
    this.chassisMaterial = new CANNON.Material('chassis');

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.wheelMaterial, this.groundMaterial, {
        friction: 0.45,
        restitution: 0.0,
        contactEquationStiffness: 1e6,
      })
    );

    // Ultra-slick ramp surface so chassis never snags when climbing stunt ramps
    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.chassisMaterial, this.rampMaterial, {
        friction: 0.01,
        restitution: 0.0,
      })
    );

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.propMaterial, this.groundMaterial, {
        friction: 0.55,
        restitution: 0.18,
      })
    );

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.chassisMaterial, this.propMaterial, {
        friction: 0.3,
        restitution: 0.25,
      })
    );

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.chassisMaterial, this.groundMaterial, {
        friction: 0.25,
        restitution: 0.05,
      })
    );

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.propMaterial, this.propMaterial, {
        friction: 0.5,
        restitution: 0.15,
      })
    );

    // Expanded thick static box ground (ensures reliable RaycastVehicle wheel raycasts in SAPBroadphase)
    this.groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(300, 2, 300)),
      material: this.groundMaterial,
    });
    this.groundBody.position.set(0, -2, 0);
    this.world.addBody(this.groundBody);

    /** @type {Array<{mesh: import('three').Object3D, body: CANNON.Body}>} */
    this.syncList = [];
  }

  registerDynamic(mesh, body) {
    body.allowSleep = true;
    body.sleepSpeedLimit = 0.15;
    body.sleepTimeLimit = 0.6;
    // CRITICAL: sync interpolated transforms AND visual mesh immediately so sleeping
    // bodies render at their exact spawn position instead of (0, 0, 0)!
    body.interpolatedPosition.copy(body.position);
    body.interpolatedQuaternion.copy(body.quaternion);
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    this.world.addBody(body);
    this.syncList.push({ mesh, body });
  }

  /**
   * Resets a dynamic body + its linked visual mesh cleanly (even when sleeping).
   */
  resetDynamicBody(body, mesh, pos, rotY = 0) {
    body.position.set(pos.x, pos.y, pos.z);
    body.velocity.set(0, 0, 0);
    body.angularVelocity.set(0, 0, 0);
    body.quaternion.setFromEuler(0, rotY, 0);
    body.interpolatedPosition.copy(body.position);
    body.interpolatedQuaternion.copy(body.quaternion);
    if (mesh) {
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
    }
  }

  addStaticBox({ size, position, rotationY = 0, rotationX = 0, rotationZ = 0, friction = 0.5 }) {
    const body = new CANNON.Body({
      type: CANNON.Body.STATIC,
      material: this.groundMaterial,
      shape: new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2)),
    });
    body.position.set(position.x, position.y, position.z);
    body.quaternion.setFromEuler(rotationX, rotationY, rotationZ);
    if (friction !== 0.5) {
      body.material = new CANNON.Material({ friction, restitution: 0.05 });
    }
    this.world.addBody(body);
    return body;
  }

  addStaticCylinder({ radiusTop, radiusBottom, height, segments = 10, position }) {
    const body = new CANNON.Body({
      type: CANNON.Body.STATIC,
      material: this.groundMaterial,
      shape: new CANNON.Cylinder(radiusTop, radiusBottom, height, segments),
    });
    body.position.set(position.x, position.y, position.z);
    this.world.addBody(body);
    return body;
  }

  step(dt) {
    const fixedDt = 1 / 60;
    const clampedDt = Math.min(dt, 0.05);
    this.world.step(fixedDt, clampedDt, 3);

    for (let i = 0; i < this.syncList.length; i++) {
      const item = this.syncList[i];
      if (item.body.sleepState === CANNON.Body.SLEEPING) continue;
      item.mesh.position.copy(item.body.interpolatedPosition);
      item.mesh.quaternion.copy(item.body.interpolatedQuaternion);
    }
  }
}
