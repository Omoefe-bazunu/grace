import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
} from 'react-native';
import { Plus, Trash2, Edit2, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { SafeAreaWrapper } from '@/components/ui/SafeAreaWrapper';
import { TopNavigation } from '@/components/TopNavigation';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import * as DocumentPicker from 'expo-document-picker';
import { apiClient } from '@/utils/api';
import {
  getChoirMaterialsPaginated,
  createChoirMaterial,
  updateChoirMaterial,
  deleteChoirMaterial,
} from '@/services/dataService';

const PARTS = ['soprano', 'alto', 'tenor', 'bass'];

const UploadProgress = ({ state, colors }) => {
  if (!state) return null;
  const { status, progress } = state;
  const color =
    status === 'success'
      ? '#10B981'
      : status === 'error'
        ? '#EF4444'
        : colors.primary;
  const label =
    status === 'success'
      ? 'Upload complete'
      : status === 'error'
        ? 'Upload failed'
        : `Uploading... ${progress}%`;
  return (
    <View style={{ marginTop: 8 }}>
      <AppText
        style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}
      >
        {label}
      </AppText>
      <View
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.border,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${status === 'error' ? 100 : progress}%`,
            height: '100%',
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
};

export default function AdminChoirScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState('list'); // 'list' | 'form'
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form state
  const [title, setTitle] = useState('');
  const [fullSongUrl, setFullSongUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [parts, setParts] = useState({
    soprano: { scoreUrl: '', wordsUrl: '' },
    alto: { scoreUrl: '', wordsUrl: '' },
    tenor: { scoreUrl: '', wordsUrl: '' },
    bass: { scoreUrl: '', wordsUrl: '' },
  });
  const [uploadProgress, setUploadProgress] = useState({});

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await getChoirMaterialsPaginated(50, null);
      setMaterials(res.materials);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'list') loadList();
  }, [tab]);

  const resetForm = () => {
    setTitle('');
    setFullSongUrl('');
    setPdfUrl('');
    setParts({
      soprano: { scoreUrl: '', wordsUrl: '' },
      alto: { scoreUrl: '', wordsUrl: '' },
      tenor: { scoreUrl: '', wordsUrl: '' },
      bass: { scoreUrl: '', wordsUrl: '' },
    });
    setEditingId(null);
    setUploadProgress({});
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setTitle(item.title || '');
    setFullSongUrl(item.fullSongUrl || '');
    setPdfUrl(item.pdfUrl || '');
    setParts({
      soprano: item.parts?.soprano || { scoreUrl: '', wordsUrl: '' },
      alto: item.parts?.alto || { scoreUrl: '', wordsUrl: '' },
      tenor: item.parts?.tenor || { scoreUrl: '', wordsUrl: '' },
      bass: item.parts?.bass || { scoreUrl: '', wordsUrl: '' },
    });
    setTab('form');
  };

  const putFile = async (file, fieldKey) => {
    setUploadProgress((p) => ({
      ...p,
      [fieldKey]: { status: 'uploading', progress: 0 },
    }));

    const configRes = await apiClient.getUploadConfig(
      'choir',
      file.name,
      file.mimeType,
    );
    const { uploadUrl, fileUrl } = configRes.data;
    const blob = await (await fetch(file.uri)).blob();

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', file.mimeType);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          setUploadProgress((p) => ({
            ...p,
            [fieldKey]: { status: 'uploading', progress: percent },
          }));
        }
      };
      xhr.onload = () => {
        if (xhr.status === 200 || xhr.status === 201) resolve(fileUrl);
        else reject(new Error(`Server responded with ${xhr.status}`));
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(blob);
    });
  };

  const uploadAudio = async (part, type) => {
    const fieldKey = `${part}_${type}`;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
      });
      if (result.canceled) return;
      const file = result.assets[0];

      const fileUrl = await putFile(file, fieldKey);

      setParts((prev) => ({
        ...prev,
        [part]: { ...prev[part], [`${type}Url`]: fileUrl },
      }));
      setUploadProgress((p) => ({
        ...p,
        [fieldKey]: { status: 'success', progress: 100 },
      }));
      Alert.alert('Upload complete', `${file.name} uploaded successfully.`);
    } catch (e) {
      setUploadProgress((p) => ({
        ...p,
        [fieldKey]: { status: 'error', progress: 0 },
      }));
      Alert.alert('Upload failed', e?.message || 'Could not upload audio');
    }
  };

  const uploadFullSong = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
      });
      if (result.canceled) return;
      const file = result.assets[0];

      const fileUrl = await putFile(file, 'full');

      setFullSongUrl(fileUrl);
      setUploadProgress((p) => ({
        ...p,
        full: { status: 'success', progress: 100 },
      }));
      Alert.alert('Upload complete', `${file.name} uploaded successfully.`);
    } catch (e) {
      setUploadProgress((p) => ({
        ...p,
        full: { status: 'error', progress: 0 },
      }));
      Alert.alert('Upload failed', e?.message || 'Could not upload full song');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      return Alert.alert('Validation', 'Title is required');
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        pdfUrl,
        fullSongUrl,
        parts,
      };
      if (editingId) {
        await updateChoirMaterial(editingId, payload);
      } else {
        await createChoirMaterial(payload);
      }
      Alert.alert('Success', editingId ? 'Updated' : 'Created', [
        {
          text: 'OK',
          onPress: () => {
            resetForm();
            setTab('list');
          },
        },
      ]);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.error || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteChoirMaterial(id);
          loadList();
        },
      },
    ]);
  };

  return (
    <SafeAreaWrapper>
      <TopNavigation showBackButton />

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[
            styles.tab,
            tab === 'list' && { backgroundColor: colors.primary },
          ]}
          onPress={() => setTab('list')}
        >
          <AppText
            style={{
              color: tab === 'list' ? '#fff' : colors.text,
              fontWeight: '600',
            }}
          >
            Existing
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            tab === 'form' && { backgroundColor: colors.primary },
          ]}
          onPress={() => {
            resetForm();
            setTab('form');
          }}
        >
          <AppText
            style={{
              color: tab === 'form' ? '#fff' : colors.text,
              fontWeight: '600',
            }}
          >
            {editingId ? 'Edit' : 'Add New'}
          </AppText>
        </TouchableOpacity>
      </View>

      {tab === 'list' ? (
        loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          <FlatList
            data={materials}
            keyExtractor={(i) => i.id}
            contentContainerStyle={{ padding: 16 }}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.listCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <AppText
                  style={[styles.listTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.title}
                </AppText>
                <View style={styles.listActions}>
                  <TouchableOpacity
                    onPress={() => startEdit(item)}
                    style={{ marginRight: 16 }}
                  >
                    <Edit2 size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item.id)}>
                    <Trash2 size={18} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <AppText
                style={{
                  textAlign: 'center',
                  marginTop: 40,
                  color: colors.textSecondary,
                }}
              >
                No materials yet
              </AppText>
            }
          />
        )
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 80 }}>
          {/* Title - only required field */}
          <AppText style={[styles.label, { color: colors.text }]}>
            Title *
          </AppText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
            placeholder="Song title"
            placeholderTextColor={colors.textSecondary}
          />

          {/* PDF link - optional */}
          <AppText style={[styles.label, { color: colors.text }]}>
            Sofa PDF (Google Drive link)
          </AppText>
          <TextInput
            value={pdfUrl}
            onChangeText={setPdfUrl}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
            placeholder="https://drive.google.com/..."
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
          />

          {/* Full Song - optional */}
          <AppText style={[styles.label, { color: colors.text }]}>
            Full Song (all parts)
          </AppText>
          <TouchableOpacity
            style={[styles.uploadBtn, { borderColor: colors.primary }]}
            onPress={() => uploadFullSong()}
          >
            <AppText style={{ color: colors.primary }}>
              {fullSongUrl ? '✓ Full Song uploaded' : 'Upload Full Song Audio'}
            </AppText>
          </TouchableOpacity>
          <UploadProgress state={uploadProgress.full} colors={colors} />

          {/* Individual Parts - all optional */}
          {PARTS.map((part) => (
            <View
              key={part}
              style={[styles.partBlock, { borderColor: colors.border }]}
            >
              <AppText style={[styles.partLabel, { color: colors.primary }]}>
                {part.toUpperCase()}
              </AppText>

              <TouchableOpacity
                style={[styles.uploadBtn, { borderColor: colors.primary }]}
                onPress={() => uploadAudio(part, 'score')}
              >
                <AppText style={{ color: colors.primary }}>
                  {parts[part].scoreUrl
                    ? '✓ Sofa Audio uploaded'
                    : 'Upload Sofa Audio'}
                </AppText>
              </TouchableOpacity>
              <UploadProgress
                state={uploadProgress[`${part}_score`]}
                colors={colors}
              />

              <TouchableOpacity
                style={[
                  styles.uploadBtn,
                  { borderColor: colors.primary, marginTop: 8 },
                ]}
                onPress={() => uploadAudio(part, 'words')}
              >
                <AppText style={{ color: colors.primary }}>
                  {parts[part].wordsUrl
                    ? '✓ Words Audio uploaded'
                    : 'Upload Words Audio'}
                </AppText>
              </TouchableOpacity>
              <UploadProgress
                state={uploadProgress[`${part}_words`]}
                colors={colors}
              />
            </View>
          ))}

          <Button
            title={submitting ? 'Saving...' : editingId ? 'Update' : 'Create'}
            onPress={handleSubmit}
            disabled={submitting}
            size="large"
          />
        </ScrollView>
      )}
    </SafeAreaWrapper>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  listTitle: { fontSize: 15, fontWeight: '600', flex: 1 },
  listActions: { flexDirection: 'row' },
  label: { fontSize: 15, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  partBlock: {
    marginTop: 20,
    padding: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  partLabel: { fontWeight: '700', marginBottom: 10, letterSpacing: 0.5 },
  uploadBtn: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
});
