import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

"use strict";

/* ========================================
   ROBO MARKERLESS WEB AR
   STEP M2.3 - CAMERA SYSTEM
======================================== */

console.log("=== ROBO MARKERLESS SYSTEM ===");


/* 01 - HTML ELEMENTS */

const cameraFeed =
    document.getElementById("camera-feed");

const startScreen =
    document.getElementById("start-screen");

const startButton =
    document.getElementById("btn-start-ar");

const loadingMessage =
    document.getElementById("loading-message");

const statusText =
    document.getElementById("tracking-status");


/* 02 - SYSTEM STATE */

const state = {

    cameraReady: false,

    cameraStream: null,

    isStarting: false,

    hasError: false

};


/* 03 - STATUS SYSTEM */

function setStatus(message, isError = false) {

    statusText.textContent = message;

    statusText.classList.toggle(
        "status-error",
        isError
    );

    console.log("[ROBO]", message);

}


/* 04 - STOP CAMERA */

function stopCamera() {

    if (state.cameraStream) {

        state.cameraStream
            .getTracks()
            .forEach(track => track.stop());

    }

    cameraFeed.pause();

    cameraFeed.srcObject = null;

    state.cameraStream = null;

    state.cameraReady = false;

}


/* 05 - START CAMERA */

async function startCamera() {

    if (state.isStarting || state.cameraReady) {

        return;

    }

    state.isStarting = true;

    state.hasError = false;

    startButton.disabled = true;

    loadingMessage.textContent =
        "Requesting camera access...";

    setStatus("INITIALIZING CAMERA...");

    try {

        // Check browser security

        if (!window.isSecureContext) {

            throw new Error(
                "Camera requires HTTPS or localhost."
            );

        }

        // Check camera API

        if (!navigator.mediaDevices?.getUserMedia) {

            throw new Error(
                "Camera API is not available."
            );

        }

        // Request camera

        const stream =
            await navigator.mediaDevices.getUserMedia({

                audio: false,

                video: {

                    facingMode: {
                        ideal: "environment"
                    },

                    width: {
                        ideal: 1280
                    },

                    height: {
                        ideal: 720
                    },

                    frameRate: {
                        ideal: 30,
                        max: 30
                    }

                }

            });

        state.cameraStream = stream;


        // Configure video

        cameraFeed.muted = true;

        cameraFeed.playsInline = true;

        cameraFeed.srcObject = stream;

        await cameraFeed.play();


        // Camera verification

        state.cameraReady = true;

        const videoTrack =
            stream.getVideoTracks()[0];

        console.log("Camera: READY");

        console.log(
            "Camera Settings:",
            videoTrack.getSettings()
        );

        console.log(
            "Video Resolution:",
            cameraFeed.videoWidth,
            cameraFeed.videoHeight
        );


        // Hide start screen

        startScreen.classList.add("hidden");

setStatus("CAMERA ONLINE");

// Initialize Three.js

initThreeScene();

startThreeLoop();

setStatus("3D SCENE READY");

// Load ROBO models

await loadRoboAssets();

if (state.assetsReady) {

    const animationOK = initRoboAnimations();

    if (animationOK) {

        const interactionOK =
            initInteractionSystem();

        loadingMessage.textContent =
            interactionOK
                ? "ROBO system connected"
                : "Interaction system error";

    } else {

        loadingMessage.textContent =
            "ROBO animation error";

    }

} else {

    loadingMessage.textContent =
        "ROBO assets failed to load";

}


        // Handle unexpected camera disconnection

        videoTrack.addEventListener("ended", () => {

            stopCamera();

            state.hasError = true;

            startScreen.classList.remove("hidden");

            setStatus("CAMERA DISCONNECTED", true);

            loadingMessage.textContent =
                "Camera disconnected. Please try again.";

        });

    } catch (error) {

        stopCamera();

        state.hasError = true;

        console.error("CAMERA ERROR:", error);

        let message = error.message;

        if (error.name === "NotAllowedError") {

            message =
                "Camera permission denied. Please allow camera access.";

        } else if (error.name === "NotFoundError") {

            message =
                "No camera was found.";

        } else if (error.name === "NotReadableError") {

            message =
                "Camera is unavailable or being used by another application.";

        }

        startScreen.classList.remove("hidden");

        loadingMessage.textContent = message;

        setStatus("CAMERA ERROR", true);

    } finally {

        state.isStarting = false;

        startButton.disabled = false;

    }

}


/* 06 - BUTTON EVENT */

startButton.addEventListener(
    "click",
    startCamera
);


/* 07 - CAMERA CLEANUP */

window.addEventListener("pagehide", () => {

    stopCamera();

    startScreen.classList.remove("hidden");

    loadingMessage.textContent =
        "Camera permission required";

    setStatus("SYSTEM STANDBY");

});


/* 08 - SYSTEM REPORT */

