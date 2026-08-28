import React, { useState, useEffect, useRef } from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { styles } from './StretchScreen.styles';
import { CLINICAL_STRETCH_TARGETS } from '../utils/poseAngleCalculator';
import { submitStretchData } from '../services/stretchApi';

export default function StretchScreen({ userId = 'demo_user_1' }) {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [selectedPose, setSelectedPose] = useState('NECK_SIDE_STRETCH');
  const [currentAngle, setCurrentAngle] = useState(0);
  const [holdTimer, setHoldTimer] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const targetConfig = CLINICAL_STRETCH_TARGETS[selectedPose];

  // จำลอง Frame Loop คำนวณองศาจาก Motion Tracking
  useEffect(() => {
    if (isCompleted) return;

    const interval = setInterval(() => {
      // สุ่มจำลององศาเคลื่อนไหว (ในระบบจริงรับค่า Landmark จาก MediaPipe/TFJS)
      const simulatedAngle = Math.floor(Math.random() * (55 - 20 + 1)) + 20;
      setCurrentAngle(simulatedAngle);

      const isAngleCorrect =
        simulatedAngle >= targetConfig.targetAngleMin &&
        simulatedAngle <= targetConfig.targetAngleMax;

      if (isAngleCorrect) {
        setHoldTimer((prev) => {
          if (prev + 1 >= targetConfig.requiredHoldTimeSec) {
            handleCompleteStretch(simulatedAngle);
            return targetConfig.requiredHoldTimeSec;
          }
          return prev + 1;
        });
      } else {
        setHoldTimer(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [selectedPose, isCompleted]);

  // ฟังก์ชันเมื่อยืดเหยียดสำเร็จ
  const handleCompleteStretch = async (finalAngle) => {
    setIsCompleted(true);
    setShowSuccessModal(true);

    // ส่งบันทึกข้อมูลเข้า Backend + อัปเดตเควสอัตโนมัติ
    await submitStretchData({
      user_id: userId,
      stretch_type: selectedPose,
      max_angle_degree: finalAngle,
      hold_duration_sec: targetConfig.requiredHoldTimeSec,
      passed: true,
    });
  };

  const handleReset = () => {
    setIsCompleted(false);
    setHoldTimer(0);
    setCurrentAngle(0);
    setShowSuccessModal(false);
  };

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionBox}>
          <MaterialCommunityIcons name="camera-off" size={64} color="#60A5FA" />
          <Text style={styles.permissionTitle}>ต้องการเข้าถึงกล้อง</Text>
          <Text style={styles.permissionSub}>
            ระบบต้องใช้กล้องเพื่อประมวลผล Motion Tracking ตรวจจับองศาการยืดเหยียด
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>อนุญาตการใช้กล้อง</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isAngleInTarget =
    currentAngle >= targetConfig.targetAngleMin &&
    currentAngle <= targetConfig.targetAngleMax;

  return (
    <SafeAreaView style={styles.container}>
      {/* 1. Header Navigation */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#93C5FD" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การยืดเหยียด (Motion Tracking)</Text>
        <TouchableOpacity style={styles.iconBtn}>
          <Ionicons name="help-circle-outline" size={26} color="#93C5FD" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* 2. Pose Selector Tabs (เลือกท่าการยืด) */}
        <View style={styles.poseSelectorContainer}>
          {Object.keys(CLINICAL_STRETCH_TARGETS).map((key) => {
            const pose = CLINICAL_STRETCH_TARGETS[key];
            const isActive = selectedPose === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.poseTab, isActive && styles.activePoseTab]}
                onPress={() => {
                  setSelectedPose(key);
                  handleReset();
                }}
              >
                <FontAwesome5
                  name={key === 'NECK_SIDE_STRETCH' ? 'user-alt' : 'child'}
                  size={16}
                  color={isActive ? '#FFF' : '#94A3B8'}
                />
                <Text style={[styles.poseTabText, isActive && styles.activePoseTabText]}>
                  {pose.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 3. Camera Tracking Frame */}
        <View style={styles.cameraFrameContainer}>
          <CameraView style={styles.cameraView} facing="front">
            {/* ViewFinder Overlay (กรอบไกด์ตรวจจับ) */}
            <View style={[styles.scanOverlay, isAngleInTarget ? styles.scanSuccessBorder : styles.scanNormalBorder]}>
              <View style={[styles.scanCorner, styles.topLeft]} />
              <View style={[styles.scanCorner, styles.topRight]} />
              <View style={[styles.scanCorner, styles.bottomLeft]} />
              <View style={[styles.scanCorner, styles.bottomRight]} />

              {/* Status Badge บนกล้อง */}
              <View style={styles.liveBadgeContainer}>
                <View style={[styles.dotStatus, { backgroundColor: isAngleInTarget ? '#22C55E' : '#EF4444' }]} />
                <Text style={styles.liveBadgeText}>
                  {isAngleInTarget ? 'อยู่ในเกณฑ์กายภาพบำบัด' : 'ปรับองศาให้ตรงตามเกณฑ์'}
                </Text>
              </View>

              {/* Angle Meter Floating Badge */}
              <View style={styles.angleFloatingCard}>
                <Text style={styles.angleFloatingNumber}>{currentAngle}°</Text>
                <Text style={styles.angleFloatingLabel}>
                  เป้าหมาย {targetConfig.targetAngleMin}°-{targetConfig.targetAngleMax}°
                </Text>
              </View>
            </View>
          </CameraView>
        </View>

        {/* 4. Realtime Physical Therapy Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>การค้างท่า (Hold Position)</Text>
            <Text style={styles.progressTimeText}>
              {holdTimer} / {targetConfig.requiredHoldTimeSec} วินาที
            </Text>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${(holdTimer / targetConfig.requiredHoldTimeSec) * 100}%`,
                  backgroundColor: isAngleInTarget ? '#22C55E' : '#F59E0B',
                },
              ]}
            />
          </View>

          {/* 5. Physical Therapy Advice Note */}
          <View style={styles.adviceBox}>
            <Ionicons name="bulb-outline" size={20} color="#F59E0B" style={{ marginRight: 8 }} />
            <Text style={styles.adviceText}>
              คำแนะนำกายภาพ: นั่งหลังตรง ยักไหล่ลงด้านล่าง เอียงคอช้าๆ จนรู้สึกตึงบริเวณกล้ามเนื้อบ่า
            </Text>
          </View>
        </View>

        {/* 6. Action Control Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
            <Ionicons name="refresh" size={20} color="#94A3B8" />
            <Text style={styles.resetBtnText}>เริ่มใหม่</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 7. Modal แจ้งเตือนเมื่อยืดเหยียดสำเร็จ */}
      <Modal visible={showSuccessModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="checkmark-circle" size={72} color="#22C55E" />
            </View>
            <Text style={styles.modalTitle}>ยืดเหยียดสำเร็จ!</Text>
            <Text style={styles.modalSub}>
              บันทึกสถิติลงฐานข้อมูลและปลดล็อกเควสประจำวันเรียบร้อยแล้ว (+15 XP)
            </Text>

            <TouchableOpacity style={styles.modalBtn} onPress={handleReset}>
              <Text style={styles.modalBtnText}>ตกลง / ทำต่อ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}