/**
 * A single body keypoint returned by MoveNet (Thunder / Lightning).
 * x and y are normalised to the model input resolution (0-1 range).
 * confidence is a float in [0, 1].
 */
export interface PoseKeypoint {
    x: number;
    y: number;
    confidence: number;
}

/**
 * MoveNet outputs exactly 17 keypoints in this fixed order:
 * 0  nose        5  left_shoulder   10 right_wrist  15 left_ankle
 * 1  left_eye    6  right_shoulder  11 left_hip     16 right_ankle
 * 2  right_eye   7  left_elbow      12 right_hip
 * 3  left_ear    8  right_elbow     13 left_knee
 * 4  right_ear   9  left_wrist      14 right_knee
 */
export type PoseKeypoints = PoseKeypoint[];

/** Named indices into a PoseKeypoints array */
export const KeypointIndex = {
    NOSE: 0,
    LEFT_EYE: 1,
    RIGHT_EYE: 2,
    LEFT_EAR: 3,
    RIGHT_EAR: 4,
    LEFT_SHOULDER: 5,
    RIGHT_SHOULDER: 6,
    LEFT_ELBOW: 7,
    RIGHT_ELBOW: 8,
    LEFT_WRIST: 9,
    RIGHT_WRIST: 10,
    LEFT_HIP: 11,
    RIGHT_HIP: 12,
    LEFT_KNEE: 13,
    RIGHT_KNEE: 14,
    LEFT_ANKLE: 15,
    RIGHT_ANKLE: 16,
} as const;

/**
 * Parse the raw Float32Array output from MoveNet (shape [1,1,17,3] flattened)
 * into a typed PoseKeypoints array.
 */
export function parseMoveNetOutput(raw: Float32Array): PoseKeypoints {
    const keypoints: PoseKeypoints = [];
    for (let i = 0; i < 17; i++) {
        const base = i * 3;
        keypoints.push({
            y: raw[base],       // MoveNet outputs y before x
            x: raw[base + 1],
            confidence: raw[base + 2],
        });
    }
    return keypoints;
}
