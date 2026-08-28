import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles } from './DailyQuestScreen.styles';

// กำหนด URL ของ Backend (หากทดสอบบนเว็บใช้ localhost ได้)
const API_BASE_URL = "http://localhost:5000/api";
const USER_ID = "demo_user_1";

export default function DailyQuestScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('daily');
  const [quests, setQuests] = useState([]);
  const [dailyScore, setDailyScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  const [isDailyFinished, setIsDailyFinished] = useState(false);
  const [loading, setLoading] = useState(true);

  // ดึงข้อมูลเควสและคะแนนประจำวันจาก API
  const fetchQuests = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/quests?user_id=${USER_ID}`);
      const data = await res.json();
      if (data.success) {
        setQuests(data.quests || []);
        setDailyScore(data.dailyScore || 0);
        setMaxScore(data.maxScore || 100);
        setIsDailyFinished(data.isDailyFinished || false);
      }
    } catch (err) {
      console.error("Error fetching quests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuests();
  }, []);

  // ฟังก์ชันกดรับรางวัลเควส
  const handleClaimQuest = async (questItem) => {
    try {
      const res = await fetch(`${API_BASE_URL}/quests/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: USER_ID,
          quest_id: questItem.id,
          xp_gained: questItem.xp,
        }),
      });
      const data = await res.json();

      if (data.success) {
        // ดึงข้อมูลเควสชุดใหม่และอัปเดตคะแนนทันที
        fetchQuests();
      } else {
        alert(data.error || "เกิดข้อผิดพลาด");
      }
    } catch (err) {
      console.error("Error claiming quest:", err);
    }
  };

  // ฟังก์ชันจัดการเมื่อกดปุ่มทำเควส
  const handleQuestPress = (item) => {
    console.log("กดทำเควส:", item.title);

    // ตรวจสอบว่าชื่อเควสมีคำว่า "ยืด" หรือไม่
    if (item.title && item.title.includes('ยืด')) {
      console.log("กำลังเปลี่ยนหน้าไปที่ /stretch");
      router.push('/stretch');
    } else {
      // ถ้าเป็นเควสปกติ (เช่น ล็อกอิน) ให้กดรับรางวัลทันที
      handleClaimQuest(item);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 1. Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#93C5FD" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Daily Quest</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* 2. Top Tabs */}
      <View style={styles.tabContainer}>
        {['daily', 'weekly', 'achievement'].map((tabKey) => {
          const tabLabel =
            tabKey === 'daily'
              ? 'รายวัน'
              : tabKey === 'weekly'
              ? 'รายสัปดาห์'
              : 'ความสำเร็จ';
          const isActive = activeTab === tabKey;

          return (
            <TouchableOpacity
              key={tabKey}
              style={[styles.tabButton, isActive && styles.activeTabButton]}
              onPress={() => setActiveTab(tabKey)}
            >
              <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                {tabLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 3. Main Content */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* แถบแสดงคะแนนรวมประจำวัน (Daily Score Card) */}
        <View style={styles.weeklyCard}>
          <Text style={styles.weeklyTitle}>คะแนนเควสประจำวัน</Text>
          <Text style={styles.weeklyProgressText}>{dailyScore} / {maxScore} XP</Text>

          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min((dailyScore / maxScore) * 100, 100)}%` },
              ]}
            />
          </View>
        </View>

        {/* รายการเควสประจำวัน */}
        <View style={styles.questCardSection}>
          <Text style={styles.sectionTitle}>Daily Quest</Text>

          {loading ? (
            <ActivityIndicator size="large" color="#60A5FA" style={{ marginVertical: 20 }} />
          ) : isDailyFinished ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Ionicons name="trophy" size={56} color="#F59E0B" />
              <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold', marginTop: 12 }}>
                คุณทำเควสประจำวันครบแล้ว!
              </Text>
              <Text style={{ color: '#94A3B8', fontSize: 13, marginTop: 4, textAlign: 'center' }}>
                ได้รับคะแนนเต็มประจำวันเรียบร้อยแล้ว กลับมาทำเควสใหม่วันพรุ่งนี้นะครับ
              </Text>
            </View>
          ) : (
            quests.map((item) => (
              <View key={item.id} style={styles.questItem}>
                <View style={styles.questInfo}>
                  <Text style={styles.questTitle}>{item.title}</Text>
                  <Text style={styles.questSubtitle}>{item.progressText}</Text>
                </View>

                {item.isCompleted ? (
                  <View style={styles.checkBadge}>
                    <Ionicons name="checkmark-sharp" size={24} color="#FFF" />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.xpBadge}
                    onPress={() => handleQuestPress(item)}
                  >
                    <Text style={styles.xpText}>+{item.xp} XP</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </View>

        {/* Weekly Rewards Section */}
        <View style={styles.weeklyCard}>
          <Text style={styles.weeklyTitle}>รางวัลสัปดาห์</Text>
          <Text style={styles.weeklyProgressText}>750 / 2000 XP</Text>

          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: '37.5%' }]} />
          </View>

          <View style={styles.chestsRow}>
            <View style={styles.chestItem}>
              <MaterialCommunityIcons name="treasure-chest" size={42} color="#60A5FA" />
            </View>
            <View style={styles.chestItem}>
              <MaterialCommunityIcons name="treasure-chest" size={42} color="#F59E0B" />
              <View style={styles.chestBadge}>
                <Text style={styles.chestBadgeText}>1</Text>
              </View>
            </View>
            <View style={styles.chestItem}>
              <MaterialCommunityIcons name="treasure-chest" size={42} color="#A855F7" />
            </View>
            <View style={styles.chestItem}>
              <MaterialCommunityIcons name="treasure-chest" size={42} color="#D97706" />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 4. Bottom Navigation Bar */}
      <View style={styles.bottomNavContainer}>
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem}>
            <Ionicons name="home-outline" size={24} color="#94A3B8" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.navItem, styles.activeNavItem]}>
            <Ionicons name="newspaper" size={22} color="#2563EB" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Ionicons name="notifications-outline" size={24} color="#94A3B8" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Ionicons name="cart-outline" size={24} color="#94A3B8" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Ionicons name="settings-outline" size={24} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}