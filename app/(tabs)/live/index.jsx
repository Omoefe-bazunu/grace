import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Alert,
  Linking,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { router } from 'expo-router';
import {
  RefreshCw,
  ExternalLink,
  Play,
  Send,
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Calendar,
} from 'lucide-react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaWrapper } from '../../../components/ui/SafeAreaWrapper';
import { TopNavigation } from '../../../components/TopNavigation';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useLiveStream } from '../../../contexts/LiveStreamContexts';
import { getYouTubeVideoId } from '../../../services/dataService';
import { AppText } from '../../../components/ui/AppText';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// ─── Pure JS Date Picker Modal ────────────────────────────────────────────────
function DatePickerModal({ visible, onClose, onSelect, selectedDate, colors }) {
  const today = new Date();
  const initDate = selectedDate || today;

  const [year, setYear] = useState(initDate.getFullYear());
  const [month, setMonth] = useState(initDate.getMonth());
  const [day, setDay] = useState(initDate.getDate());

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const years = [];
  for (let y = today.getFullYear(); y >= 2020; y--) years.push(y);

  const handleConfirm = () => {
    const safeDay = Math.min(day, daysInMonth);
    onSelect(new Date(year, month, safeDay));
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalBackdrop}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.pickerModal, { backgroundColor: colors.background }]}
        >
          <View
            style={[styles.pickerHeader, { borderBottomColor: colors.border }]}
          >
            <AppText style={[styles.pickerTitle, { color: colors.text }]}>
              Select Date
            </AppText>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.pickerColumns}>
            {/* Month */}
            <View style={styles.pickerColumn}>
              <AppText
                style={[styles.pickerColLabel, { color: colors.textSecondary }]}
              >
                Month
              </AppText>
              <ScrollView
                style={styles.pickerScroll}
                showsVerticalScrollIndicator={false}
              >
                {MONTHS.map((m, i) => (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.pickerItem,
                      month === i && { backgroundColor: colors.primary + '20' },
                    ]}
                    onPress={() => setMonth(i)}
                  >
                    <AppText
                      style={[
                        styles.pickerItemText,
                        { color: month === i ? colors.primary : colors.text },
                        month === i && { fontWeight: '700' },
                      ]}
                    >
                      {m.slice(0, 3)}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Day */}
            <View style={styles.pickerColumn}>
              <AppText
                style={[styles.pickerColLabel, { color: colors.textSecondary }]}
              >
                Day
              </AppText>
              <ScrollView
                style={styles.pickerScroll}
                showsVerticalScrollIndicator={false}
              >
                {days.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.pickerItem,
                      day === d && { backgroundColor: colors.primary + '20' },
                    ]}
                    onPress={() => setDay(d)}
                  >
                    <AppText
                      style={[
                        styles.pickerItemText,
                        { color: day === d ? colors.primary : colors.text },
                        day === d && { fontWeight: '700' },
                      ]}
                    >
                      {d}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Year */}
            <View style={styles.pickerColumn}>
              <AppText
                style={[styles.pickerColLabel, { color: colors.textSecondary }]}
              >
                Year
              </AppText>
              <ScrollView
                style={styles.pickerScroll}
                showsVerticalScrollIndicator={false}
              >
                {years.map((y) => (
                  <TouchableOpacity
                    key={y}
                    style={[
                      styles.pickerItem,
                      year === y && { backgroundColor: colors.primary + '20' },
                    ]}
                    onPress={() => setYear(y)}
                  >
                    <AppText
                      style={[
                        styles.pickerItemText,
                        { color: year === y ? colors.primary : colors.text },
                        year === y && { fontWeight: '700' },
                      ]}
                    >
                      {y}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.pickerConfirmBtn,
              { backgroundColor: colors.primary },
            ]}
            onPress={handleConfirm}
          >
            <AppText style={styles.pickerConfirmText}>Confirm</AppText>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── HLS Player (expo-video) ──────────────────────────────────────────────────
function HLSVideo({ uri, style, onLoadStart, onReady, onError }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.muted = false;
    p.play();
  });

  useEffect(() => {
    onLoadStart?.();
    if (player.status === 'readyToPlay') onReady?.();

    const sub = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'readyToPlay') onReady?.();
      else if (status === 'error') onError?.(error);
    });
    return () => sub.remove();
  }, [player]);

  return (
    <VideoView
      player={player}
      style={style}
      contentFit="contain"
      nativeControls
      allowsFullscreen
      allowsPictureInPicture
    />
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function LiveStreamScreen() {
  const { colors } = useTheme();
  const { translations } = useLanguage();
  const {
    liveStream,
    loading,
    fetchLiveStream,
    comments,
    canComment,
    postComment,
    streamLog,
    logLoading,
    logHasMore,
    fetchStreamLog,
    fetchLogStreamDetails,
  } = useLiveStream();

  const [refreshing, setRefreshing] = useState(false);
  const [videoLoading, setVideoLoading] = useState({});
  const [videoErrors, setVideoErrors] = useState({});

  // Comment fields
  const [commentText, setCommentText] = useState('');
  const [commentName, setCommentName] = useState('');
  const [commentLocation, setCommentLocation] = useState('');
  const [posting, setPosting] = useState(false);

  const [expandedLogId, setExpandedLogId] = useState(null);
  const [logDetails, setLogDetails] = useState({});
  const [logDetailsLoading, setLogDetailsLoading] = useState({});

  // Filter state
  const [searchTitle, setSearchTitle] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [playingRecordingId, setPlayingRecordingId] = useState(null);

  const hasActiveFilter = searchTitle.trim() !== '' || selectedDate !== null;

  const filteredStreamLog = streamLog.filter((stream) => {
    const titleMatch =
      searchTitle.trim() === '' ||
      stream.title?.toLowerCase().includes(searchTitle.trim().toLowerCase());
    const dateMatch =
      selectedDate === null ||
      (() => {
        if (!stream.createdAt) return false;
        return (
          new Date(stream.createdAt).toDateString() ===
          selectedDate.toDateString()
        );
      })();
    return titleMatch && dateMatch;
  });

  const clearFilters = () => {
    setSearchTitle('');
    setSelectedDate(null);
  };

  const streams = liveStream ? [liveStream] : [];

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLiveStream();
    setRefreshing(false);
  };

  const handleVideoLoadStart = (id) =>
    setVideoLoading((p) => ({ ...p, [id]: true }));
  const handleVideoLoad = (id) =>
    setVideoLoading((p) => ({ ...p, [id]: false }));
  const handleVideoError = (id) => {
    setVideoLoading((p) => ({ ...p, [id]: false }));
    setVideoErrors((p) => ({ ...p, [id]: true }));
  };

  const openInBrowser = (url) =>
    Linking.openURL(url).catch(() =>
      Alert.alert('Error', 'Could not open link'),
    );

  const handlePostComment = async (streamId) => {
    if (!commentText.trim()) return;
    if (!commentName.trim()) {
      Alert.alert('Name required', 'Please enter your name to comment.');
      return;
    }
    setPosting(true);
    try {
      await postComment(streamId, commentText, commentName, commentLocation);
      setCommentText('');
      setCommentName('');
      setCommentLocation('');
    } catch {
      Alert.alert('Error', 'Could not post comment. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLogExpand = async (stream) => {
    if (expandedLogId === stream.id) {
      setExpandedLogId(null);
      return;
    }
    setExpandedLogId(stream.id);
    if (!logDetails[stream.id]) {
      setLogDetailsLoading((p) => ({ ...p, [stream.id]: true }));
      try {
        const details = await fetchLogStreamDetails(stream.id);
        setLogDetails((p) => ({ ...p, [stream.id]: details }));
      } catch (err) {
        console.error('Failed to load stream details:', err);
      } finally {
        setLogDetailsLoading((p) => ({ ...p, [stream.id]: false }));
      }
    }
  };

  // ─── Video Players — restored exactly from working version ────────────────

  const renderYouTubePlayer = (stream) => {
    const videoId = getYouTubeVideoId(stream.streamUrl) || stream.streamUrl;
    if (!videoId) return renderFallbackPlayer(stream);

    const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1&origin=https://mountaingks.org`;

    const injectedJS = `
      (function() {
        var checkInterval = setInterval(function() {
          var errorScreen = document.querySelector('.ytp-error');
          if (errorScreen) {
            clearInterval(checkInterval);
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'YT_ERROR' }));
          }
        }, 1000);
        setTimeout(function() { clearInterval(checkInterval); }, 10000);
      })();
      true;
    `;

    const handleWebViewMessage = (event) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'YT_ERROR') {
          handleVideoError(stream.id);
        }
      } catch (_) {}
    };

    return (
      <View style={styles.videoContainer}>
        <WebView
          key={`yt-${stream.id}`}
          source={{
            uri: embedUrl,
            headers: {
              Referer: 'https://mountaingks.org',
            },
          }}
          style={styles.webView}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo={true}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          scalesPageToFit={false}
          mixedContentMode="compatibility"
          injectedJavaScript={injectedJS}
          onMessage={handleWebViewMessage}
          onLoadStart={() => handleVideoLoadStart(stream.id)}
          onLoadEnd={() => setTimeout(() => handleVideoLoad(stream.id), 2000)}
          onError={(e) => handleVideoError(stream.id)}
          onHttpError={(e) => handleVideoError(stream.id)}
          userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        />
        {videoLoading[stream.id] && (
          <View style={styles.videoLoadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <AppText style={styles.videoLoadingText}>
              {translations.loadingStream || 'Loading stream...'}
            </AppText>
          </View>
        )}
        {videoErrors[stream.id] && (
          <View style={styles.videoErrorOverlay}>
            <AppText style={styles.videoErrorText}>
              Stream unavailable in app
            </AppText>
            <AppText style={styles.videoErrorSubtext}>
              Tap below to watch the live stream on YouTube
            </AppText>
            <TouchableOpacity
              style={styles.openBrowserButtonLarge}
              onPress={() =>
                openInBrowser(`https://youtube.com/watch?v=${videoId}`)
              }
            >
              <ExternalLink size={20} color="#fff" />
              <AppText style={styles.openBrowserTextLarge}>
                Watch on YouTube
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderHLSPlayer = (stream) => (
    <View style={styles.videoContainer}>
      <HLSVideo
        uri={stream.streamUrl}
        style={styles.videoPlayer}
        onLoadStart={() => handleVideoLoadStart(stream.id)}
        onReady={() => handleVideoLoad(stream.id)}
        onError={() => handleVideoError(stream.id)}
      />
      {videoLoading[stream.id] && (
        <View style={styles.videoLoadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <AppText style={styles.videoLoadingText}>
            Loading HLS stream...
          </AppText>
        </View>
      )}
      {videoErrors[stream.id] && (
        <View style={styles.videoErrorOverlay}>
          <AppText style={styles.videoErrorText}>
            HLS Stream unavailable
          </AppText>
          <AppText style={styles.videoErrorSubtext}>
            Could not load this stream
          </AppText>
        </View>
      )}
    </View>
  );

  const renderFallbackPlayer = (stream) => {
    const videoId = getYouTubeVideoId(stream.streamUrl) || stream.streamUrl;
    return (
      <View style={styles.videoContainer}>
        <View style={styles.externalStreamContainer}>
          <Play size={48} color="#fff" opacity={0.8} />
          <AppText style={styles.externalStreamText}>
            {stream.streamType?.toUpperCase() || 'EXTERNAL'} Stream
          </AppText>
          <AppText style={styles.externalStreamSubtext}>
            {stream.streamType === 'youtube'
              ? 'Tap below to watch in YouTube app'
              : 'This stream type must be opened externally'}
          </AppText>
          <TouchableOpacity
            style={[
              styles.openBrowserButtonLarge,
              {
                backgroundColor:
                  stream.streamType === 'youtube' ? '#FF0000' : '#3B82F6',
              },
            ]}
            onPress={() => {
              if (stream.streamType === 'youtube' && videoId) {
                openInBrowser(`https://www.youtube.com/watch?v=${videoId}`);
              } else {
                openInBrowser(stream.streamUrl);
              }
            }}
          >
            <ExternalLink size={20} color="#fff" />
            <AppText style={styles.openBrowserTextLarge}>
              {stream.streamType === 'youtube'
                ? 'Open in YouTube'
                : 'Watch in Browser'}
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderStreamPlayer = (stream) => {
    switch (stream.streamType) {
      case 'youtube':
        return renderYouTubePlayer(stream);
      case 'hls':
        return renderHLSPlayer(stream);
      default:
        return renderFallbackPlayer(stream);
    }
  };

  // ─── Comments ─────────────────────────────────────────────────────────────

  const renderComments = (streamId, commentList, commentsOpen) => (
    <View style={styles.commentsSection}>
      <AppText style={[styles.sectionLabel, { color: colors.text }]}>
        💬 Comments ({commentList.length})
      </AppText>

      <ScrollView style={styles.commentsList} nestedScrollEnabled>
        {commentList.length === 0 ? (
          <AppText style={[styles.emptyHint, { color: colors.textSecondary }]}>
            No comments yet. Be the first!
          </AppText>
        ) : (
          commentList.map((c, index) => (
            <View key={c.id}>
              <View style={styles.commentBubble}>
                <View style={styles.commentMeta}>
                  <AppText
                    style={[styles.commentName, { color: colors.primary }]}
                  >
                    {c.name?.trim() || 'Anonymous'}
                  </AppText>
                  {c.location?.trim() ? (
                    <AppText
                      style={[
                        styles.commentLocation,
                        { color: colors.textSecondary },
                      ]}
                    >
                      📍 {c.location}
                    </AppText>
                  ) : null}
                </View>
                <AppText style={[styles.commentText, { color: colors.text }]}>
                  {c.text}
                </AppText>
              </View>
              {index < commentList.length - 1 && (
                <View
                  style={[
                    styles.commentDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
              )}
            </View>
          ))
        )}
      </ScrollView>
      <View
        style={[styles.sectionDivider, { backgroundColor: colors.border }]}
      />
      {commentsOpen ? (
        <View
          style={[
            styles.commentInputContainer,
            { backgroundColor: colors.card },
          ]}
        >
          {/* Name + Location row */}
          <View style={styles.commentFieldsRow}>
            <TextInput
              value={commentName}
              onChangeText={setCommentName}
              placeholder="Your name *"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.commentFieldInput,
                { color: colors.text, borderColor: colors.border },
              ]}
              maxLength={50}
            />
            <TextInput
              value={commentLocation}
              onChangeText={setCommentLocation}
              placeholder="Location (optional)"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.commentFieldInput,
                { color: colors.text, borderColor: colors.border },
              ]}
              maxLength={50}
            />
          </View>

          {/* Message + Send row */}
          <View style={styles.commentInputRow}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Add a comment..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.commentTextInput, { color: colors.text }]}
              maxLength={300}
              returnKeyType="send"
              onSubmitEditing={() => handlePostComment(streamId)}
            />
            <TouchableOpacity
              onPress={() => handlePostComment(streamId)}
              disabled={posting || !commentText.trim() || !commentName.trim()}
              style={styles.sendBtn}
            >
              {posting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Send
                  size={20}
                  color={
                    commentText.trim() && commentName.trim()
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <AppText
          style={[styles.commentsClosed, { color: colors.textSecondary }]}
        >
          Comments are closed for this stream
        </AppText>
      )}
    </View>
  );

  // ─── Section Divider ──────────────────────────────────────────────────────

  const renderSectionDivider = (label) => (
    <View style={styles.dividerRow}>
      <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      <AppText style={[styles.dividerLabel, { color: colors.textSecondary }]}>
        {label}
      </AppText>
      <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
    </View>
  );

  // ─── Stream Log ───────────────────────────────────────────────────────────

  const renderStreamLog = () => (
    <View style={styles.logSection}>
      {renderSectionDivider('PAST STREAMS')}

      {/* Filter bar */}
      <View style={styles.filterRow}>
        <View
          style={[styles.filterInputWrap, { backgroundColor: colors.card }]}
        >
          <Search size={13} color={colors.textSecondary} />
          <TextInput
            value={searchTitle}
            onChangeText={setSearchTitle}
            placeholder="Search by title..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.filterTextInput, { color: colors.text }]}
            returnKeyType="search"
          />
          {searchTitle.length > 0 && (
            <TouchableOpacity onPress={() => setSearchTitle('')}>
              <X size={13} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.datePickerBtn,
            {
              backgroundColor: colors.card,
              borderColor: selectedDate ? colors.primary : 'transparent',
              borderWidth: 1,
            },
          ]}
          onPress={() => setShowDatePicker(true)}
        >
          <Calendar
            size={13}
            color={selectedDate ? colors.primary : colors.textSecondary}
          />
          <AppText
            style={[
              styles.datePickerText,
              { color: selectedDate ? colors.primary : colors.textSecondary },
            ]}
          >
            {selectedDate
              ? selectedDate.toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Date'}
          </AppText>
          {selectedDate && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                setSelectedDate(null);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={13} color={colors.primary} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        {hasActiveFilter && (
          <TouchableOpacity
            style={[styles.clearAllBtn, { backgroundColor: colors.card }]}
            onPress={clearFilters}
          >
            <AppText style={[styles.clearAllText, { color: colors.primary }]}>
              Clear
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {hasActiveFilter && (
        <AppText style={[styles.filterResult, { color: colors.textSecondary }]}>
          {filteredStreamLog.length} result
          {filteredStreamLog.length !== 1 ? 's' : ''} found
        </AppText>
      )}

      {filteredStreamLog.length === 0 && !logLoading && (
        <AppText style={[styles.emptyLogText, { color: colors.textSecondary }]}>
          {hasActiveFilter
            ? 'No streams match your search'
            : 'No past streams yet'}
        </AppText>
      )}

      {filteredStreamLog.map((stream) => {
        const isExpanded = expandedLogId === stream.id;
        const details = logDetails[stream.id];
        const detailsLoading = logDetailsLoading[stream.id];

        return (
          <View
            key={stream.id}
            style={[styles.logCard, { backgroundColor: colors.card }]}
          >
            <TouchableOpacity
              style={styles.logCardHeader}
              onPress={() => handleToggleLogExpand(stream)}
              activeOpacity={0.7}
            >
              <View style={styles.logCardInfo}>
                <AppText
                  style={[styles.logCardTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {stream.title}
                </AppText>
                <View style={styles.logCardMeta}>
                  <AppText
                    style={[
                      styles.logMetaText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    💬 {stream.commentCount || 0}
                  </AppText>
                  {stream.createdAt && (
                    <AppText
                      style={[
                        styles.logMetaText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      📅 {new Date(stream.createdAt).toLocaleDateString()}
                    </AppText>
                  )}
                </View>
              </View>
              {isExpanded ? (
                <ChevronUp size={18} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>

            {isExpanded && (
              <View
                style={[
                  styles.logCardExpanded,
                  { borderTopColor: colors.border },
                ]}
              >
                {detailsLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary}
                    style={{ marginVertical: 12 }}
                  />
                ) : (
                  <>
                    {stream.description ? (
                      <AppText
                        style={[
                          styles.logCardDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {stream.description}
                      </AppText>
                    ) : null}

                    {/* ── Recording player ── */}
                    {stream.streamUrl ? (
                      playingRecordingId === stream.id ? (
                        <View style={styles.recordingPlayerContainer}>
                          <WebView
                            key={`rec-${stream.id}`}
                            source={{
                              uri: `https://www.youtube.com/embed/${stream.streamUrl}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1&origin=https://mountaingks.org`,
                              headers: { Referer: 'https://mountaingks.org' },
                            }}
                            style={{ flex: 1 }}
                            allowsInlineMediaPlayback={true}
                            mediaPlaybackRequiresUserAction={false}
                            allowsFullscreenVideo={true}
                            javaScriptEnabled={true}
                            domStorageEnabled={true}
                            scrollEnabled={false}
                            userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                          />
                          <TouchableOpacity
                            style={styles.recordingCloseBtn}
                            onPress={() => setPlayingRecordingId(null)}
                          >
                            <X size={14} color="#fff" />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View style={styles.recordingRow}>
                          <TouchableOpacity
                            style={[
                              styles.watchRecordingBtn,
                              { backgroundColor: colors.primary },
                            ]}
                            onPress={() =>
                              router.push({
                                pathname: '/live/recording',
                                params: {
                                  videoId: stream.streamUrl,
                                  title: stream.title,
                                  streamId: stream.id,
                                },
                              })
                            }
                          >
                            <Play size={15} color="#fff" />
                            <AppText style={styles.watchRecordingText}>
                              Watch Recording
                            </AppText>
                          </TouchableOpacity>
                          {/* <TouchableOpacity
                            style={[
                              styles.watchYouTubeBtn,
                              { borderColor: colors.primary },
                            ]}
                            onPress={() =>
                              openInBrowser(
                                `https://youtube.com/watch?v=${stream.streamUrl}`,
                              )
                            }
                          >
                            <ExternalLink size={15} color={colors.primary} />
                            <AppText
                              style={[
                                styles.watchYouTubeBtnText,
                                { color: colors.primary },
                              ]}
                            >
                              YouTube
                            </AppText>
                          </TouchableOpacity> */}
                        </View>
                      )
                    ) : null}

                    <AppText
                      style={[styles.sectionLabel, { color: colors.text }]}
                    >
                      💬 Comments ({(details?.comments || []).length})
                    </AppText>
                    {(details?.comments || []).length === 0 ? (
                      <AppText
                        style={[
                          styles.emptyHint,
                          { color: colors.textSecondary },
                        ]}
                      >
                        No comments on this stream
                      </AppText>
                    ) : (
                      details.comments.map((c, index) => (
                        <View key={c.id}>
                          <View style={styles.commentBubble}>
                            <View style={styles.commentMeta}>
                              <AppText
                                style={[
                                  styles.commentName,
                                  { color: colors.primary },
                                ]}
                              >
                                {c.name?.trim() || 'Anonymous'}
                              </AppText>
                              {c.location?.trim() ? (
                                <AppText
                                  style={[
                                    styles.commentLocation,
                                    { color: colors.textSecondary },
                                  ]}
                                >
                                  📍 {c.location}
                                </AppText>
                              ) : null}
                            </View>
                            <AppText
                              style={[
                                styles.commentText,
                                { color: colors.text },
                              ]}
                            >
                              {c.text}
                            </AppText>
                          </View>
                          {index < details.comments.length - 1 && (
                            <View
                              style={[
                                styles.commentDivider,
                                { backgroundColor: colors.border },
                              ]}
                            />
                          )}
                        </View>
                      ))
                    )}
                  </>
                )}
              </View>
            )}
          </View>
        );
      })}

      {!hasActiveFilter && logHasMore && (
        <TouchableOpacity
          style={[styles.loadMoreBtn, { backgroundColor: colors.card }]}
          onPress={() => fetchStreamLog(false)}
          disabled={logLoading}
        >
          {logLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <AppText style={[styles.loadMoreText, { color: colors.primary }]}>
              Load more
            </AppText>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  // ─── Main Render ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaWrapper>
        <TopNavigation
          showBackButton={true}
          title={translations.live || 'Live'}
        />
        <View
          style={[
            styles.centerContainer,
            { backgroundColor: colors.background },
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText
            style={[styles.loadingText, { color: colors.textSecondary }]}
          >
            {translations.liveStreamLoading || 'Loading streams...'}
          </AppText>
        </View>
      </SafeAreaWrapper>
    );
  }

  return (
    <SafeAreaWrapper>
      <TopNavigation
        showBackButton={true}
        title={translations.live || 'Live'}
      />

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={setSelectedDate}
        selectedDate={selectedDate}
        colors={colors}
      />

      <View
        style={[styles.headerActions, { backgroundColor: colors.background }]}
      >
        <TouchableOpacity
          style={[styles.refreshButton, { backgroundColor: colors.card }]}
          onPress={onRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={18}
            color={colors.primary}
            style={refreshing && styles.refreshingIcon}
          />
          <AppText
            style={[styles.refreshButtonText, { color: colors.primary }]}
          >
            {refreshing
              ? translations.refreshing || 'Refreshing...'
              : translations.refreshStreams || 'Refresh Streams'}
          </AppText>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ backgroundColor: colors.background }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {/* ── Active stream ── */}
          {streams.length > 0 ? (
            streams.map((stream) => (
              <View
                key={stream.id}
                style={[styles.streamCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.streamHeader}>
                  <AppText style={[styles.streamTitle, { color: colors.text }]}>
                    {stream.title}
                  </AppText>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: stream.isActive
                          ? '#10B98120'
                          : '#6B728020',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: stream.isActive
                            ? '#10B981'
                            : '#6B7280',
                        },
                      ]}
                    />
                    <AppText
                      style={[
                        styles.statusText,
                        { color: stream.isActive ? '#10B981' : '#6B7280' },
                      ]}
                    >
                      {stream.isActive
                        ? translations.liveLabel || 'LIVE'
                        : translations.offlineLabel || 'OFFLINE'}
                    </AppText>
                  </View>
                </View>

                {stream.isActive && stream.streamUrl ? (
                  renderStreamPlayer(stream)
                ) : (
                  <View style={styles.offlineContainer}>
                    <AppText style={styles.offlineText}>
                      {translations.streamOffline || 'Stream Offline'}
                    </AppText>
                    <AppText
                      style={[
                        styles.offlineSubtext,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {translations.streamNotActive ||
                        'This stream is currently not active'}
                    </AppText>
                  </View>
                )}

                {renderComments(stream.id, comments, canComment(stream))}
              </View>
            ))
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <AppText style={[styles.emptyTitle, { color: colors.text }]}>
                {translations.noActiveStreams || 'No Active Stream'}
              </AppText>
              <AppText
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                {translations.checkBackLaterLive ||
                  'Check back later for live streams'}
              </AppText>
            </View>
          )}

          {renderStreamLog()}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaWrapper>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: { marginTop: 12, fontSize: 14 },

  headerActions: { paddingHorizontal: 16, paddingVertical: 8 },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  refreshButtonText: { fontSize: 14, fontWeight: '600' },
  refreshingIcon: { transform: [{ rotate: '360deg' }] },

  streamCard: {
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  streamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  streamTitle: { fontSize: 18, fontWeight: 'bold', flex: 1, marginRight: 12 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
  statusText: { fontSize: 10, fontWeight: '600' },

  // Video — restored from working version
  videoContainer: {
    height: 220,
    backgroundColor: '#000',
    position: 'relative',
  },
  videoPlayer: { width: '100%', height: '100%' },
  webView: { flex: 1, backgroundColor: '#000' },
  videoLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  videoLoadingText: { color: '#fff', marginTop: 8, fontSize: 14 },
  videoErrorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 10,
  },
  videoErrorText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  videoErrorSubtext: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 16,
    textAlign: 'center',
  },
  externalStreamContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.9)',
    padding: 20,
  },
  externalStreamText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
  },
  externalStreamSubtext: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginBottom: 20,
  },
  openBrowserButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  openBrowserTextLarge: { color: '#fff', fontSize: 16, fontWeight: '600' },
  offlineContainer: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  offlineText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  offlineSubtext: { fontSize: 14, color: '#999' },

  // Comments
  commentsSection: { paddingHorizontal: 16, paddingBottom: 16 },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  commentInputDivider: {
    width: '100%',
    height: 0.5,
    backgroundColor: '#00000',
  },
  commentsList: { maxHeight: 240 },
  commentBubble: { paddingVertical: 10 },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  commentName: { fontSize: 13, fontWeight: '700' },
  commentLocation: { fontSize: 12 },
  commentText: { fontSize: 14, lineHeight: 20 },
  commentDivider: { height: 1, marginVertical: 2 },
  commentInputContainer: {
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
    gap: 8,
  },
  sectionDivider: {
    height: 1,
    marginTop: 12,
    marginBottom: 4,
  },
  commentFieldsRow: { flexDirection: 'row', gap: 8 },
  commentFieldInput: {
    flex: 1,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 6,
    borderColor: '#cccccc',
    borderWidth: 0.5,
  },
  commentTextInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  sendBtn: { padding: 4 },
  commentsClosed: { fontSize: 13, marginTop: 8, textAlign: 'center' },
  emptyHint: { fontSize: 13, marginBottom: 8 },

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 16,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginHorizontal: 12,
  },

  // Filter
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 6,
    gap: 8,
  },
  filterInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  filterTextInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 5,
  },
  datePickerText: { fontSize: 13, fontWeight: '500' },
  clearAllBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  clearAllText: { fontSize: 13, fontWeight: '600' },
  filterResult: { fontSize: 12, marginHorizontal: 16, marginBottom: 8 },

  // Stream log
  logSection: { marginBottom: 8 },
  emptyLogText: {
    fontSize: 14,
    textAlign: 'center',
    marginHorizontal: 16,
    marginVertical: 16,
  },
  logCard: {
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
  },
  logCardHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  logCardInfo: { flex: 1 },
  logCardTitle: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  logCardMeta: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  logMetaText: { fontSize: 12 },
  logCardExpanded: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 1,
  },
  logCardDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
    marginTop: 10,
  },
  loadMoreBtn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  loadMoreText: { fontSize: 14, fontWeight: '600' },

  emptyState: {
    margin: 16,
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', marginBottom: 20 },

  // Date picker modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModal: {
    width: '85%',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  pickerTitle: { fontSize: 16, fontWeight: '700' },
  pickerColumns: { flexDirection: 'row', padding: 12, gap: 8 },
  pickerColumn: { flex: 1, alignItems: 'center' },
  pickerColLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  pickerScroll: { height: 180, width: '100%' },
  pickerItem: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 2,
  },
  pickerItemText: { fontSize: 14 },
  pickerConfirmBtn: {
    margin: 16,
    marginTop: 8,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  pickerConfirmText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  // Recording playback
  recordingPlayerContainer: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: '#000',
    position: 'relative',
  },
  recordingCloseBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  recordingRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    marginTop: 4,
  },
  watchRecordingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    gap: 6,
  },
  watchRecordingText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  watchYouTubeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  watchYouTubeBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

// WORKING VERSION BEFORE COMMENTS AND REACTIONS WERE ADDED - RETAINED FOR REFERENCE
// import React, { useState, useRef } from 'react';
// import {
//   View,
//   StyleSheet,
//   TouchableOpacity,
//   ActivityIndicator,
//   ScrollView,
//   RefreshControl,
//   Alert,
//   Linking,
//   Dimensions,
// } from 'react-native';
// import { Video, ResizeMode } from 'expo-av';
// import { RefreshCw, ExternalLink, Play } from 'lucide-react-native';
// import { WebView } from 'react-native-webview';
// import { SafeAreaWrapper } from '../../components/ui/SafeAreaWrapper';
// import { TopNavigation } from '../../components/TopNavigation';
// import { useTheme } from '../../contexts/ThemeContext';
// import { useLanguage } from '../../contexts/LanguageContext';
// import { useLiveStream } from '../../contexts/LiveStreamContexts';
// import { getYouTubeVideoId } from '../../services/dataService';
// import { AppText } from '../../components/ui/AppText';

// const { width: screenWidth } = Dimensions.get('window');

// export default function LiveStreamScreen() {
//   const { colors } = useTheme();
//   const { translations } = useLanguage();

//   // ✅ All stream data and fetching now comes from the shared context
//   const { liveStream, loading, fetchLiveStream } = useLiveStream();

//   const [refreshing, setRefreshing] = useState(false);
//   const [videoLoading, setVideoLoading] = useState({});
//   const [videoErrors, setVideoErrors] = useState({});
//   const webViewRefs = useRef({});

//   // Derive the streams array from the single liveStream object the context provides
//   const streams = liveStream ? [liveStream] : [];

//   const onRefresh = async () => {
//     setRefreshing(true);
//     await fetchLiveStream();
//     setRefreshing(false);
//   };

//   const handleVideoLoadStart = (streamId) => {
//     setVideoLoading((prev) => ({ ...prev, [streamId]: true }));
//     setVideoErrors((prev) => ({ ...prev, [streamId]: false }));
//   };

//   const handleVideoLoad = (streamId) => {
//     setVideoLoading((prev) => ({ ...prev, [streamId]: false }));
//   };

//   const handleVideoError = (streamId, error) => {
//     setVideoLoading((prev) => ({ ...prev, [streamId]: false }));
//     setVideoErrors((prev) => ({ ...prev, [streamId]: true }));
//   };

//   const openInBrowser = (url) => {
//     Linking.openURL(url).catch(() =>
//       Alert.alert(
//         translations.error || 'Error',
//         translations.openLinkError || 'Could not open link',
//       ),
//     );
//   };

//   const renderYouTubePlayer = (stream) => {
//     const videoId = getYouTubeVideoId(stream.streamUrl) || stream.streamUrl;
//     if (!videoId) return renderFallbackPlayer(stream);

//     // ✅ origin parameter tells YouTube this is a trusted embed
//     const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&fs=1&origin=https://mountaingks.org`;

//     const injectedJS = `
//       (function() {
//         var checkInterval = setInterval(function() {
//           var errorScreen = document.querySelector('.ytp-error');
//           if (errorScreen) {
//             clearInterval(checkInterval);
//             window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'YT_ERROR' }));
//           }
//         }, 1000);
//         setTimeout(function() { clearInterval(checkInterval); }, 10000);
//       })();
//       true;
//     `;

//     const handleWebViewMessage = (event) => {
//       try {
//         const msg = JSON.parse(event.nativeEvent.data);
//         if (msg.type === 'YT_ERROR') {
//           handleVideoError(stream.id, { type: 'embed_blocked' });
//         }
//       } catch (_) {}
//     };

//     return (
//       <View style={styles.videoContainer}>
//         <WebView
//           key={`yt-${stream.id}`}
//           source={{
//             uri: embedUrl,
//             headers: {
//               // ✅ Referer header makes YouTube treat this as a legitimate embed
//               Referer: 'https://mountaingks.org',
//             },
//           }}
//           style={styles.webView}
//           allowsInlineMediaPlayback={true}
//           mediaPlaybackRequiresUserAction={false}
//           allowsFullscreenVideo={true}
//           javaScriptEnabled={true}
//           domStorageEnabled={true}
//           startInLoadingState={true}
//           scrollEnabled={false}
//           bounces={false}
//           overScrollMode="never"
//           scalesPageToFit={false}
//           mixedContentMode="compatibility"
//           injectedJavaScript={injectedJS}
//           onMessage={handleWebViewMessage}
//           onLoadStart={() => handleVideoLoadStart(stream.id)}
//           onLoadEnd={() => setTimeout(() => handleVideoLoad(stream.id), 2000)}
//           onError={(e) => handleVideoError(stream.id, e.nativeEvent)}
//           onHttpError={(e) => handleVideoError(stream.id, e.nativeEvent)}
//           // ✅ Desktop Chrome userAgent — avoids YouTube's mobile WebView blocking
//           userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
//         />
//         {videoLoading[stream.id] && (
//           <View style={styles.videoLoadingOverlay}>
//             <ActivityIndicator size="large" color="#fff" />
//             <AppText style={styles.videoLoadingText}>
//               {translations.loadingStream || 'Loading stream...'}
//             </AppText>
//           </View>
//         )}
//         {videoErrors[stream.id] && (
//           <View style={styles.videoErrorOverlay}>
//             <AppText style={styles.videoErrorText}>
//               {'Stream unavailable in app'}
//             </AppText>
//             <AppText style={styles.videoErrorSubtext}>
//               {'Tap below to watch the live stream on YouTube'}
//             </AppText>
//             <TouchableOpacity
//               style={styles.openBrowserButtonLarge}
//               onPress={() =>
//                 openInBrowser(`https://youtube.com/watch?v=${videoId}`)
//               }
//             >
//               <ExternalLink size={20} color="#fff" />
//               <AppText style={styles.openBrowserTextLarge}>
//                 {'Watch on YouTube'}
//               </AppText>
//             </TouchableOpacity>
//           </View>
//         )}
//       </View>
//     );
//   };

//   const renderHLSPlayer = (stream) => {
//     return (
//       <View style={styles.videoContainer}>
//         <Video
//           source={{ uri: stream.streamUrl }}
//           style={styles.videoPlayer}
//           resizeMode={ResizeMode.CONTAIN}
//           shouldPlay={true}
//           isLooping={false}
//           isMuted={false}
//           useNativeControls={true}
//           onLoadStart={() => handleVideoLoadStart(stream.id)}
//           onReadyForDisplay={() => handleVideoLoad(stream.id)}
//           onError={(error) => handleVideoError(stream.id, error)}
//         />
//         {videoLoading[stream.id] && (
//           <View style={styles.videoLoadingOverlay}>
//             <ActivityIndicator size="large" color="#fff" />
//             <AppText style={styles.videoLoadingText}>
//               {translations.loadingHLSStream || 'Loading HLS stream...'}
//             </AppText>
//           </View>
//         )}
//         {videoErrors[stream.id] && (
//           <View style={styles.videoErrorOverlay}>
//             <AppText style={styles.videoErrorText}>
//               {translations.hlsStreamUnavailable || 'HLS Stream unavailable'}
//             </AppText>
//             <AppText style={styles.videoErrorSubtext}>
//               {translations.couldNotLoadStream || 'Could not load this stream'}
//             </AppText>
//           </View>
//         )}
//       </View>
//     );
//   };

//   const renderFallbackPlayer = (stream) => {
//     const videoId = getYouTubeVideoId(stream.streamUrl) || stream.streamUrl;
//     return (
//       <View style={styles.videoContainer}>
//         <View style={styles.externalStreamContainer}>
//           <Play size={48} color="#fff" opacity={0.8} />
//           <AppText style={styles.externalStreamText}>
//             {stream.streamType?.toUpperCase() ||
//               translations.external ||
//               'EXTERNAL'}{' '}
//             {translations.streamLabel || 'Stream'}
//           </AppText>
//           <AppText style={styles.externalStreamSubtext}>
//             {stream.streamType === 'youtube'
//               ? translations.tapToWatchYouTube ||
//                 'Tap below to watch in YouTube app'
//               : translations.externalStreamExternalOnly ||
//                 'This stream type must be opened externally'}
//           </AppText>
//           <TouchableOpacity
//             style={[
//               styles.openBrowserButtonLarge,
//               {
//                 backgroundColor:
//                   stream.streamType === 'youtube' ? '#FF0000' : '#3B82F6',
//               },
//             ]}
//             onPress={() => {
//               if (stream.streamType === 'youtube' && videoId) {
//                 openInBrowser(`https://www.youtube.com/watch?v=${videoId}`);
//               } else {
//                 openInBrowser(stream.streamUrl);
//               }
//             }}
//           >
//             <ExternalLink size={20} color="#fff" />
//             <AppText style={styles.openBrowserTextLarge}>
//               {stream.streamType === 'youtube'
//                 ? translations.openInYouTube || 'Open in YouTube'
//                 : translations.watchInBrowser || 'Watch in Browser'}
//             </AppText>
//           </TouchableOpacity>
//         </View>
//       </View>
//     );
//   };

//   const renderStreamPlayer = (stream) => {
//     switch (stream.streamType) {
//       case 'youtube':
//         return renderYouTubePlayer(stream);
//       case 'hls':
//         return renderHLSPlayer(stream);
//       default:
//         return renderFallbackPlayer(stream);
//     }
//   };

//   if (loading) {
//     return (
//       <SafeAreaWrapper>
//         <TopNavigation
//           showBackButton={true}
//           title={translations.live || 'Live'}
//         />
//         <View
//           style={[
//             styles.centerContainer,
//             { backgroundColor: colors.background },
//           ]}
//         >
//           <ActivityIndicator size="large" color={colors.primary} />
//           <AppText
//             style={[styles.loadingText, { color: colors.textSecondary }]}
//           >
//             {translations.liveStreamLoading || 'Loading streams...'}
//           </AppText>
//         </View>
//       </SafeAreaWrapper>
//     );
//   }

//   return (
//     <SafeAreaWrapper>
//       <TopNavigation
//         showBackButton={true}
//         title={translations.live || 'Live'}
//       />

//       <View
//         style={[styles.headerActions, { backgroundColor: colors.background }]}
//       >
//         <TouchableOpacity
//           style={[styles.refreshButton, { backgroundColor: colors.card }]}
//           onPress={onRefresh}
//           disabled={refreshing}
//         >
//           <RefreshCw
//             size={18}
//             color={colors.primary}
//             style={refreshing && styles.refreshingIcon}
//           />
//           <AppText
//             style={[styles.refreshButtonText, { color: colors.primary }]}
//           >
//             {refreshing
//               ? translations.refreshing || 'Refreshing...'
//               : translations.refreshStreams || 'Refresh Streams'}
//           </AppText>
//         </TouchableOpacity>
//       </View>

//       <ScrollView
//         style={{ backgroundColor: colors.background }}
//         refreshControl={
//           <RefreshControl
//             refreshing={refreshing}
//             onRefresh={onRefresh}
//             colors={[colors.primary]}
//             tintColor={colors.primary}
//           />
//         }
//       >
//         {streams.map((stream) => (
//           <View
//             key={stream.id}
//             style={[styles.streamCard, { backgroundColor: colors.card }]}
//           >
//             <View style={styles.streamHeader}>
//               <AppText style={[styles.streamTitle, { color: colors.text }]}>
//                 {stream.title}
//               </AppText>
//               <View
//                 style={[
//                   styles.statusBadge,
//                   {
//                     backgroundColor: stream.isActive
//                       ? '#10B98120'
//                       : '#6B728020',
//                   },
//                 ]}
//               >
//                 <View
//                   style={[
//                     styles.statusDot,
//                     {
//                       backgroundColor: stream.isActive ? '#10B981' : '#6B7280',
//                     },
//                   ]}
//                 />
//                 <AppText
//                   style={[
//                     styles.statusText,
//                     { color: stream.isActive ? '#10B981' : '#6B7280' },
//                   ]}
//                 >
//                   {stream.isActive
//                     ? translations.liveLabel || 'LIVE'
//                     : translations.offlineLabel || 'OFFLINE'}
//                 </AppText>
//               </View>
//             </View>

//             {stream.isActive && stream.streamUrl ? (
//               renderStreamPlayer(stream)
//             ) : (
//               <View style={styles.offlineContainer}>
//                 <AppText style={styles.offlineText}>
//                   {translations.streamOffline || 'Stream Offline'}
//                 </AppText>
//                 <AppText style={styles.offlineSubtext}>
//                   {translations.streamNotActive ||
//                     'This stream is currently not active'}
//                 </AppText>
//               </View>
//             )}

//             <View style={styles.streamInfo}>
//               {stream.description && (
//                 <AppText
//                   style={[
//                     styles.streamDescription,
//                     { color: colors.textSecondary },
//                   ]}
//                 >
//                   {stream.description}
//                 </AppText>
//               )}
//               {stream.schedule && (
//                 <AppText
//                   style={[styles.streamSchedule, { color: colors.primary }]}
//                 >
//                   📅 {stream.schedule}
//                 </AppText>
//               )}
//               <AppText
//                 style={[styles.streamType, { color: colors.textSecondary }]}
//               >
//                 {translations.streamTypeLabel || 'Type:'}{' '}
//                 {stream.streamType?.toUpperCase() ||
//                   translations.unknown ||
//                   'Unknown'}
//               </AppText>
//             </View>
//           </View>
//         ))}

//         {streams.length === 0 && (
//           <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
//             <AppText style={[styles.emptyTitle, { color: colors.text }]}>
//               {translations.noActiveStreams || 'No Active Stream'}
//             </AppText>
//             <AppText
//               style={[styles.emptySubtitle, { color: colors.textSecondary }]}
//             >
//               {translations.checkBackLaterLive ||
//                 'Check back later for live streams'}
//             </AppText>
//             <TouchableOpacity
//               style={[
//                 styles.refreshButtonLarge,
//                 { backgroundColor: colors.primary },
//               ]}
//               onPress={onRefresh}
//             >
//               <RefreshCw size={20} color="#fff" />
//               <AppText style={styles.refreshButtonLargeText}>
//                 {translations.refresh || 'Refresh'}
//               </AppText>
//             </TouchableOpacity>
//           </View>
//         )}
//       </ScrollView>
//     </SafeAreaWrapper>
//   );
// }

// const styles = StyleSheet.create({
//   centerContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 40,
//   },
//   loadingText: {
//     marginTop: 12,
//     fontSize: 14,
//   },
//   headerActions: {
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//   },
//   refreshButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 12,
//     paddingHorizontal: 16,
//     borderRadius: 8,
//     gap: 8,
//   },
//   refreshButtonText: {
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   refreshingIcon: {
//     transform: [{ rotate: '360deg' }],
//   },
//   streamCard: {
//     margin: 16,
//     borderRadius: 12,
//     overflow: 'hidden',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 8,
//     elevation: 4,
//   },
//   streamHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     padding: 16,
//     paddingBottom: 8,
//   },
//   streamTitle: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     flex: 1,
//     marginRight: 12,
//   },
//   statusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   statusDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     marginRight: 4,
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '600',
//   },
//   videoContainer: {
//     height: 220,
//     backgroundColor: '#000',
//     position: 'relative',
//   },
//   videoPlayer: {
//     width: '100%',
//     height: '100%',
//   },
//   webView: {
//     flex: 1,
//     backgroundColor: '#000',
//   },
//   videoLoadingOverlay: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(0,0,0,0.8)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     zIndex: 10,
//   },
//   videoLoadingText: {
//     color: '#fff',
//     marginTop: 8,
//     fontSize: 14,
//   },
//   videoErrorOverlay: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(0,0,0,0.9)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//     zIndex: 10,
//   },
//   videoErrorText: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//     marginBottom: 8,
//   },
//   videoErrorSubtext: {
//     color: '#fff',
//     fontSize: 14,
//     opacity: 0.8,
//     marginBottom: 16,
//     textAlign: 'center',
//   },
//   externalStreamContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: 'rgba(0,0,0,0.9)',
//     padding: 20,
//   },
//   externalStreamText: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//     marginTop: 12,
//     marginBottom: 8,
//   },
//   externalStreamSubtext: {
//     color: '#fff',
//     fontSize: 14,
//     opacity: 0.7,
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   openBrowserButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     borderRadius: 6,
//     gap: 8,
//   },
//   openBrowserText: {
//     color: '#fff',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   openBrowserButtonLarge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 24,
//     paddingVertical: 12,
//     borderRadius: 8,
//     gap: 8,
//   },
//   openBrowserTextLarge: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   offlineContainer: {
//     height: 220,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: 'rgba(0,0,0,0.1)',
//   },
//   offlineText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#666',
//     marginBottom: 8,
//   },
//   offlineSubtext: {
//     fontSize: 14,
//     color: '#999',
//   },
//   streamInfo: {
//     padding: 16,
//   },
//   streamDescription: {
//     fontSize: 14,
//     lineHeight: 20,
//     marginBottom: 8,
//   },
//   streamSchedule: {
//     fontSize: 12,
//     fontWeight: '600',
//     marginBottom: 4,
//   },
//   streamType: {
//     fontSize: 11,
//     fontStyle: 'italic',
//   },
//   emptyState: {
//     margin: 20,
//     padding: 40,
//     borderRadius: 12,
//     alignItems: 'center',
//   },
//   emptyTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     marginBottom: 8,
//   },
//   emptySubtitle: {
//     fontSize: 14,
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   refreshButtonLarge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 24,
//     paddingVertical: 12,
//     borderRadius: 8,
//     gap: 8,
//   },
//   refreshButtonLargeText: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//   },
// });
