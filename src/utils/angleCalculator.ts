import type { PoseKeypoints } from "./keypoints";

/**
 * Compute the angle (in degrees) at joint B, formed by the three points A-B-C.
 * Returns a value in [0, 180].
 */
export function calculateAngle(
    a: PoseKeypoints[number],
    b: PoseKeypoints[number],
    c: PoseKeypoints[number]
): number {
    const radians =
        Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs(radians * (180 / Math.PI));
    if (angle > 180) {
        angle = 360 - angle;
    }
    return angle;
}

/**
 * Returns true when the keypoint confidence is high enough to trust the
 * coordinates for angle measurement.
 */
export function isKeypointVisible(
    keypoint: PoseKeypoints[number],
    threshold = 0.35
): boolean {
    return keypoint.confidence >= threshold;
}
