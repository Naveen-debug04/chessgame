import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  Alert
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

// Default to user's computer local Wi-Fi IP address so Expo Go on mobile connects instantly
const DEFAULT_URL = 'http://192.168.1.101:5173';

export default function App() {
  const [currentUrl, setCurrentUrl] = useState(DEFAULT_URL);
  const [inputUrl, setInputUrl] = useState(DEFAULT_URL);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [canGoBack, setCanGoBack] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const webViewRef = useRef(null);

  // Handle Android hardware back button
  useEffect(() => {
    const onBackPress = () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    };

    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [canGoBack]);

  const handleApplyUrl = () => {
    let clean = inputUrl.trim();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = 'http://' + clean;
    }
    setCurrentUrl(clean);
    setInputUrl(clean);
    setHasError(false);
    setSettingsVisible(false);
    setLoading(true);
  };

  const handleReload = () => {
    setHasError(false);
    setLoading(true);
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeContainer} edges={['top', 'left', 'right']}>
        <StatusBar style="light" backgroundColor="#10131F" />

      {/* Top Mobile Bar */}
      <View style={styles.topBar}>
        <View style={styles.branding}>
          <Text style={styles.brandIcon}>♞</Text>
          <Text style={styles.brandTitle}>CHESSVERSE</Text>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={handleReload} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>↻</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSettingsVisible(true)} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>⚙</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main WebView or Error View */}
      <View style={styles.webviewContainer}>
        {hasError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorTitle}>Cannot Connect to Server</Text>
            <Text style={styles.errorSubtitle}>Target: {currentUrl}</Text>
            <Text style={styles.errorDesc}>
              {errorMessage || 'Unable to establish a connection with the web application.'}
            </Text>

            <View style={styles.tipsBox}>
              <Text style={styles.tipHeader}>Connection Checklist:</Text>
              <Text style={styles.tipItem}>• Make sure your computer is on the same Wi-Fi network.</Text>
              <Text style={styles.tipItem}>• Ensure Vite web client is running (`npm run client` or `npm run dev`).</Text>
              <Text style={styles.tipItem}>• Ensure backend server is running on port 5000 (`npm run server`).</Text>
            </View>

            <View style={styles.errorBtns}>
              <TouchableOpacity style={styles.retryBtn} onPress={handleReload}>
                <Text style={styles.retryBtnText}>Retry Connection</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.changeUrlBtn}
                onPress={() => setSettingsVisible(true)}
              >
                <Text style={styles.changeUrlBtnText}>Change Server URL</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            source={{ uri: currentUrl }}
            onNavigationStateChange={(navState) => {
              setCanGoBack(navState.canGoBack);
            }}
            onLoadStart={() => {
              setLoading(true);
              setHasError(false);
            }}
            onLoadEnd={() => setLoading(false)}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              setLoading(false);
              setHasError(true);
              setErrorMessage(nativeEvent.description || 'Connection failed.');
            }}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsBackForwardNavigationGestures={true}
            mixedContentMode="always"
            originWhitelist={['*']}
            style={styles.webview}
          />
        )}

        {/* Floating loading spinner */}
        {loading && !hasError && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#37D6A0" />
            <Text style={styles.loadingText}>Connecting to CHESSVERSE Arena...</Text>
          </View>
        )}
      </View>

      {/* Settings / Server URL Switcher Modal */}
      <Modal
        visible={settingsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Connect Web Application</Text>
            <Text style={styles.modalSubtitle}>
              Enter your online web URL or local IP address:
            </Text>

            <TextInput
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="e.g. http://192.168.1.101:5173 or https://myapp.com"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.modalInput}
            />

            <View style={styles.presetContainer}>
              <Text style={styles.presetLabel}>Quick Presets:</Text>
              <TouchableOpacity
                style={styles.presetBtn}
                onPress={() => setInputUrl('http://192.168.1.101:5173')}
              >
                <Text style={styles.presetBtnText}>Local Wi-Fi (192.168.1.101:5173)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetBtn}
                onPress={() => setInputUrl('http://localhost:5173')}
              >
                <Text style={styles.presetBtnText}>Localhost (Simulator only)</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSettingsVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleApplyUrl}
              >
                <Text style={styles.modalSaveText}>Connect</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#10131F'
  },
  topBar: {
    height: 48,
    backgroundColor: '#171B2B',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16
  },
  branding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  brandIcon: {
    color: '#37D6A0',
    fontSize: 18,
    fontWeight: 'bold'
  },
  brandTitle: {
    color: '#F3F0E8',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(55, 214, 160, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 6
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#37D6A0',
    marginRight: 4
  },
  liveText: {
    color: '#37D6A0',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconBtnText: {
    color: '#F3F0E8',
    fontSize: 16,
    fontWeight: 'bold'
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: '#10131F',
    position: 'relative'
  },
  webview: {
    flex: 1,
    backgroundColor: '#10131F'
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 19, 31, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10
  },
  loadingText: {
    color: '#F3F0E8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#10131F'
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12
  },
  errorTitle: {
    color: '#F3F0E8',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 6
  },
  errorSubtitle: {
    color: '#37D6A0',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 12
  },
  errorDesc: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18
  },
  tipsBox: {
    backgroundColor: '#171B2B',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  tipHeader: {
    color: '#F3F0E8',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8
  },
  tipItem: {
    color: '#94A3B8',
    fontSize: 11,
    marginBottom: 4,
    lineHeight: 16
  },
  errorBtns: {
    width: '100%',
    gap: 10
  },
  retryBtn: {
    backgroundColor: '#37D6A0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center'
  },
  retryBtnText: {
    color: '#10131F',
    fontWeight: 'bold',
    fontSize: 13
  },
  changeUrlBtn: {
    backgroundColor: '#171B2B',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)'
  },
  changeUrlBtnText: {
    color: '#F3F0E8',
    fontWeight: '600',
    fontSize: 13
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 20
  },
  modalCard: {
    backgroundColor: '#171B2B',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)'
  },
  modalTitle: {
    color: '#F3F0E8',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6
  },
  modalSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 16
  },
  modalInput: {
    backgroundColor: '#10131F',
    color: '#F3F0E8',
    borderWidth: 1,
    borderColor: 'rgba(55, 214, 160, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    marginBottom: 16
  },
  presetContainer: {
    marginBottom: 20
  },
  presetLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8
  },
  presetBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 6
  },
  presetBtnText: {
    color: '#37D6A0',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace'
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16
  },
  modalCancelText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600'
  },
  modalSaveBtn: {
    backgroundColor: '#37D6A0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10
  },
  modalSaveText: {
    color: '#10131F',
    fontSize: 13,
    fontWeight: 'bold'
  }
});
