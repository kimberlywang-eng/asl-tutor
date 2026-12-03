// signs.js : turns 21 hand points into ASL letters.

// MediaPipe gives us 21 "landmarks" per hand, numbered 0-20.  Each landmark has an x,y,z coordinate.  The z coordinate is the distance from the camera, so we can ignore it for now.  The x and y coordinates are normalized to the range [0,1], with (0,0) being the top-left corner of the image and (1,1) being the bottom-right corner.
// 0 = wrist
// 1-4 = thumb (4 is the tip)
// 5-8 = index (8 is the tip)
// 9-12 = middle
// 13-16 = ring
// 17-20 = pinky


// Distance between two points (Pythagorean Theorem in 3D)
function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

// A finger is "up" if its tip is clearly farther from the wrist than its middle joint.
function isFingerUp(hand, middleJoint, tip) {
    const wrist = hand[0];
    return distance(wrist, hand[tip]) > distance(wrist, hand[middleJoint]) * 1.1;
}

// Looks at the hand and answers yes/no 
export function describeHand(hand) {
    // "palmSize" let's us compare distances no matter how close to camera: wrist to middle finger's knuckle.
    const palmSize = distance(hand[0], hand[9]);

    return {
        index: isFingerUp(hand, 6, 8),
        middle: isFingerUp(hand, 10, 12),
        ring: isFingerUp(hand, 14, 16),
        pinky: isFingerUp(hand, 18, 20),

        // Thumb is "out" when tip is far from index knuckle.
        thumbOut: distance(hand[4], hand[5]) > palmSize * 0.6,

        // Index & middle fingertips is far - a "V" instead of a "U" in ASL.
        spread: distance(hand[8], hand[12]) > palmSize * 0.4,
    };
}

// Each letter: what to show the learner, and a recipe to check.
export const LETTERS = [
    {
        letter: "A",
        hint: "Make a fist, thumb on the side.",
        matches: (hand) => !hand.index && !hand.middle && !hand.ring && !hand.pinky && !hand.thumbOut,
    },

    {
        letter: "B",
        hint: "Palm out, fingers straight up, thumb across palm.",
        matches: (hand) => hand.index && hand.middle && hand.ring && hand.pinky && !hand.thumbOut,
    },

    {
        letter: "C",
        hint: "Make a 'C' shape with your hand.",
        matches: (hand) => hand.index && hand.middle && hand.ring && hand.pinky && !hand.thumbOut,
    },

    {
        letter: "L",
        hint: "Point your index finger up and thumb out to the slide, like an L",
        matches: (hand) => hand.index && !hand.middle && !hand.ring && !hand.pinky && hand.thumbOut,
    },
    
];

// Returns the first letter whose recipe matches, or null if none match.
export function recognizeLetter(hand) {
    const shape = describeHand(hand);
    const found = LETTERS.find((letter) => letter.matches(shape));
    return found ? found.letter : null;
}