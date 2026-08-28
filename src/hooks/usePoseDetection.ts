import { useCallback, useEffect, useRef } from "react";
import { useTensorflowModel } from "react-native-fast-tflite";
import { useResizePlugin } from "vision-camera-resize-plugin";
import { useFrameProcessor, type Frame } from "react-native-vision-camera";
import { Worklets } from "react-native-worklets-core";
import { parseMoveNetOutput, type PoseKeypoints } from "../ml/keypoints";

// MoveNet Thunder expects a 256x256x3 input.
const MODEL_INPUT_SIZE = 256;

// Only run inference on every Nth frame to protect UI thread
// budget and battery — stretching is a slow activity, so ~10fps
// of pose updates (at a typical 30fps camera stream) is smooth
// enough while leaving headroom for the JS-side smoothing/UI work.
const FRAME_SKIP = 3;

export type PoseDetectionStatus = "loading" | "ready" | "error";

interface UsePoseDetectionOptions {
    /** Called on the JS thread with the latest raw (unsmoothed) keypoints */
    onPose: (keypoints: PoseKeypoints) => void;
}

/**
 * Loads the MoveNet Thunder TFLite model and returns a VisionCamera
 * frameProcessor. Model inference runs inside the frame-processor
 * worklet (native/UI thread); only the small 17-keypoint array is
 * marshalled to JS via runOnJS, throttled by FRAME_SKIP.
 *
 * Model file: place `movenet_thunder_f16.tflite` under
 * mobile/assets/models/ and bundle it via metro (see PHASE3_NOTES.md).
 */
export function usePoseDetection({ onPose }: UsePoseDetectionOptions) {
    const model = useTensorflowModel(require("../../assets/models/movenet_thunder_f16.tflite"));
    const { resize } = useResizePlugin();

    // Worklets.createSharedValue (not a plain useRef .value-less object)
    // for the frame counter — it's mutated *inside* the frame processor
    // worklet, which runs on its own thread; SharedValue is the
    // primitive designed for that. Created exactly once via useRef:
    // if this were recreated every render, useFrameProcessor's memoized
    // worklet (deps=[model, resize]) would keep closing over the FIRST
    // SharedValue forever, while reset() below would end up mutating a
    // newer one the worklet never actually reads.
    const frameCounter = useRef(Worklets.createSharedValue(0)).current;

    // The frame processor worklet is only recompiled when [model, resize]
    // change — NOT on every StretchScreen render. If `onPose` were
    // captured directly, the worklet would keep calling whatever
    // `handlePose` closure existed the moment the model finished
    // loading (frequently still `exercise === undefined` at that
    // instant, since the exercise fetch and model load race
    // independently) — pose updates would then silently stop
    // reaching real logic. Indirecting through a ref that's kept
    // fresh via useEffect fixes this regardless of timing.
    const onPoseRef = useRef(onPose);
    useEffect(() => {
        onPoseRef.current = onPose;
    }, [onPose]);

    const emitPose = useRef(
        Worklets.createRunOnJS((keypoints: PoseKeypoints) => {
            onPoseRef.current(keypoints);
        })
    ).current;

    const status: PoseDetectionStatus =
        model.state === "loading" ? "loading" : model.state === "error" ? "error" : "ready";

    const frameProcessor = useFrameProcessor(
        (frame: Frame) => {
            "worklet";

            if (model.state !== "loaded") return;

            frameCounter.value += 1;
            if (frameCounter.value % FRAME_SKIP !== 0) return;

            const resized = resize(frame, {
                scale: {
                    width: MODEL_INPUT_SIZE,
                    height: MODEL_INPUT_SIZE,
                },
                pixelFormat: "rgb",
                dataType: "uint8",
            });

            const outputs = model.model.runSync([resized]);
            // MoveNet output tensor: [1, 1, 17, 3] flattened to 51 floats
            const raw = outputs[0] as unknown as Float32Array;
            const keypoints = parseMoveNetOutput(raw);

            emitPose(keypoints);
        },
        [model, resize]
    );

    const reset = useCallback(() => {
        frameCounter.value = 0;
    }, [frameCounter]);

    return { frameProcessor, status, reset };
}