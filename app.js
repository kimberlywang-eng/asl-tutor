// app.js: runs the camera, the hand tracker, and the lesson.

// 1. Load MediaPipe's hand tracking from the internet.
import {
    HandLandmarker,
    FilesetResolver,
    DrawingUtils,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

import { LETTERS, describeHand, recognizeLetter } from "./signs.js";

// Safety checks: if index.html is missing an element, say which one.
const NEEDED_IDS = ["webcam", "overlay", "startButton", "skipButton", "targetLetter", "hint", "status", "seenLetter", "fingerReadout", "progressBar", "score"];
for (const id of NEEDED_IDS) {
    if (!document.getElementById(id)) {
        alert(`index.html has no element with id="${id}". Edit index.html, save it, and reload. `);
    }
}


// 2. Grab the pieces of the page we need to change. 
const video = document.getElementById("webcam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const skipButton = document.getElementById("skipButton");
const targetEl = document.getElementById("targetLetter");
const hintEl = document.getElementById("hint");
const statusEl = document.getElementById("status");
const seenEl = document.getElementById("seenLetter");
const readoutEl = document.getElementById("fingerReadout");
const progressBar = document.getElementById("progressBar");
const scoreEl = document.getElementById("score");

// 3. Lesson state: things that change while you practice.
const FRAME_TO_HOLD = 20; // about 2/3 of a second at 30 fps
let handLandmarker = null;
let drawingUtils = null;
let target = null; // the letter we're asking the learner to show
let holdCount = 0; // how many frames in a row the learner has held the right sign
let score = 0; // how many letters the learner has gotten right
let celebrating = false; // are we showing the confetti animation?
let lastVideoTime = -1; // to avoid processing the same video frame twice

// Pick a random letter to show the learner.
function nextLetter() {
    let pick;
    do {
        pick = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    } while (LETTERS.length > 1 && pick === target); // don't repeat the same letter twice in a row
    target = pick;
    holdCount = 0;
    celebrating = false;
    targetEl.textContent = target.letter;
    hintEl.textContent = target.hint;
    statusEl.textContent = "Show me the sign";
    document.body.classList.remove("correct");
}

// 4. laod the AI model 
async function loadModel() {
    statusEl.textContent = "Loading hand tracker...";
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task",
        delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
    });
    drawingUtils = new DrawingUtils(ctx);
}

// 5. Turn on webcam. 
async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
    await new Promise((resolve) => ((video.onloadedmetadata = resolve)));
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
}

// 6. The main loop: runs once per video frame.
function loop() {
    if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const result = handLandmarker.detectForVideo(video, performance.now());
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (result.handednesses.length > 0) {
            const hand = result.landmarks[0];
            drawingUtils.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, { 
                color: "#2fb36d",
                lineWidth: 4,
            });
            drawingUtils.drawLandmarks(hand, {color: "#ffffff", radius: 3})
            checkSign(hand);
        } else {
            seenEl.textContent = "-";
            readoutEl.textContent = "No hand found. Make sure you are in good lighting.";
            holdCount = 0;
        }
        progressBar.style.width = (holdCount / FRAME_TO_HOLD * 100) + "%";
    }
    requestAnimationFrame(loop);
}

// 7. Check the hand against the target letter.
function checkSign(hand) {
    const shape = describeHand(hand);
    const seen = recognizeLetter(hand);
    seenEl.textContent = seen || "?";

    // Show the finger readout for debugging.
    readoutEl.textContent = 
    `thumb ${shape.thumbOut ? "out" : "in"} | ` +
    `index ${shape.index ? "up" : "down"} | middle ${shape.middle ? "up" : "down"} | ` +
    `ring ${shape.ring ? "up" : "down"} | pinky ${shape.pinky ? "up" : "down"} | ` ;

    if (celebrating) return;
    
    if (seen === target.letter) {
        holdCount++;
        statusEl.textContent = "Hold it!";
    } else {
        holdCount = Math.max(0, holdCount - 2); // reduce counter so less glitchy
        statusEl.textContent = "Show me the sign!";
    }

    if (holdCount >= FRAME_TO_HOLD){
        celebrating = true;
        score++;
        scoreEl.textContent = score;
        statusEl.textContent = "Correct!";
        document.body.classList.add("correct");
        setTimeout(nextLetter, 1200);
    }
}

// 8. Wire up the buttons
startButton.addEventListener("click", async() => { 
    startButton.disabled = true;
    try {
        await loadModel();
        await startCamera()
        startButton.style.display = "none";
        nextLetter();
        loop();
    } catch (err) {
        console.error(err);
        statusEl.textContent = "Error:" + err.message;
        startButton.disabled = false;
    }
});

skipButton.addEventListener("click", () => {
    if (target) nextLetter();
});