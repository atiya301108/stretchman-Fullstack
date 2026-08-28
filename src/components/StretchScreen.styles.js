import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#091A3E',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  iconBtn: {
    padding: 6,
  },
  scrollContent: {
    padding: 20,
  },

  // Pose Selector Tabs
  poseSelectorContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 10,
  },
  poseTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1E293B',
    gap: 8,
  },
  activePoseTab: {
    backgroundColor: '#2563EB',
  },
  poseTabText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  activePoseTabText: {
    color: '#FFFFFF',
  },

  // Camera Frame Overlay
  cameraFrameContainer: {
    width: '100%',
    height: width * 1.1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  cameraView: {
    flex: 1,
  },
  scanOverlay: {
    flex: 1,
    padding: 20,
    justify: 'space-between',
    borderWidth: 2,
    borderRadius: 24,
  },
  scanNormalBorder: {
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  scanSuccessBorder: {
    borderColor: '#22C55E',
  },
  scanCorner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: '#60A5FA',
  },
  topLeft: { top: 16, left: 16, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: 16, right: 16, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: 16, left: 16, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: 16, right: 16, borderBottomWidth: 4, borderRightWidth: 4 },

  liveBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  dotStatus: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },

  angleFloatingCard: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  angleFloatingNumber: {
    color: '#60A5FA',
    fontSize: 42,
    fontWeight: 'bold',
  },
  angleFloatingLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },

  // Progress & Physical Therapy Advice Card
  progressCard: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  progressTimeText: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 12,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  adviceText: {
    color: '#CBD5E1',
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },

  // Actions
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  resetBtnText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },

  // Permission View
  permissionBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  permissionTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  permissionSub: {
    color: '#94A3B8',
    textAlign: 'center',
    marginVertical: 12,
    fontSize: 14,
  },
  permissionBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
  },
  permissionBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
  },

  // Success Modal
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalIconBox: {
    marginBottom: 12,
  },
  modalTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalSub: {
    color: '#CBD5E1',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  modalBtn: {
    backgroundColor: '#22C55E',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});