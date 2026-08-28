/**
 * คำนวณมุมระหว่างจุด 3 จุด (A, B, C) โดยมี B เป็นจุดหมุน (Vertex)
 */
export const calculateAngle = (pointA, pointB, pointC) => {
  const radians =
    Math.atan2(pointC.y - pointB.y, pointC.x - pointB.x) -
    Math.atan2(pointA.y - pointB.y, pointA.x - pointB.x);

  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) {
    angle = 360.0 - angle;
  }
  return Math.round(angle);
};

/**
 * มาตรฐานกายภาพบำบัดสำหรับออฟฟิศซินโดรม (Medical Targets)
 */
export const CLINICAL_STRETCH_TARGETS = {
  // 1. ยืดคอเอียงข้าง (Cervical Lateral Flexion): หู - คอ/กระดูกอก - ไหล่ (องศาเป้าหมาย 35°-45°)
  NECK_SIDE_STRETCH: {
    name: 'ยืดคอเอียงข้าง',
    targetAngleMin: 35,
    targetAngleMax: 50,
    requiredHoldTimeSec: 5,
    evaluator: (landmarks) => {
      // Keypoints: 0=Nose, 7=Ear, 11=Shoulder
      const ear = landmarks[7];
      const neck = landmarks[0]; 
      const shoulder = landmarks[11];
      if (!ear || !neck || !shoulder) return 0;
      return calculateAngle(ear, neck, shoulder);
    },
  },

  // 2. ยืดไหล่และหลังบน (Upper Trapezius / Shoulder Abduction): ข้อศอก - หัวไหล่ - สะโพก (องศาเป้าหมาย 80°-100°)
  SHOULDER_STRETCH: {
    name: 'ยืดไหล่และบ่า',
    targetAngleMin: 80,
    targetAngleMax: 110,
    requiredHoldTimeSec: 5,
    evaluator: (landmarks) => {
      // Keypoints: 13=Elbow, 11=Shoulder, 23=Hip
      const elbow = landmarks[13];
      const shoulder = landmarks[11];
      const hip = landmarks[23];
      if (!elbow || !shoulder || !hip) return 0;
      return calculateAngle(elbow, shoulder, hip);
    },
  },
};