import { matchMinhStep, MINH_STRIDE } from '../player/minhRun';
import { slingClips } from '../player/slingMotion';
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clonePlayer } from '../player/clonePlayer.js';
import { outfit } from './vangia/outfit';
import { useStore } from '../store/useStore';
import { LIGHTHOUSE_WORLD, STAIRS, advanceLighthousePlayer, footGroundAt, getSpiralPose, onRotundaSteps } from './lighthouse/layout';
import { avatarUrl, MODEL_URLS } from './models';
import { campusCameraDistance, campusCanWalk, campusGroundAt } from './campusCollision';
import { createAvatarMotion } from '../player/avatarMotion';
import { createPortMotion, placeShoulder, stepPortMotion } from './vangia/shoulder';
import { clearsSpeakers } from './vangia/behavior';
import { crowdPositions } from './vangia/passengers';
import { polishAvatar } from './vangia/skin';
import { movementHeading, firstPersonHeading, rebaseMovementHeading, followHeading, manualStairStep, stepSpeed } from '../player/thirdPersonMovement';

const BASE_CAMERA_FOV = 52;
const WALK_CAMERA_FOV = 66;
const FIRST_PERSON_FOV = 72;

// Phần cảnh còn trống bên trên (hoặc bên trái) khung lời thoại. Giữ cả mặt và đạo cụ trong hình.
function frameSpeaker(camera, { width, height }, item, { eye, target, direction }) {
  const side = height <= 520 && width > height;
  const panel = side ? 0 : Math.min(height * .52, width <= 620 ? 285 : 234);
  const [x,y,z] = item.position;
  target.set(x, y + 1.0, z);
  direction.set(Math.sin(item.facing), .11, Math.cos(item.facing)).normalize();
  const distance = campusCameraDistance(target, direction, 2.35);
  eye.copy(target).addScaledVector(direction, distance);
  camera.position.copy(eye);
  camera.lookAt(target);
  const frameHeight = 1.68 * height / (height - panel);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(frameHeight / (2 * distance)));
  camera.setViewOffset(width, height, side ? width * .265 : 0, panel / 2, width, height);
}

const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'KeyE',
  'KeyV',
  'KeyQ',
  'KeyM',
  'Escape',
]);