window.roboReport = function () {

    console.log("=== ROBO SYSTEM REPORT ===");

    console.table({

        SecureContext:
            window.isSecureContext,

        CameraAPI:
            !!navigator.mediaDevices?.getUserMedia,

        CameraReady:
            state.cameraReady,

        CameraWidth:
            cameraFeed.videoWidth,

        CameraHeight:
            cameraFeed.videoHeight,

        ViewportWidth:
            window.innerWidth,

        ViewportHeight:
            window.innerHeight,

        ErrorDetected:
            state.hasError

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Camera System: INITIALIZED");

/* ========================================
   STEP M2.4 - THREE.JS SCENE
======================================== */


/* 01 - THREE.JS ELEMENT */

const arContainer =
    document.getElementById("ar-container");


/* 02 - THREE.JS VARIABLES */

let scene = null;

let camera = null;

let renderer = null;

let testCube = null;

let animationFrameId = null;

let lastFrameTime = null;


/* 03 - SCENE STATE */

state.sceneReady = false;


/* 04 - CREATE THREE.JS SCENE */

function initThreeScene() {

    if (state.sceneReady) {

        return;

    }

    console.log("=== INITIALIZING 3D SCENE ===");


    // Create Scene

    scene = new THREE.Scene();


    // Create Perspective Camera

    camera = new THREE.PerspectiveCamera(

        45,

        1,

        0.01,

        100

    );

    camera.position.set(

        0,

        1.2,

        3.5

    );

    camera.lookAt(

        0,

        0.5,

        0

    );


    // Create WebGL Renderer

    renderer = new THREE.WebGLRenderer({

        alpha: true,

        antialias: true,

        powerPreference: "high-performance"

    });


    // Transparent background

    renderer.setClearColor(

        0x000000,

        0

    );


    // Mobile performance

    renderer.setPixelRatio(

        Math.min(

            window.devicePixelRatio || 1,

            2

        )

    );


    // Color management

    renderer.outputColorSpace =
        THREE.SRGBColorSpace;

    renderer.toneMapping =
        THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.0;


    // Add renderer to HTML

    arContainer.appendChild(

        renderer.domElement

    );


    /* 05 - LIGHTING */


    // Ambient Light

    const ambientLight =
        new THREE.AmbientLight(

            0xffffff,

            0.6

        );

    scene.add(ambientLight);


    // Key Light

    const keyLight =
        new THREE.DirectionalLight(

            0xffffff,

            1.2

        );

    keyLight.position.set(

        1,

        3,

        4

    );

    scene.add(keyLight);


    // Fill Light

    const fillLight =
        new THREE.DirectionalLight(

            0xa5f3fc,

            0.4

        );

    fillLight.position.set(

        -2,

        1,

        2

    );

    scene.add(fillLight);


    /* 06 - TEST CUBE */

    const geometry =
        new THREE.BoxGeometry(

            0.65,

            0.65,

            0.65

        );

    const material =
        new THREE.MeshStandardMaterial({

            color: 0x00d9ff,

            roughness: 0.35,

            metalness: 0.2

        });

    testCube = new THREE.Mesh(

        geometry,

        material

    );

    testCube.position.set(

        0,

        0.5,

        0

    );

    testCube.rotation.set(

        0.2,

        0.4,

        0

    );

    scene.add(testCube);


    /* 07 - SCENE VERIFICATION */

    resizeThreeScene();

    state.sceneReady = true;

    console.log("Three.js Version:", THREE.REVISION);

    console.log("Scene: READY");

    console.log("Perspective Camera: READY");

    console.log("WebGL Renderer: READY");

    console.log("Lighting: READY");

    console.log("Test Cube: READY");


    /* 08 - START RENDERING */

    startThreeLoop();

}


/* 09 - RESPONSIVE VIEWPORT */

function resizeThreeScene() {

    if (!renderer || !camera) {

        return;

    }

    const width =
        arContainer.clientWidth;

    const height =
        arContainer.clientHeight;

    if (width === 0 || height === 0) {

        return;

    }

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(

        width,

        height,

        false

    );

}


/* 10 - ANIMATION LOOP */

function animateThreeScene(time) {

    animationFrameId = null;

    if (!state.cameraReady || !state.sceneReady) {

        lastFrameTime = null;

        return;

    }

    const deltaTime =
        lastFrameTime === null
            ? 0
            : Math.min(
                (time - lastFrameTime) / 1000,
                0.05
            );

    lastFrameTime = time;


    // Rotate test cube

    if (testCube) {

        testCube.rotation.y +=

            deltaTime * 0.8;

    }


    // Update ROBO animations

updateRoboAnimations(deltaTime);


// Render scene

renderer.render(

    scene,

    camera

);


    // Next frame

    animationFrameId =
        requestAnimationFrame(

            animateThreeScene

        );

}


/* 11 - START RENDER LOOP */

function startThreeLoop() {

    if (animationFrameId !== null) {

        return;

    }

    lastFrameTime = null;

    animationFrameId =
        requestAnimationFrame(

            animateThreeScene

        );

}


/* 12 - STOP RENDER LOOP */

function stopThreeLoop() {

    if (animationFrameId !== null) {

        cancelAnimationFrame(

            animationFrameId

        );

    }

    animationFrameId = null;

    lastFrameTime = null;

}


/* 13 - WINDOW RESIZE */

window.addEventListener(

    "resize",

    resizeThreeScene

);

const sceneResizeObserver =
    new ResizeObserver(

        resizeThreeScene

    );

sceneResizeObserver.observe(

    arContainer

);


/* 14 - PAGE CLEANUP */

window.addEventListener(

    "pagehide",

    stopThreeLoop

);


console.log("ROBO Three.js System: INITIALIZED");

/* ========================================
   STEP M2.5 - 3D ASSET LOADING
======================================== */


/* 01 - MODEL VARIABLES */

const gltfLoader = new GLTFLoader();

let roboAssembly = null;

let roboPosition = null;

let roboCharacter = null;

let chargingDock = null;

let energyVFX = null;

let robotClips = [];

let vfxClips = [];


/* 02 - ASSET STATE */

state.assetsReady = false;

state.assetsLoading = false;

state.robotLoaded = false;

state.dockLoaded = false;

state.vfxLoaded = false;


/* 03 - ASSET PATHS */

const assetPaths = {

    robot:
        "./assets/models/ROBO_Character_Fixed.glb",

    dock:
        "./assets/models/ROBO_ChargingDock.glb",

    vfx:
        "./assets/models/ROBO_EnergyVFX_Final.glb"

};


/* 04 - LOAD SINGLE GLB */

async function loadGLB(path, label) {

    console.log("Loading:", label);

    const gltf = await gltfLoader.loadAsync(path);

    console.log(label + ": LOADED");

    console.log(
        label + " Animation Clips:",
        gltf.animations.map(clip => clip.name)
    );

    return gltf;

}


/* 05 - LOAD ALL ROBO ASSETS */

async function loadRoboAssets() {

    if (state.assetsReady) {

        return;

    }

    if (state.assetsLoading) {

        return;

    }

    state.assetsLoading = true;

    setStatus("LOADING ROBO ASSETS...");

    console.log("=== ROBO ASSET LOADING ===");

    try {

        // Load the three GLB files

        const [
            robotGLTF,
            dockGLTF,
            vfxGLTF
        ] = await Promise.all([

            loadGLB(
                assetPaths.robot,
                "ROBO Character"
            ),

            loadGLB(
                assetPaths.dock,
                "Charging Dock"
            ),

            loadGLB(
                assetPaths.vfx,
                "Energy VFX"
            )

        ]);


        /* 06 - CREATE ASSEMBLY */

        roboAssembly = new THREE.Group();

        roboAssembly.name = "ROBO_Assembly";

        roboAssembly.position.set(0, 0, 0);

        roboAssembly.rotation.set(0, 0, 0);

        roboAssembly.scale.setScalar(1);


        /* 07 - CHARGING DOCK */

        chargingDock = dockGLTF.scene;

        chargingDock.name = "Charging_Dock";

        roboAssembly.add(chargingDock);

        state.dockLoaded = true;


        /* 08 - ROBO POSITION GROUP */

        roboPosition = new THREE.Group();

        roboPosition.name = "ROBO_Position";

        roboPosition.position.set(
            0,
            0.228067,
            0
        );

        roboAssembly.add(roboPosition);


        /* 09 - ROBO CHARACTER */

        roboCharacter = robotGLTF.scene;

        roboCharacter.name = "ROBO_Character";

        roboPosition.add(roboCharacter);

        robotClips = robotGLTF.animations;

        state.robotLoaded = true;


        /* 10 - ENERGY VFX */

        energyVFX = vfxGLTF.scene;

        energyVFX.name = "Energy_VFX";

        energyVFX.visible = false;

        roboAssembly.add(energyVFX);

        vfxClips = vfxGLTF.animations;

        state.vfxLoaded = true;


        /* 11 - ADD ASSEMBLY TO SCENE */

        scene.add(roboAssembly);


        /* 12 - REMOVE TEST CUBE */

        if (testCube) {

            scene.remove(testCube);

            testCube.geometry.dispose();

            testCube.material.dispose();

            testCube = null;

        }


        /* 13 - CAMERA COMPOSITION */

        camera.position.set(
    0,
    1.0,
    3.0
);

camera.lookAt(
    0,
    0.25,
    0
);

resizeThreeScene();

        /* 14 - ASSET VERIFICATION */

        state.assetsReady = true;

        console.log("ROBO Assembly: READY");

        console.log(
            "Robot Animation:",
            robotClips.map(clip => clip.name)
        );

        console.log(
            "VFX Animation:",
            vfxClips.map(clip => clip.name)
        );

        console.log(
            "Energy VFX Visible:",
            energyVFX.visible
        );

        console.log(
            "3D Asset Loading: PASS"
        );

        setStatus("ROBO ASSETS READY");

    } catch (error) {

        state.hasError = true;

        state.assetsReady = false;

        console.error(
            "ROBO ASSET ERROR:",
            error
        );

        setStatus(
            "ASSET LOADING ERROR",
            true
        );

    } finally {

        state.assetsLoading = false;

    }

}


/* 15 - ASSET REPORT */

window.roboAssetReport = function () {

    console.log("=== ROBO ASSET REPORT ===");

    console.table({

        CameraReady:
            state.cameraReady,

        SceneReady:
            state.sceneReady,

        RobotLoaded:
            state.robotLoaded,

        DockLoaded:
            state.dockLoaded,

        VFXLoaded:
            state.vfxLoaded,

        AssetsReady:
            state.assetsReady,

        RobotAnimation:
            robotClips.some(
                clip => clip.name === "Scene"
            ),

        PowerUpAnimation:
            vfxClips.some(
                clip => clip.name === "PowerUp"
            ),

        VFXVisible:
            energyVFX?.visible,

        ErrorDetected:
            state.hasError

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Asset System: INITIALIZED");

/* ========================================
   STEP M2.6 - ANIMATION SYSTEM
======================================== */


/* 01 - ANIMATION VARIABLES */

let robotMixer = null;

let robotAction = null;

let vfxMixer = null;

let vfxAction = null;


/* 02 - ANIMATION STATE */

state.animationReady = false;

state.robotAnimationReady = false;

state.vfxAnimationReady = false;

state.powerUpPlaying = false;


/* 03 - INITIALIZE ANIMATION */

function initRoboAnimations() {

    if (state.animationReady) {

        return true;

    }

    if (!state.assetsReady) {

        console.warn("ROBO assets are not ready.");

        return false;

    }

    console.log("=== ROBO ANIMATION SYSTEM ===");


    /* 04 - FIND ANIMATION CLIPS */

    const robotClip = robotClips.find(

        clip => clip.name === "Scene"

    );

    const powerUpClip = vfxClips.find(

        clip => clip.name === "PowerUp"

    );


    if (!robotClip || !powerUpClip) {

        console.error("Required animation clip not found.");

        setStatus("ANIMATION ERROR", true);

        return false;

    }


    /* 05 - ROBOT ANIMATION MIXER */

    robotMixer = new THREE.AnimationMixer(

        roboCharacter

    );

    robotAction = robotMixer.clipAction(

        robotClip

    );

    robotAction.setLoop(

        THREE.LoopRepeat,

        Infinity

    );

    robotAction.clampWhenFinished = false;

    robotAction.setEffectiveTimeScale(1);

    robotAction.reset();

    robotAction.play();

    state.robotAnimationReady = true;

    console.log("Robot Animation: READY");

    console.log("Robot Clip:", robotClip.name);

    console.log("Robot Duration:", robotClip.duration);


    /* 06 - ENERGY VFX ANIMATION MIXER */

    vfxMixer = new THREE.AnimationMixer(

        energyVFX

    );

    vfxAction = vfxMixer.clipAction(

        powerUpClip

    );

    vfxAction.setLoop(

        THREE.LoopOnce,

        1

    );

    vfxAction.clampWhenFinished = true;

    vfxAction.setEffectiveTimeScale(1);

    energyVFX.visible = false;

    state.vfxAnimationReady = true;

    console.log("VFX Animation: READY");

    console.log("VFX Clip:", powerUpClip.name);

    console.log("VFX Duration:", powerUpClip.duration);


    /* 07 - VFX FINISHED EVENT */

    vfxMixer.addEventListener(

        "finished",

        event => {

            if (event.action !== vfxAction) {

                return;

            }

            stopPowerUpAnimation();

            console.log("PowerUp Animation: FINISHED");

        }

    );


    /* 08 - ANIMATION READY */

    state.animationReady = true;

    setStatus("ROBO ANIMATION READY");

    console.log("Animation System: PASS");

    return true;

}


/* 09 - PLAY ROBOT ANIMATION */

function playRobotAnimation() {

    if (!robotAction) {

        return;

    }

    robotAction.enabled = true;

    robotAction.paused = false;

    robotAction.play();

    console.log("Robot Animation: PLAYING");

}


/* 10 - PAUSE ROBOT ANIMATION */

function pauseRobotAnimation() {

    if (!robotAction) {

        return;

    }

    robotAction.paused = true;

    console.log("Robot Animation: PAUSED");

}


/* 11 - RESET ROBOT ANIMATION */

function resetRobotAnimation() {

    if (!robotAction || !robotMixer) {

        return;

    }

    robotAction.reset();

    robotAction.play();

    robotMixer.update(0);

    console.log("Robot Animation: RESET");

}


/* 12 - PLAY POWER UP */

function playPowerUpAnimation() {

    if (

        !state.cameraReady ||

        !state.animationReady ||

        !vfxAction ||

        !energyVFX

    ) {

        return;

    }

    vfxAction.stop();

    vfxAction.reset();

    vfxAction.play();

    vfxMixer.update(0);

    energyVFX.visible = true;

    state.powerUpPlaying = true;

    setStatus("POWER UP ACTIVE");

    console.log("PowerUp Animation: PLAYING");

}


/* 13 - STOP POWER UP */

function stopPowerUpAnimation() {

    if (energyVFX) {

        energyVFX.visible = false;

    }

    if (vfxAction) {

        vfxAction.stop();

    }

    state.powerUpPlaying = false;

    if (state.cameraReady && state.animationReady) {

        setStatus("ROBO ANIMATION READY");

    }

}


/* 14 - ANIMATION UPDATE */

function updateRoboAnimations(deltaTime) {

    if (!state.animationReady) {

        return;

    }

    if (robotMixer) {

        robotMixer.update(deltaTime);

    }

    if (vfxMixer && state.powerUpPlaying) {

        vfxMixer.update(deltaTime);

    }

}


/* 15 - ANIMATION TEST COMMANDS */

window.roboPlay = playRobotAnimation;

window.roboPause = pauseRobotAnimation;

window.roboResetAnimation = resetRobotAnimation;

window.roboPowerUp = playPowerUpAnimation;

window.roboStopPowerUp = stopPowerUpAnimation;


/* 16 - ANIMATION REPORT */

window.roboAnimationReport = function () {

    console.log("=== ROBO ANIMATION REPORT ===");

    console.table({

        CameraReady:
            state.cameraReady,

        AssetsReady:
            state.assetsReady,

        AnimationReady:
            state.animationReady,

        RobotMixer:
            !!robotMixer,

        RobotAnimation:
            state.robotAnimationReady,

        RobotPlaying:
            robotAction?.isRunning() ?? false,

        RobotTime:
            robotAction?.time ?? 0,

        VFXMixer:
            !!vfxMixer,

        VFXAnimation:
            state.vfxAnimationReady,

        PowerUpPlaying:
            state.powerUpPlaying,

        VFXVisible:
            energyVFX?.visible ?? false

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Animation System: INITIALIZED");

/* ========================================
   STEP M3.1 - INTERACTION STATE SYSTEM
======================================== */


/* 01 - UI ELEMENTS */

const interactionPanel =
    document.getElementById("interaction-panel");

const systemStatusImage =
    document.getElementById("system-status-image");

const energyValue =
    document.getElementById("energy-value");

const energyFill =
    document.getElementById("energy-fill");

const interactionMessage =
    document.getElementById("interaction-message");

const btnActivate =
    document.getElementById("btn-activate");

const btnSpecial =
    document.getElementById("btn-special");

const btnPower =
    document.getElementById("btn-power");

const btnReset =
    document.getElementById("btn-reset");


/* 02 - SYSTEM MODES */

const ROBO_MODE = Object.freeze({

    STANDBY: "STANDBY",

    ONLINE: "ONLINE",

    POWER_UP: "POWER_UP"

});


/* 03 - INTERACTION STATE */

state.interactionReady = false;

state.mode = ROBO_MODE.STANDBY;

state.energy = 15;

state.isBusy = false;


/* 04 - STATUS IMAGE PATHS */

const statusImages = {

    STANDBY:
        "./assets/ui/UI_Status_Standby.png",

    ONLINE:
        "./assets/ui/UI_Status_Online.png",

    POWER_UP:
        "./assets/ui/UI_Status_PowerUp.png"

};


/* 05 - INTERACTION MESSAGE */

function setInteractionMessage(message) {

    interactionMessage.textContent = message;

}


/* 06 - ENERGY SYSTEM */

function setEnergy(value) {

    state.energy = Math.max(

        0,

        Math.min(100, Math.round(value))

    );

    energyValue.textContent =
        state.energy + "%";

    energyFill.style.width =
        state.energy + "%";

}


/* 07 - BUTTON VISIBILITY */

function updateInteractionButtons() {

    const isStandby =
        state.mode === ROBO_MODE.STANDBY;

    const isOnline =
        state.mode === ROBO_MODE.ONLINE;


    btnActivate.classList.toggle(

        "hidden",

        !isStandby

    );

    btnSpecial.classList.toggle(

        "hidden",

        isStandby

    );

    btnPower.classList.toggle(

        "hidden",

        isStandby

    );

    btnReset.classList.toggle(

        "hidden",

        isStandby

    );


    btnActivate.disabled =
        state.isBusy || !state.cameraReady;

    btnSpecial.disabled =
        state.isBusy ||
        !isOnline ||
        !state.cameraReady;

    btnPower.disabled =
        state.isBusy ||
        !isOnline ||
        !state.cameraReady;

    btnReset.disabled =
        !state.cameraReady;

}


/* 08 - BUSY STATE */

function setInteractionBusy(value) {

    state.isBusy = Boolean(value);

    updateInteractionButtons();

}


/* 09 - SET ROBO MODE */

function setRoboMode(mode) {

    if (!Object.values(ROBO_MODE).includes(mode)) {

        console.warn("Invalid ROBO mode:", mode);

        return;

    }

    state.mode = mode;

    systemStatusImage.src = statusImages[mode];

    systemStatusImage.alt = mode;


    switch (mode) {

        case ROBO_MODE.STANDBY:

            setEnergy(15);

            setStatus("SYSTEM STANDBY");

            setInteractionMessage(
                "Awaiting activation..."
            );

            break;


        case ROBO_MODE.ONLINE:

            setEnergy(50);

            setStatus("SYSTEM ONLINE");

            setInteractionMessage(
                "Companion ready!"
            );

            break;


        case ROBO_MODE.POWER_UP:

            setEnergy(100);

            setStatus("POWER UP ACTIVE");

            setInteractionMessage(
                "Energy boost enabled!"
            );

            break;

    }

    updateInteractionButtons();

    console.log("ROBO Mode:", state.mode);

}


/* 10 - INITIALIZE INTERACTION SYSTEM */

function initInteractionSystem() {

    if (!state.cameraReady ||
        !state.animationReady) {

        console.warn(
            "Interaction system is not ready."
        );

        return false;

    }


    // Stop any active VFX

    stopPowerUpAnimation();


    // Return robot to first frame

    resetRobotAnimation();

    pauseRobotAnimation();


    // Reset interaction state

    state.isBusy = false;

    state.interactionReady = true;


    // Display interaction panel

    interactionPanel.classList.remove("hidden");


    // Initial mode

    setRoboMode(ROBO_MODE.STANDBY);


    console.log("=== ROBO INTERACTION SYSTEM ===");

    console.log("Interaction Panel: READY");

    console.log("System State: READY");

    console.log("Energy System: READY");

    console.log("Button Control: READY");

    console.log("Interaction System: PASS");

    return true;

}


/* 11 - HIDE UI WHEN CAMERA STOPS */

cameraFeed.addEventListener("pause", () => {

    interactionPanel.classList.add("hidden");

});


window.addEventListener("pagehide", () => {

    interactionPanel.classList.add("hidden");

    state.interactionReady = false;

});


/* 12 - INTERACTION REPORT */

window.roboInteractionReport = function () {

    console.log("=== ROBO INTERACTION REPORT ===");

    console.table({

        CameraReady:
            state.cameraReady,

        AssetsReady:
            state.assetsReady,

        AnimationReady:
            state.animationReady,

        InteractionReady:
            state.interactionReady,

        Mode:
            state.mode,

        Energy:
            state.energy + "%",

        Busy:
            state.isBusy,

        PanelVisible:
            !interactionPanel.classList.contains("hidden"),

        ActivateVisible:
            !btnActivate.classList.contains("hidden"),

        SpecialVisible:
            !btnSpecial.classList.contains("hidden"),

        PowerVisible:
            !btnPower.classList.contains("hidden"),

        ResetVisible:
            !btnReset.classList.contains("hidden"),

        RobotPlaying:
            robotAction?.isRunning() ?? false,

        VFXVisible:
            energyVFX?.visible ?? false

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Interaction System: INITIALIZED");

/* ========================================
   STEP M3.2 - ACTIVATE SYSTEM
======================================== */


/* 01 - ACTIVATE ROBO */

function activateRobo() {

    // Check system readiness

    if (

        !state.cameraReady ||

        !state.assetsReady ||

        !state.animationReady ||

        !state.interactionReady

    ) {

        console.warn("ROBO system is not ready.");

        return;

    }


    // Prevent repeated activation

    if (

        state.mode !== ROBO_MODE.STANDBY ||

        state.isBusy

    ) {

        return;

    }


    console.log("=== ROBO ACTIVATION ===");


    // Lock interaction temporarily

    setInteractionBusy(true);


    try {

        // Ensure Energy VFX is hidden

        stopPowerUpAnimation();


        // Start robot animation

        resetRobotAnimation();

        playRobotAnimation();


        // Change system mode

        setRoboMode(ROBO_MODE.ONLINE);


        // Display feedback

        setInteractionMessage(
            "Hello! Tap ROBO to interact."
        );


        console.log("ROBO Activation: SUCCESS");

        console.log("Robot Animation: ACTIVE");

        console.log("Energy Level:", state.energy);

        console.log("System Mode:", state.mode);


    } catch (error) {

        console.error(
            "ROBO ACTIVATION ERROR:",
            error
        );

        resetRobotAnimation();

        pauseRobotAnimation();

        setRoboMode(ROBO_MODE.STANDBY);

        setInteractionMessage(
            "Activation failed. Please try again."
        );

    } finally {

        // Unlock interaction

        setInteractionBusy(false);

    }

}


/* 02 - ACTIVATE BUTTON EVENT */

btnActivate.addEventListener(

    "click",

    activateRobo

);


/* 03 - ACTIVATE TEST COMMAND */

window.roboActivate = activateRobo;


console.log("ROBO Activate System: INITIALIZED");

/* ========================================
   STEP M3.3 - TAP ROBO INTERACTION
======================================== */


/* 01 - RAYCASTER */

const roboRaycaster = new THREE.Raycaster();

const roboPointer = new THREE.Vector2();


/* 02 - GREETING SETTINGS */

const GREETING_DURATION = 800;

const GREETING_ANGLE =
    THREE.MathUtils.degToRad(12);

let greetingPivot = null;

let greetingFrameId = null;

state.greetingCount = 0;


/* 03 - GET ROBOT MODEL */

function getGreetingRobot() {

    return robotAction?.getRoot() ?? null;

}


/* 04 - CREATE GREETING PIVOT */

function prepareGreetingPivot() {

    const robot = getGreetingRobot();

    if (!robot || !robot.parent) {

        console.warn("Greeting robot not found.");

        return false;

    }

    if (greetingPivot &&
        robot.parent === greetingPivot) {

        return true;

    }

    const originalParent = robot.parent;

    greetingPivot = new THREE.Group();

    greetingPivot.name = "ROBO_GreetingPivot";

    originalParent.add(greetingPivot);

    greetingPivot.add(robot);

    console.log("Greeting Pivot: READY");

    return true;

}


/* 05 - STOP GREETING */

function stopGreetingAnimation() {

    if (greetingFrameId !== null) {

        cancelAnimationFrame(greetingFrameId);

        greetingFrameId = null;

    }

    if (greetingPivot) {

        greetingPivot.rotation.z = 0;

    }

}


/* 06 - GREETING ANIMATION */

function greetRobo() {

    if (

        !state.cameraReady ||

        !state.interactionReady ||

        state.mode !== ROBO_MODE.ONLINE ||

        state.isBusy

    ) {

        return;

    }

    if (!prepareGreetingPivot()) {

        return;

    }

    setInteractionBusy(true);

    state.greetingCount += 1;

    setInteractionMessage("Hello, companion!");

    console.log("=== ROBO GREETING ===");

    console.log("Greeting Count:", state.greetingCount);

    const startTime = performance.now();


    function animateGreeting(now) {

        greetingFrameId = null;

        if (

            !state.cameraReady ||

            state.mode !== ROBO_MODE.ONLINE

        ) {

            stopGreetingAnimation();

            setInteractionBusy(false);

            return;

        }

        const progress = Math.min(

            (now - startTime) / GREETING_DURATION,

            1

        );

        greetingPivot.rotation.z =

            Math.sin(progress * Math.PI * 2) *

            GREETING_ANGLE;


        if (progress < 1) {

            greetingFrameId =
                requestAnimationFrame(animateGreeting);

        } else {

            stopGreetingAnimation();

            setInteractionBusy(false);

            setInteractionMessage(
                "Tap ROBO to interact."
            );

            console.log("ROBO Greeting: COMPLETE");

        }

    }

    greetingFrameId =
        requestAnimationFrame(animateGreeting);

}


/* 07 - DETECT ROBOT TAP */

function handleRoboTap(event) {

    if (

        !state.cameraReady ||

        !state.interactionReady ||

        state.mode !== ROBO_MODE.ONLINE ||

        state.isBusy ||

        !renderer ||

        !camera

    ) {

        return;

    }

    if (!event.isPrimary || event.button !== 0) {

        return;

    }

    const robot = getGreetingRobot();

    if (!robot) {

        return;

    }

    const rect =
        renderer.domElement.getBoundingClientRect();

    if (!rect.width || !rect.height) {

        return;

    }

    roboPointer.x =

        ((event.clientX - rect.left) /
            rect.width) * 2 - 1;

    roboPointer.y =

        -((event.clientY - rect.top) /
            rect.height) * 2 + 1;


    // Update world transforms

    camera.updateMatrixWorld();

    robot.updateWorldMatrix(true, true);


    // Create ray from camera

    roboRaycaster.setFromCamera(

        roboPointer,

        camera

    );


    // Check robot intersections

    const intersections =
        roboRaycaster.intersectObject(

            robot,

            true

        );

    if (intersections.length > 0) {

        console.log(

            "ROBO TAP: HIT",

            intersections[0].object.name

        );

        greetRobo();

    } else {

        console.log("ROBO TAP: MISS");

    }

}


/* 08 - REGISTER POINTER EVENT */

arContainer.addEventListener(

    "pointerdown",

    handleRoboTap

);


/* 09 - CLEANUP */

cameraFeed.addEventListener("pause", () => {

    stopGreetingAnimation();

    setInteractionBusy(false);

});

window.addEventListener("pagehide", () => {

    stopGreetingAnimation();

});


/* 10 - TEST COMMANDS */

window.roboGreet = greetRobo;

window.roboGreetingReport = function () {

    console.log("=== ROBO GREETING REPORT ===");

    console.table({

        RobotFound:
            !!getGreetingRobot(),

        CameraReady:
            state.cameraReady,

        InteractionReady:
            state.interactionReady,

        Mode:
            state.mode,

        Energy:
            state.energy + "%",

        Busy:
            state.isBusy,

        GreetingPivotReady:
            !!greetingPivot,

        GreetingActive:
            greetingFrameId !== null,

        GreetingCount:
            state.greetingCount,

        RobotPlaying:
            robotAction?.isRunning() ?? false

    });

    console.log("=== REPORT COMPLETE ===");

};

console.log("ROBO Raycaster System: INITIALIZED");

/* ========================================
   STEP M3.4 - SPECIAL MOVE SYSTEM
======================================== */


/* 01 - SPECIAL MOVE SETTINGS */

const SPECIAL_DURATION = 2000;

const SPECIAL_HEIGHT = 0.10;

const SPECIAL_ROTATION = Math.PI * 2;

let specialFrameId = null;

let specialBaseY = 0;

let specialBaseRotationY = 0;

state.specialActive = false;

state.specialCount = 0;


/* 02 - STOP SPECIAL MOVE */

function stopSpecialMove() {

    if (specialFrameId !== null) {

        cancelAnimationFrame(specialFrameId);

        specialFrameId = null;

    }

    if (greetingPivot && state.specialActive) {

        greetingPivot.position.y =
            specialBaseY;

        greetingPivot.rotation.y =
            specialBaseRotationY;

    }

    state.specialActive = false;

}


/* 03 - START SPECIAL MOVE */

function playSpecialMove() {

    // Check system readiness

    if (

        !state.cameraReady ||

        !state.assetsReady ||

        !state.animationReady ||

        !state.interactionReady ||

        state.mode !== ROBO_MODE.ONLINE ||

        state.isBusy ||

        state.specialActive

    ) {

        return;

    }


    // Prepare robot control group

    if (!prepareGreetingPivot()) {

        console.warn(
            "Special Move pivot not found."
        );

        return;

    }


    // Store original transforms

    specialBaseY =
        greetingPivot.position.y;

    specialBaseRotationY =
        greetingPivot.rotation.y;


    // Lock other interactions

    setInteractionBusy(true);

    state.specialActive = true;

    state.specialCount += 1;


    // User feedback

    setInteractionMessage(
        "Executing special maneuver..."
    );


    console.log("=== ROBO SPECIAL MOVE ===");

    console.log(
        "Special Move Count:",
        state.specialCount
    );


    const startTime = performance.now();


    /* 04 - PROCEDURAL ANIMATION */

    function animateSpecialMove(now) {

        specialFrameId = null;


        // Safety check

        if (

            !state.cameraReady ||

            !state.interactionReady ||

            state.mode !== ROBO_MODE.ONLINE

        ) {

            stopSpecialMove();

            setInteractionBusy(false);

            return;

        }


        // Animation progress: 0 to 1

        const progress = Math.min(

            (now - startTime) /
                SPECIAL_DURATION,

            1

        );


        // Smooth rotation curve

        const smoothProgress =

            progress * progress *
            (3 - 2 * progress);


        // Lift up and return down

        const lift =

            Math.sin(progress * Math.PI) *
            SPECIAL_HEIGHT;


        // Apply vertical movement

        greetingPivot.position.y =

            specialBaseY + lift;


        // Rotate 360 degrees

        greetingPivot.rotation.y =

            specialBaseRotationY +

            smoothProgress *
            SPECIAL_ROTATION;


        // Continue or finish

        if (progress < 1) {

            specialFrameId =
                requestAnimationFrame(
                    animateSpecialMove
                );

        } else {

            stopSpecialMove();

            setInteractionBusy(false);

            setInteractionMessage(
                "Maneuver complete!"
            );

            console.log(
                "ROBO Special Move: COMPLETE"
            );

        }

    }


    specialFrameId =
        requestAnimationFrame(
            animateSpecialMove
        );

}


/* 05 - SPECIAL MOVE BUTTON */

btnSpecial.addEventListener(

    "click",

    playSpecialMove

);


/* 06 - CLEANUP */

cameraFeed.addEventListener("pause", () => {

    stopSpecialMove();

    setInteractionBusy(false);

});


window.addEventListener("pagehide", () => {

    stopSpecialMove();

});


/* 07 - TEST COMMAND */

window.roboSpecialMove = playSpecialMove;


/* 08 - SPECIAL MOVE REPORT */

window.roboSpecialReport = function () {

    console.log(
        "=== ROBO SPECIAL MOVE REPORT ==="
    );

    console.table({

        CameraReady:
            state.cameraReady,

        AssetsReady:
            state.assetsReady,

        AnimationReady:
            state.animationReady,

        InteractionReady:
            state.interactionReady,

        Mode:
            state.mode,

        Energy:
            state.energy + "%",

        Busy:
            state.isBusy,

        SpecialActive:
            state.specialActive,

        SpecialCount:
            state.specialCount,

        PivotReady:
            !!greetingPivot,

        PivotY:
            greetingPivot?.position.y ?? null,

        PivotRotationY:
            greetingPivot?.rotation.y ?? null,

        RobotPlaying:
            robotAction?.isRunning() ?? false,

        VFXVisible:
            energyVFX?.visible ?? false

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Special Move System: INITIALIZED");

/* ========================================
   STEP M3.5 - POWER UP SYSTEM
======================================== */


/* 01 - POWER UP SETTINGS */

let powerUpMixerRef = null;

state.powerUpActive = false;

state.powerUpCount = 0;

state.powerUpCompletedCount = 0;


/* 02 - REMOVE FINISH LISTENER */

function removePowerUpListener() {

    if (powerUpMixerRef) {

        powerUpMixerRef.removeEventListener(

            "finished",

            handlePowerUpFinished

        );

        powerUpMixerRef = null;

    }

}


/* 03 - STOP POWER UP SYSTEM */

function stopPowerUpSystem() {

    removePowerUpListener();

    state.powerUpActive = false;

    stopPowerUpAnimation();

}


/* 04 - COMPLETE POWER UP */

function finishPowerUp() {

    if (!state.powerUpActive) {

        return;

    }

    stopPowerUpSystem();

    state.powerUpCompletedCount += 1;


    // Return to online mode

    setRoboMode(ROBO_MODE.ONLINE);


    // Unlock interactions

    setInteractionBusy(false);


    // User feedback

    setInteractionMessage(

        "Energy boost complete!"

    );


    console.log("ROBO Power Up: COMPLETE");

    console.log("Energy Level:", state.energy);

    console.log("System Mode:", state.mode);

}


/* 05 - ANIMATION FINISHED EVENT */

function handlePowerUpFinished(event) {

    if (

        event.action !== vfxAction ||

        !state.powerUpActive

    ) {

        return;

    }

    finishPowerUp();

}


/* 06 - START POWER UP */

function activatePowerUp() {

    // Check system readiness

    if (

        !state.cameraReady ||

        !state.assetsReady ||

        !state.animationReady ||

        !state.interactionReady ||

        state.mode !== ROBO_MODE.ONLINE ||

        state.isBusy ||

        state.powerUpActive

    ) {

        return;

    }


    // Check Energy VFX

    if (

        !energyVFX ||

        !vfxAction

    ) {

        console.warn(

            "Energy VFX is not ready."

        );

        return;

    }


    console.log("=== ROBO POWER UP ===");


    // Lock interactions

    setInteractionBusy(true);


    try {

        // Clean previous animation

        stopPowerUpSystem();


        // Change system mode

        setRoboMode(ROBO_MODE.POWER_UP);


        // Prepare state

        state.powerUpActive = true;


        // Register animation finish event

        powerUpMixerRef =
            vfxAction.getMixer();

        powerUpMixerRef.addEventListener(

            "finished",

            handlePowerUpFinished

        );


        // Start Energy VFX

        playPowerUpAnimation();


        // Ensure animation plays once

        vfxAction.setLoop(

            THREE.LoopOnce,

            1

        );


        // Count successful starts

        state.powerUpCount += 1;


        // User feedback

        setInteractionMessage(

            "Charging energy core..."

        );


        console.log(

            "Power Up Count:",

            state.powerUpCount

        );

        console.log(

            "Power Up Duration:",

            vfxAction.getClip().duration

        );

        console.log(

            "Energy Level:",

            state.energy

        );

        console.log(

            "ROBO Power Up: ACTIVE"

        );


    } catch (error) {

        console.error(

            "ROBO POWER UP ERROR:",

            error

        );

        stopPowerUpSystem();

        setRoboMode(ROBO_MODE.ONLINE);

        setInteractionBusy(false);

        setInteractionMessage(

            "Power Up failed. Please try again."

        );

    }

}


/* 07 - POWER UP BUTTON EVENT */

btnPower.addEventListener(

    "click",

    activatePowerUp

);


/* 08 - CLEANUP */

cameraFeed.addEventListener("pause", () => {

    if (!state.powerUpActive) {

        return;

    }

    stopPowerUpSystem();

    setRoboMode(ROBO_MODE.ONLINE);

    setInteractionBusy(false);

});


window.addEventListener("pagehide", () => {

    stopPowerUpSystem();

});


/* 09 - TEST COMMAND */

window.roboPowerUp = activatePowerUp;


/* 10 - POWER UP REPORT */

window.roboPowerReport = function () {

    console.log(

        "=== ROBO POWER UP REPORT ==="

    );

    console.table({

        CameraReady:
            state.cameraReady,

        AssetsReady:
            state.assetsReady,

        AnimationReady:
            state.animationReady,

        InteractionReady:
            state.interactionReady,

        Mode:
            state.mode,

        Energy:
            state.energy + "%",

        Busy:
            state.isBusy,

        PowerUpActive:
            state.powerUpActive,

        PowerUpCount:
            state.powerUpCount,

        CompletedCount:
            state.powerUpCompletedCount,

        VFXVisible:
            energyVFX?.visible ?? false,

        VFXPlaying:
            vfxAction?.isRunning() ?? false,

        VFXDuration:
            vfxAction?.getClip().duration ?? 0,

        VFXLoopOnce:
            vfxAction?.loop === THREE.LoopOnce,

        RobotPlaying:
            robotAction?.isRunning() ?? false,

        FinishListenerActive:
            powerUpMixerRef !== null

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Power Up System: INITIALIZED");


/* ========================================
   STEP M3.6 - RESET SYSTEM
======================================== */


/* 01 - RESET STATE */

state.resetCount = 0;


/* 02 - RESET ROBO */

function resetRobo() {

    // Check system readiness

    if (
        !state.cameraReady ||
        !state.assetsReady ||
        !state.animationReady ||
        !state.interactionReady
    ) {
        return;
    }

    if (state.mode === ROBO_MODE.STANDBY) {
        return;
    }

    console.log("=== ROBO SYSTEM RESET ===");


    // Lock interactions

    setInteractionBusy(true);


    // Stop all active interactions

    stopGreetingAnimation();

    stopSpecialMove();

    stopPowerUpSystem();


    // Restore interaction pivot

    if (greetingPivot) {

        greetingPivot.position.set(0, 0, 0);

        greetingPivot.rotation.set(0, 0, 0);

        greetingPivot.scale.setScalar(1);

    }


    // Reset robot animation

    resetRobotAnimation();

    pauseRobotAnimation();


    // Restore standby mode

    setRoboMode(ROBO_MODE.STANDBY);


    // Unlock interactions

    setInteractionBusy(false);


    // Count successful resets

    state.resetCount += 1;


    // User feedback

    setInteractionMessage(
        "Awaiting activation..."
    );


    console.log("ROBO Reset: SUCCESS");

    console.log("Reset Count:", state.resetCount);

    console.log("System Mode:", state.mode);

    console.log("Energy Level:", state.energy);

    console.log("Camera Ready:", state.cameraReady);

}


/* 03 - RESET BUTTON EVENT */

btnReset.addEventListener(
    "click",
    resetRobo
);


/* 04 - TEST COMMAND */

window.roboReset = resetRobo;


/* 05 - RESET REPORT */

window.roboResetReport = function () {

    console.log("=== ROBO RESET REPORT ===");

    console.table({

        CameraReady:
            state.cameraReady,

        AssetsReady:
            state.assetsReady,

        AnimationReady:
            state.animationReady,

        InteractionReady:
            state.interactionReady,

        Mode:
            state.mode,

        Energy:
            state.energy + "%",

        Busy:
            state.isBusy,

        GreetingActive:
            greetingFrameId !== null,

        SpecialActive:
            state.specialActive,

        PowerUpActive:
            state.powerUpActive,

        PowerUpPlaying:
            state.powerUpPlaying,

        FinishListenerActive:
            powerUpMixerRef !== null,

        RobotPlaying:
            robotAction?.isRunning() ?? false,

        RobotTime:
            robotAction?.time ?? 0,

        VFXVisible:
            energyVFX?.visible ?? false,

        VFXPlaying:
            vfxAction?.isRunning() ?? false,

        ActivateVisible:
            !btnActivate.classList.contains("hidden"),

        SpecialVisible:
            !btnSpecial.classList.contains("hidden"),

        PowerVisible:
            !btnPower.classList.contains("hidden"),

        ResetVisible:
            !btnReset.classList.contains("hidden"),

        ResetCount:
            state.resetCount

    });

    console.log("=== REPORT COMPLETE ===");

};


console.log("ROBO Reset System: INITIALIZED");
