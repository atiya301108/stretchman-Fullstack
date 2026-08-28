/**
 * Motivational care messages shown on the home screen.
 * A random one is picked each time the screen mounts.
 */
const CARE_MESSAGES: string[] = [
    "วันนี้ยืดกล้ามเนื้อแล้วหรือยัง? 💪",
    "ร่างกายที่ดียืนยาวกว่าที่คุณคิด ✨",
    "แค่ 10 นาทีก็เปลี่ยนชีวิตได้ 🕐",
    "อย่าลืมดูแลร่างกายของคุณด้วยนะ 🌟",
    "ก้าวเล็ก ๆ วันนี้ ผลลัพธ์ใหญ่ ๆ พรุ่งนี้ 🏆",
    "ยืดเส้น ยืดสาย ก้าวไปสู่ชีวิตที่ดีกว่า 🌈",
    "สุขภาพดีเริ่มจากการเคลื่อนไหว 🤸",
    "วันนี้เริ่มต้นดี พรุ่งนี้ยิ่งดีกว่า 🌅",
    "ทุกการยืดคือการลงทุนในตัวเอง 💰",
    "คุณทำได้! ร่างกายขอบคุณนะ 🙏",
    "สุขภาพคือสมบัติที่ล้ำค่าที่สุด 🌸",
    "ก้าวออกจาก comfort zone เพื่อร่างกายที่ดีกว่า 🚀",
];

/**
 * Returns a pseudo-random care message. The same message stays stable for
 * the entire session when wrapped in useMemo with empty deps in the screen.
 */
export function getCareMessage(): string {
    const index = Math.floor(Math.random() * CARE_MESSAGES.length);
    return CARE_MESSAGES[index];
}

export { CARE_MESSAGES };