export function CharacterController({ tourist = true }) {
  const group = useRef(null);
  const { camera, gl, size } = useThree();
  const portMotion = useMemo(createPortMotion, []);
  const touristUrl = useStore((state) => avatarUrl(state.avatarId));
  const { scene: sourceScene, animations } = useGLTF(tourist ? touristUrl : MODEL_URLS.student);
  const atPort=useStore(s=>s.worldScope==='vangia');
  const scene = useMemo(() => clonePlayer(sourceScene), [sourceScene]);
  useLayoutEffect(() => {
    if (atPort) return outfit(scene,'pack');
  }, [scene,atPort]);
  useEffect(()=>{
    if(useStore.getState().worldScope!=='vangia')return;
    const originals=new Map();
    scene.traverse(o=>{
      if(!o.isMesh || !['MAT_Hair','MAT_Skin'].includes(o.material.name))return;
      originals.set(o,o.material);
      o.material=o.material.clone();
      polishAvatar(o.material);
    });
    return ()=>originals.forEach((mat,o)=>{o.material.dispose();o.material=mat;});
  },[scene]);
  const motion = useMemo(() => tourist ? createAvatarMotion(scene) : null, [scene, tourist]);
  // Undo last frame's procedural pose before Drei advances the animation mixer.
  useFrame(() => motion?.restore(), -1);
  const minh = !!sourceScene.getObjectByName('Minh');
  const clips = useMemo(() => minh ? slingClips(animations, sourceScene, atPort) : animations,
    [animations, atPort, minh, sourceScene]);
  const { actions } = useAnimations(clips, group);
  const walking = useStore((state) => state.cameraMode === 'fps');
  const viewPerspective = useStore((state) => state.viewPerspective);
  const activeInteraction = useStore((state) => state.activeInteraction || state.vanGiaListOpen);
  const playerTeleport = useStore((state) => state.playerTeleport);

  const initSpawn =
    useStore.getState().worldScope === 'lighthouse'
      ? LIGHTHOUSE_WORLD.spawn.position
      : [1.5, 0, 6];

  const player = useRef({
    position: new THREE.Vector3(...initSpawn),
    facing: Math.PI,
    yaw: tourist ? Math.PI : 0,
    pitch: 0.22,
    distance: 5.5,
    keys: new Set(),
    pointer: null,
    jumpPressed: false,
    jumpHeld: false,
    lift: 0,
    jumpHeight: 0,
    cameraRadius: 5.5,
    moveSpeed: 0,
    clip: '',
    snap: true,
    positionTimer: 0,
  }).current;

  useEffect(() => () => {
    if (player.framedSpeaker) camera.clearViewOffset();
  }, [camera, player]);

  const scratch = useMemo(
    () => ({
      target: new THREE.Vector3(),
      eye: new THREE.Vector3(),
      direction: new THREE.Vector3(),
    }),
    [],
  );

  // Handle teleport requests
  useEffect(() => {
    if (!playerTeleport) return;
    const [tx, ty, tz] = playerTeleport.position;
    player.position.set(tx, ty, tz);
    if (typeof playerTeleport.yaw === 'number') {
      player.yaw = playerTeleport.yaw;
      player.facing = tourist ? playerTeleport.yaw : playerTeleport.yaw + Math.PI;
    }
    if (Number.isFinite(playerTeleport.pitch)) player.pitch = playerTeleport.pitch;
    player.lift = 0;
    player.jumpHeight = 0;
    player.snap = true;
    player.movementActive = false;
    player.moveSpeed = 0;
    stepPortMotion(portMotion, null, 0, 0, true);
    motion?.reset();
    if (group.current) {
      group.current.position.copy(player.position);
      group.current.rotation.y = player.facing;
    }
    useStore.getState().setPlayerPosition([tx, ty + 1.4, tz], true);
  }, [playerTeleport, player, tourist, motion, portMotion]);

  useEffect(() => {
    // Da bị đồ che thì ẩn, để da không lộ qua vải khi cử động:
    // bàn chân (Body_Feet) khi đi giày kín, cẳng chân (Body_Legs) khi mặc quần dài.
    let closedShoes = false;
    let longBottom = false;
    scene.traverse((child) => {
      if (!child.visible) return;
      if (child.name.startsWith('Shoes_') && !child.name.includes('sandal')) closedShoes = true;
      if (child.name.startsWith('Bottom_') && !child.name.includes('shorts')) longBottom = true;
    });
    scene.traverse((child) => {
      if (child.name.startsWith('Body_Feet')) child.visible = !closedShoes;
      if (child.name.startsWith('Body_Legs')) child.visible = !longBottom;
    });
    scene.traverse((child) => {
      if (!child.isMesh) return;
      const mat = Array.isArray(child.material) ? child.material[0] : child.material;
      const isLens = mat?.name === 'MAT_Glasses_Lens';
      child.castShadow = !isLens;
      child.receiveShadow = !isLens;
      if (isLens && mat) {
        mat.depthWrite = false;
        mat.needsUpdate = true;
      }
    });
  }, [scene]);

  useEffect(
    () => () => {
      Object.values(actions).forEach((action) => action?.stop());
      player.clip = '';
      motion?.reset();
    },
    [actions, player, motion],
  );

  useEffect(() => {
    if (activeInteraction) {
      player.keys.clear();
      player.pointer = null;
      player.movementActive = false;
      player.moveSpeed = 0;
    }
  }, [activeInteraction, player]);

  useEffect(() => {
    stepPortMotion(portMotion, null, 0, 0, true);
    player.moveSpeed = 0;
    if (!walking) return;
    player.snap = true;
    player.pitch = viewPerspective === 'first'
      ? THREE.MathUtils.clamp(player.pitch, -0.85, 0.85)
      : THREE.MathUtils.clamp(player.pitch, -0.25, 1.2);
  }, [viewPerspective, walking, player, portMotion]);

  useEffect(() => {
    if (!walking) return;
    const canvas = gl.domElement;
    player.snap = true;
    const previousTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const reset = () => {
      player.keys.clear();
      player.movementActive = false;
      player.moveSpeed = 0;
      player.jumpPressed = false;
      player.jumpHeld = false;
      stepPortMotion(portMotion, null, 0, 0, true);
      const pointer = player.pointer;
      player.pointer = null;
      if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    };
    const keyDown = (event) => {
      if (!MOVE_KEYS.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
      const st = useStore.getState();
      if (st.vanGiaListOpen) return;
      if (
        event.target instanceof HTMLElement &&
        (event.target.closest('input, select, textarea, [contenteditable]') ||
          (event.target.closest('button') &&
            (event.code === 'Space' || (st.worldScope !== 'vangia' && event.code !== 'KeyE' && event.code !== 'Escape'))))
      )
        return;
      if (event.code === 'Escape') {
        if (st.activeInteraction) {
          event.preventDefault();
          st.closeInteraction();
        }
        return;
      }
      if (event.code === 'KeyE') {
        if (!event.repeat) {
          event.preventDefault();
          st.triggerInteraction();
        }
        return;
      }
      if (st.activeInteraction) return;
      if (event.code === 'KeyQ' || event.code === 'KeyM') {
        if (st.worldScope !== 'vangia' || event.repeat) return;
        event.preventDefault();
        if (event.code === 'KeyM') st.setVanGiaListOpen(true);
        else if (st.viewPerspective === 'third') st.switchPortShoulder();
        return;
      }
      if (event.code === 'KeyV') {
        if (!event.repeat) {
          event.preventDefault();
          st.toggleViewPerspective();
        }
        return;
      }
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
      player.keys.add(event.code);
      if (event.code === 'Space' && !event.repeat) player.jumpPressed = true;
    };
    const keyUp = (event) => player.keys.delete(event.code);
    const pointerDown = (event) => {
      if (useStore.getState().activeInteraction) return;
      if (player.pointer || (event.pointerType === 'mouse' && event.button !== 0)) return;
      player.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event) => {
      const pointer = player.pointer;
      if (pointer?.id !== event.pointerId) return;
      const isFirst = useStore.getState().viewPerspective === 'first';
      player.yaw -= (event.clientX - pointer.x) * 0.006;
      player.pitch = THREE.MathUtils.clamp(
        player.pitch + (event.clientY - pointer.y) * 0.005,
        isFirst ? -0.85 : -0.25,
        isFirst ? 0.85 : 1.2,
      );
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const pointerEnd = (event) => {
      if (player.pointer?.id === event.pointerId) player.pointer = null;
    };
    const zoom = (event) => {
      player.distance = THREE.MathUtils.clamp(player.distance + event.deltaY * 0.006, 1.8, 11.5);
    };
    const events = [
      [window, 'keydown', keyDown],
      [window, 'keyup', keyUp],
      [window, 'blur', reset],
      [canvas, 'pointerdown', pointerDown],
      [canvas, 'pointermove', pointerMove],
      [canvas, 'pointerup', pointerEnd],
      [canvas, 'pointercancel', pointerEnd],
      [canvas, 'lostpointercapture', pointerEnd],
      [canvas, 'wheel', zoom],
    ];
    events.forEach(([target, name, handler]) => target.addEventListener(name, handler));
    return () => {
      events.forEach(([target, name, handler]) => target.removeEventListener(name, handler));
      canvas.style.touchAction = previousTouchAction;
      reset();
    };
  }, [walking, gl, player, portMotion]);

  useEffect(() => () => {
    if (camera.fov !== BASE_CAMERA_FOV) {
      camera.fov = BASE_CAMERA_FOV;
      camera.updateProjectionMatrix();
    }
  }, [camera]);

  useFrame((_, elapsed) => {
    if (!group.current) return;
    const dt = Math.min(elapsed, 0.05);
    const { position, keys } = player;
    const startX = position.x;
    const startZ = position.z;
    let clip = 'Idle';

    const state = useStore.getState();
    const isLighthouse = state.worldScope === 'lighthouse';
    const level = state.lighthouseLevel || 'ground';
    const hillStairs = isLighthouse && level === 'ground' &&
      position.x >= STAIRS.x0 - 0.15 && position.x <= STAIRS.x1 + 0.15 &&
      position.z >= STAIRS.z0 - 0.3 && position.z <= STAIRS.z1 + 0.3;
    const entryStairs = isLighthouse && level === 'ground' &&
      position.x > 2.5 && position.x < 6 && position.z > 4.1 && position.z < 5.7;
    const onStairs = hillStairs || entryStairs || (isLighthouse && (level === 'spiral' || onRotundaSteps(position.x, position.z)));
    const checkWalk = (x, z) => (state.worldScope !== 'vangia' ||
      (clearsSpeakers(position,x,z,state.portSpeakers) && clearsSpeakers(position,x,z,crowdPositions))) && campusCanWalk(position, x, z);
    const getGroundY = (x, z) =>
      isLighthouse
        ? LIGHTHOUSE_WORLD.groundAt(x, z, level, state.spiralProgress)
        : campusGroundAt(x, position.y, z) ?? position.y;

    const isFirstPerson = walking && state.viewPerspective === 'first';
    const overShoulder = state.worldScope === 'vangia' && !isFirstPerson;
    const booking=state.activeInteraction?.id==='counter';
    const speaker = state.activeInteraction?.dialogue || booking ? state.activeInteraction : null;
    // Giải phóng góc nhìn ngay trong khung kế tiếp, kể cả khi mở rồi đóng rất nhanh.
    if (player.framedSpeaker && !speaker) {
      camera.fov = isFirstPerson ? FIRST_PERSON_FOV : WALK_CAMERA_FOV;
      camera.clearViewOffset();
      player.framedSpeaker = false;
    }
    scene.visible = !isFirstPerson && !speaker;

    if (walking) {
      const { joystickInput, setPlayerPosition } = state;
      const locked = Boolean(state.activeInteraction || state.vanGiaListOpen);
      const axis = (positive, alternate, negative, other) =>
        Number(keys.has(positive) || keys.has(alternate)) -
        Number(keys.has(negative) || keys.has(other));
      const forward = locked ? 0 : axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown') + joystickInput.moveY;
      const right = locked ? 0 : axis('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft') + joystickInput.moveX;
      const magnitude = Math.hypot(forward, right);
      const inputHeading = isFirstPerson
        ? firstPersonHeading(player.yaw, forward, right)
        : movementHeading(player, player.yaw, forward, right, !!player.pointer);
      const running = !locked && (
        keys.has('ShiftLeft') ||
        keys.has('ShiftRight') ||
        (isLighthouse
          ? joystickInput.isRunning
          : Math.hypot(joystickInput.moveX, joystickInput.moveY) > 0.92)
      );

      // Cầu thang xoắn trong tháp.
      if (isLighthouse && level === 'spiral') {
        const stairInput = forward * state.spiralDirection;
        const { progress: nextT, exitLevel } = manualStairStep(state.spiralProgress, stairInput, dt, running);
        if (nextT !== state.spiralProgress || exitLevel) {
          const dir = Math.sign(stairInput);
          if (nextT !== state.spiralProgress) clip = 'Walk';
          const pose = getSpiralPose(nextT);
          position.set(pose.x, pose.y, pose.z);
          const moveYaw = dir > 0 ? pose.yawUp : pose.yawUp + Math.PI;
          player.facing = tourist ? moveYaw : moveYaw + Math.PI;
          if (isFirstPerson && !player.pointer) player.yaw = moveYaw;
          if (exitLevel) {
            state.finishSpiralClimb(exitLevel);
            rebaseMovementHeading(player, moveYaw, forward, right);
          } else {
            state.setSpiralState({ spiralProgress: nextT });
          }
        }
      } else if (isLighthouse) {
        const walkDelta = onStairs ? dt : Math.min(elapsed, 0.12);
        if (magnitude > 0.12) {
          const yaw = inputHeading;
          const speed = onStairs ? (hillStairs ? STAIRS.speed : 0.95) : level === 'balcony' ? 1.85 : running ? 4.8 : 2.8;
          const strength = (Math.min(magnitude, 1) - 0.12) / 0.88;
          const distance = speed * strength * walkDelta;
          const previousX = position.x;
          const previousZ = position.z;
          advanceLighthousePlayer(position, Math.sin(yaw) * distance, Math.cos(yaw) * distance, level);
          const movedX = position.x - previousX;
          const movedZ = position.z - previousZ;
          if (Math.hypot(movedX, movedZ) > 0.001) {
            clip = running && level !== 'balcony' && !onStairs ? 'Run' : 'Walk';
            if (isFirstPerson) {
              player.facing = tourist ? player.yaw : player.yaw + Math.PI;
            } else {
              const heading = Math.atan2(movedX, movedZ) + (tourist ? 0 : Math.PI) - player.facing;
              player.facing += Math.atan2(Math.sin(heading), Math.cos(heading)) * (1 - Math.exp(-16 * walkDelta));
            }
          }
        } else if (isFirstPerson) {
          player.facing = tourist ? player.yaw : player.yaw + Math.PI;
        }

        const groundY = getGroundY(position.x, position.z);
        const previousBase = position.y - player.jumpHeight;
        if (!locked && (player.jumpPressed || (joystickInput.isJumping && !player.jumpHeld)) && player.jumpHeight === 0) {
          player.lift = 5.5;
        }
        player.jumpHeld = joystickInput.isJumping;
        player.jumpPressed = false;
        if (player.lift !== 0 || player.jumpHeight > 0) {
          player.jumpHeight = Math.max(0, player.jumpHeight + player.lift * dt);
          player.lift = player.jumpHeight > 0 ? player.lift - 18 * dt : 0;
        }
        const base = THREE.MathUtils.lerp(previousBase, groundY, 1 - Math.exp(-23 * walkDelta));
        position.y = (Math.abs(base - groundY) < 0.002 ? groundY : base) + player.jumpHeight;
      } else {
        const targetSpeed = magnitude > 0.12
          ? (tourist ? (running ? 5.2 : 2.6) : running ? 7.2 : 3.8) * Math.min(magnitude, 1)
          : 0;
        if (overShoulder) {
          stepPortMotion(portMotion, inputHeading, targetSpeed, dt, locked);
          player.moveSpeed = Math.hypot(portMotion.vx, portMotion.vz);
        } else {
          player.moveSpeed = stepSpeed(player.moveSpeed, targetSpeed, dt);
        }
        if ((overShoulder || magnitude > 0.12) && player.moveSpeed > 0.05) {
          const yaw = overShoulder ? Math.atan2(portMotion.dx, portMotion.dz) : inputHeading;
          const distance = player.moveSpeed * dt;
          const x = position.x + (overShoulder ? portMotion.dx : Math.sin(yaw) * distance);
          const z = position.z + (overShoulder ? portMotion.dz : Math.cos(yaw) * distance);
          let moved = false;
          if (checkWalk(x, z)) {
            position.x = x;
            position.z = z;
            moved = true;
          } else {
            if (checkWalk(x, position.z)) {
              position.x = x;
              moved = true;
            }
            if (checkWalk(position.x, z)) {
              position.z = z;
              moved = true;
            }
          }
          if (overShoulder) {
            if (position.x === startX) portMotion.vx = 0;
            if (position.z === startZ) portMotion.vz = 0;
            player.moveSpeed = Math.hypot(portMotion.vx, portMotion.vz);
            if (moved && player.moveSpeed > .27) clip = player.moveSpeed > 3.45 ? 'Run' : 'Walk';
          } else if (moved) clip = running ? 'Run' : 'Walk';
          if (isFirstPerson) {
            player.facing = tourist ? player.yaw : player.yaw + Math.PI;
          } else {
            const targetFacing = tourist ? yaw : yaw + Math.PI;
            const rotation = targetFacing - player.facing;
            player.facing +=
              Math.atan2(Math.sin(rotation), Math.cos(rotation)) * (1 - Math.exp(-14 * dt));
          }
        } else if (isFirstPerson) {
          player.facing = tourist ? player.yaw : player.yaw + Math.PI;
        }

        const groundY = getGroundY(position.x, position.z);
        const touchJump = !locked && joystickInput.isJumping && !player.jumpHeld;
        if ((!locked && (player.jumpPressed || touchJump)) && Math.abs(position.y - groundY) < 0.08) {
          player.lift = 5.5;
        }
        player.jumpPressed = false;
        player.jumpHeld = joystickInput.isJumping;
        if (player.lift > 0 || position.y > groundY + 0.05) {
          position.y = Math.max(groundY, position.y + player.lift * dt);
          player.lift = position.y > groundY ? player.lift - 18 * dt : 0;
        } else {
          // Bám mượt theo từng bậc cầu thang sườn đồi
          position.y = THREE.MathUtils.lerp(position.y, groundY, 1 - Math.exp(-22 * dt));
        }
      }

      const { target, eye, direction } = scratch;
      const desiredFov = isFirstPerson ? FIRST_PERSON_FOV : WALK_CAMERA_FOV;
      if (!speaker && !overShoulder && Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-10 * dt));
        camera.updateProjectionMatrix();
      }

      if (speaker) {
        if(booking){
          camera.position.set(4.12,1.64,41.87);
          camera.lookAt(4.45,1.36,43.56);
          const portrait=size.width<760 && size.height>=size.width;
          camera.fov=portrait?45:33;
          camera.setViewOffset(size.width,size.height,
            portrait ? 0 : size.width*(size.width>=760 ? .18 : .25),portrait ? size.height*.248 : 0,
            size.width,size.height);
        }else frameSpeaker(camera, size, speaker, scratch);
        player.framedSpeaker = true;
        player.snap = true;
      } else if (isFirstPerson) {
        eye.set(position.x, position.y + 1.56, position.z);
        target.set(
          eye.x + Math.sin(player.yaw) * Math.cos(player.pitch),
          eye.y - Math.sin(player.pitch),
          eye.z + Math.cos(player.yaw) * Math.cos(player.pitch),
        );
        camera.position.copy(eye);
        player.snap = false;
        camera.lookAt(target);
      } else if (overShoulder) {
        if (forward > .12 && player.moveSpeed > .3 && Math.abs(right) < .12) {
          player.yaw = followHeading(player.yaw, player.facing, dt, !!player.pointer);
        }
        const fov = placeShoulder(portMotion, player, state.portShoulder, camera.aspect,
          dt, campusCameraDistance, eye, target);
        if (Math.abs(camera.fov - fov) > .015) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
        scene.visible = portMotion.radius > .84;
        camera.position.copy(eye);
        camera.lookAt(target);
        player.snap = false;
      } else {
        if (Math.hypot(position.x - startX, position.z - startZ) > 0.0001) {
          player.yaw = followHeading(player.yaw, player.facing - (tourist ? 0 : Math.PI), dt, !!player.pointer);
        }
        target.copy(position);
        target.y += 1.38;
        direction.set(
          -Math.sin(player.yaw) * Math.cos(player.pitch),
          Math.sin(player.pitch),
          -Math.cos(player.yaw) * Math.cos(player.pitch),
        );

        const clearDistance = isLighthouse
          ? LIGHTHOUSE_WORLD.cameraDistance(target, direction, player.distance, level)
          : campusCameraDistance(target, direction, player.distance);
        if (player.snap || clearDistance < player.cameraRadius) player.cameraRadius = clearDistance;
        else player.cameraRadius = THREE.MathUtils.lerp(player.cameraRadius, clearDistance, 1 - Math.exp(-8 * dt));
        const distance = player.cameraRadius;

        eye.copy(target).addScaledVector(direction, distance);
        const eyeGroundY = getGroundY(eye.x, eye.z);
        if (level !== 'spiral' && eye.y < eyeGroundY + 0.6) {
          eye.y = eyeGroundY + 0.6;
        }
        if (player.snap || distance < player.distance - 0.01) camera.position.copy(eye);
        else camera.position.lerp(eye, 1 - Math.exp(-10 * dt));
        player.snap = false;
        camera.lookAt(target);
      }

      player.positionTimer += dt;
      if (player.positionTimer >= 0.08) {
        player.positionTimer = 0;
        if (state.worldScope === 'vangia' && Math.abs(state.vanGiaYaw - player.yaw) > 0.01) {
          useStore.setState({ vanGiaYaw: player.yaw });
        }
        const previous = state.playerPosition;
        if (
          previous[0] !== position.x ||
          previous[1] !== position.y + 1.4 ||
          previous[2] !== position.z
        ) {
          setPlayerPosition([position.x, position.y + 1.4, position.z]);
        }
      }
    } else if (Math.abs(camera.fov - BASE_CAMERA_FOV) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, BASE_CAMERA_FOV, 1 - Math.exp(-8 * dt));
      camera.updateProjectionMatrix();
    }

    if (clip !== player.clip && actions[clip]) {
      actions[player.clip]?.fadeOut(0.18);
      actions[clip].reset().fadeIn(0.18).play();
      if (minh) matchMinhStep(actions[player.clip], actions[clip]);
      player.clip = clip;
    }
    group.current.position.copy(position);
    group.current.rotation.y = player.facing;
    const movementDelta = isLighthouse && !onStairs ? Math.min(elapsed, 0.12) : dt;
    const speed = Math.hypot(position.x - startX, position.z - startZ) / Math.max(movementDelta, 0.001);
    if (actions[clip] && clip !== 'Idle') {
      const runSpeed = minh && clip === 'Run' ? MINH_STRIDE / actions[clip].getClip().duration : 4.8;
      const baseSpeed = clip === 'Run' ? runSpeed : onStairs ? 1.4 : 2.6;
      actions[clip].setEffectiveTimeScale(THREE.MathUtils.clamp(speed / baseSpeed, 0.45, 1.5));
    }
    group.current.updateWorldMatrix(true, true);
    const current = useStore.getState();
    const currentLevel = current.lighthouseLevel || 'ground';
    const airborne = isLighthouse
      ? player.jumpHeight > 0.005 || player.lift > 0
      : player.lift !== 0;
    motion?.update({
      dt,
      airborne,
      moving: walking && speed > 0.05,
      stairStride: onStairs && currentLevel === level ? (hillStairs ? STAIRS.stride : 0.32) : null,
      runWeight: actions.Run?.isRunning() ? actions.Run.getEffectiveWeight() : 0,
      groundAt: (x, z) => isLighthouse
        ? footGroundAt(x, z, currentLevel, current.spiralProgress)
        : campusGroundAt(x, position.y, z),
    });
  });

  return (
    <group ref={group} name={tourist ? 'Vinh_Thuc_Tourist' : 'Student_Character'}>
      <primitive object={scene} />
    </group>
  );
}
