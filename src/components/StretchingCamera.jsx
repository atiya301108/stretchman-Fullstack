import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CLINICAL_STRETCH_TARGETS } from '../utils/poseAngleCalculator';
import { submitStretchData } from '../services/stretchApi';

export default function StretchingCamera({ routeType = 'NECK_SIDE_STRETCH', userId = 'demo_user_1' }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [currentAngle, setCurrentAngle] = useState(0);
  const [holdTimer, setHoldTimer] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const timerRef = useRef(null);

  const targetConfig = CLINICAL_STRETCH_TARGETS[routeType];

  useEffect(() => {
    // จำลอง Frame Loop ประมวลผล Pose (ในระบบจริงรับ Landmark มาจาก TFJS / MediaPipe)
    const interval = setInterval(() => {
      if (isCompleted) return;

      // Mock Landmark Detection Frame
      const simulatedAngle = Math.floor(Math.random() * (50 - 20 + 1)) + 20; 
      setCurrentAngle(simulatedAngle);

      // ตรวจสอบว่าองศาเข้าเกณฑ์ตามหลักกายภาพหรือไม่
      if (
        simulatedAngle >= targetConfig.targetAngleMin &&
        simulatedAngle <= targetConfig.targetAngleMax
      ) {
        setHoldTimer((prev) => {
          if (prev + 1 >= targetConfig.requiredHoldTimeSec) {
            handleStretchSuccess(simulatedAngle);
            return targetConfig.requiredHoldTimeSec;
          }
          return prev + 1;
        });
      } else {
        setHoldTimer(0); // ถ้ารถงศาตกจากเกณฑ์ ให้เริ่มนับค้างเวลาใหม่
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isCompleted]);

  const handleStretchSuccess = async (finalAngle) => {
    setIsCompleted(true);
    
    // ส่งข้อมูลบันทึกลง Database + อัปเดตเควสประจำวันทันที
    const payload = {
      user_id: userId,
      stretch_type: routeType,
      max_angle_degree: finalAngle,
      hold_duration_sec: targetConfig.requiredHoldTimeSec,
      passed: true,
    };

    const res = await submitStretchData(payload);
    if (res.success) {
      alert('ยืดเหยียดสำเร็จ! ระบบบันทึกข้อมูลและอัปเดตเควสเรียบร้อยแล้ว');
    }
  };

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: '#fff' }}>ต้องการสิทธิ์เปิดใช้งานกล้อง</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.btn}>
          <Text style={{ color: '#fff' }}>อนุญาตใช้กล้อง</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing="front">
        {/* Overlay แสดงผลการตรวจจับองศาและเวลากายภาพ */}
        <View style={styles.overlayContainer}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{targetConfig.name}</Text>
          </View>

          <View style={styles.metricsBox}>
            <Text style={styles.angleLabel}>องศาปัจจุบัน</Text>
            <Text
              style={[
                styles.angleValue,
                currentAngle >= targetConfig.targetAngleMin &&
                currentAngle <= targetConfig.targetAngleMax
                  ? { color: '#22C55E' }
                  : { color: '#EF4444' },
              ]}
            >
              {currentAngle}°
            </Text>

            <Text style={styles.targetHint}>
              เป้าหมาย: {targetConfig.targetAngleMin}° - {targetConfig.targetAngleMax}°
            </Text>

            <Text style={styles.timerText}>
              ค้างท่า: {holdTimer} / {targetConfig.requiredHoldTimeSec} วินาที
            </Text>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#091A3E' },
  btn: { backgroundColor: '#2563EB', padding: 12, borderRadius: 8, marginTop: 10 },
  overlayContainer: { flex: 1, justifyContent: 'space-between', padding: 24, backgroundColor: 'rgba(0,0,0,0.3)' },
  badge: { backgroundColor: '#2563EB', padding: 10, borderRadius: 20, alignSelf: 'flex-start' },
  badgeText: { color: '#FFF', fontWeight: 'bold' },
  metricsBox: { backgroundColor: 'rgba(15, 23, 42, 0.85)', padding: 20, borderRadius: 16, alignItems: 'center' },
  angleLabel: { color: '#94A3B8', fontSize: 14 },
  angleValue: { fontSize: 48, fontWeight: 'bold', marginVertical: 4 },
  targetHint: { color: '#CBD5E1', fontSize: 12, marginBottom: 8 },
  timerText: { color: '#F59E0B', fontSize: 18, fontWeight: 'bold' },
});