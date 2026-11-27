import apiClient from '../utils/api';

// === SERMONS ===
/**
 * Fetches sermons for the public list.
 * Includes sort parameters to ensure newest sermons appear first.
 */
export const getSermonsPaginated = async (limit = 15, after = null) => {
  try {
    const params = { limit, sort: 'createdAt', order: 'desc' };
    if (after) params.after = after;
    const response = await apiClient.get('sermons', params); // Safety check: handle both { sermons: [] } and raw [ ] responses

    const sermons =
      response.data.sermons ||
      (Array.isArray(response.data) ? response.data : []);

    return {
      sermons,
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Sermon fetch error:', err);
    return { sermons: [], hasMore: false };
  }
};

/**
 * Fetches sermons filtered by category.
 * Used by the TextSermonsScreen to populate the categorized lists.
 */
export const getSermonsByCategoryPaginated = async (
  category,
  limit = 10,
  after = null,
) => {
  try {
    const params = { category, limit, sort: 'createdAt', order: 'desc' };
    if (after) params.after = after;
    const response = await apiClient.get('sermons', params);

    const sermons =
      response.data.sermons ||
      (Array.isArray(response.data) ? response.data : []);

    return {
      sermons,
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error(`Error fetching category ${category}:`, err);
    return { sermons: [], hasMore: false };
  }
};

export const getSermon = async (id) => {
  try {
    const response = await apiClient.get(`sermons/${id}`);
    return response.data;
  } catch {
    return null;
  }
};

/**
 * Searches sermons by title or content across the full collection
 * (not just the most recent page), so older sermons are findable.
 * Hits: GET /api/sermons/search?q=term
 */
export const searchSermons = async (term) => {
  try {
    const response = await apiClient.get('sermons/search', { q: term });
    return response.data.sermons || [];
  } catch (err) {
    console.error('Error searching sermons:', err);
    return [];
  }
};

// === QUIZ RESOURCES ===

/**
 * Fetches all study resources.
 * Hits: GET /api/quiz/resources
 */
export const getQuizResources = async () => {
  try {
    const response = await apiClient.get('quiz/resources');
    return response.data.quizResources || [];
  } catch (err) {
    console.error('Error fetching quiz resources:', err);
    return [];
  }
};

/**
 * Adds a new study resource (Admin only).
 * Hits: POST /api/quiz/resources
 */
export const addQuizResource = async (resourceData) => {
  try {
    // Note: The backend controller automatically sets uploadedBy and createdAt
    const response = await apiClient.post('quiz/resources', resourceData);
    return response.data;
  } catch (err) {
    console.error('Error adding quiz resource:', err);
    throw err;
  }
};

// === QUIZ HELP QUESTIONS ===

/**
 * Students submit a help question.
 * Hits: POST /api/quiz/help
 */
export const addQuizHelpQuestion = async (questionData) => {
  try {
    const response = await apiClient.post('quiz/help', questionData);
    return response.data;
  } catch (err) {
    console.error('Error submitting help question:', err);
    throw err;
  }
};

/**
 * Admins fetch all student inquiries.
 * Hits: GET /api/quiz/help
 */
export const getQuizHelpQuestions = async () => {
  try {
    const response = await apiClient.get('quiz/help');
    return response.data.quizHelpQuestions || [];
  } catch (err) {
    console.error('Error fetching help questions:', err);
    return [];
  }
};

/**
 * Updates the status of a help question (Admin only).
 * Hits: PUT /api/quiz/help/:id
 */
export const updateQuizHelpStatus = async (id, status) => {
  try {
    const response = await apiClient.put(`quiz/help/${id}`, { status });
    return response.data;
  } catch (err) {
    console.error('Error updating status:', err);
    throw err;
  }
};

/**
 * Fetches a single quiz resource.
 */
export const getQuizResource = async (id) => {
  try {
    const response = await apiClient.get(`quiz/resources/${id}`);
    return response.data;
  } catch (err) {
    console.error('Error fetching quiz detail:', err);
    return null;
  }
};

/**
 * Updates an existing quiz resource (Admin only).
 * Hits: PUT /api/quiz/resources/:id
 */
export const updateQuizResource = async (id, data) => {
  try {
    const response = await apiClient.put(`quiz/resources/${id}`, data);
    return response.data;
  } catch (err) {
    console.error('Error updating quiz resource:', err);
    throw err;
  }
};

/**
 * Deletes a quiz resource (Admin only).
 * Hits: DELETE /api/quiz/resources/:id
 */
export const deleteQuizResource = async (id) => {
  try {
    const response = await apiClient.delete(`quiz/resources/${id}`);
    return response.data;
  } catch (err) {
    console.error('Error deleting quiz resource:', err);
    throw err;
  }
};

/**
 * Generic search function for specific collections.
 * Handles the call: searchContent(query, 'quizResources')
 */
export const searchContent = async (term, collection) => {
  try {
    // We hit the list endpoint and filter locally for a responsive feel,
    // or you can update the backend to handle a ?search= query param.
    const response = await apiClient.get(`quiz/resources`);
    const allResources = response.data.quizResources || [];

    const lowerTerm = term.toLowerCase();
    const filtered = allResources.filter(
      (item) =>
        item.title?.toLowerCase().includes(lowerTerm) ||
        item.content?.toLowerCase().includes(lowerTerm) ||
        item.year?.toString().includes(lowerTerm),
    );

    return { [collection]: filtered };
  } catch (err) {
    console.error('Search error:', err);
    return { [collection]: [] };
  }
};

// === SEARCH ===
/**
 * Consolidated search that queries multiple collections simultaneously.
 */
export const searchContentPaginated = async (term) => {
  try {
    const [sermonRes, songRes, devotionalRes] = await Promise.all([
      getSermonsPaginated(50),
      getSongsPaginated(50),
      getDailyDevotionalsPaginated(50),
    ]);

    const lowerTerm = term.toLowerCase();
    const filter = (list) =>
      list.filter(
        (item) =>
          (item.title && item.title.toLowerCase().includes(lowerTerm)) ||
          (item.content && item.content.toLowerCase().includes(lowerTerm)),
      );

    return {
      sermons: filter(sermonRes.sermons),
      songs: filter(songRes.songs || []),
      dailyDevotionals: filter(devotionalRes.dailyDevotionals || []),
      pagination: { hasMore: false },
    };
  } catch (err) {
    console.error('Search failure:', err);
    return { sermons: [], songs: [], dailyDevotionals: [] };
  }
};

// === SERMON VIDEOS ===
export const getSermonVideos = async () => {
  try {
    const response = await apiClient.get('sermon');
    return response.data.sermonVideos || [];
  } catch {
    return [];
  }
};

// === SERMON VIDEOS (Stored in 'sermons' collection) ===

/**
 * Fetches all sermons and filters for those containing a videoUrl.
 * Hits: /api/sermons
 */
export const getSermonVideosPaginated = async (limit = 12, after = null) => {
  try {
    const params = { limit, sort: 'createdAt', order: 'desc' };
    if (after) params.after = after;

    const response = await apiClient.get('sermons', params); // Filter items that actually have a videoUrl property

    const allItems =
      response.data.sermons ||
      (Array.isArray(response.data) ? response.data : []);
    const filteredVideos = allItems.filter((item) => item.videoUrl);

    return {
      sermonVideos: filteredVideos,
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Sermon Video Pagination Error:', err);
    return { sermonVideos: [], hasMore: false };
  }
};

/**
 * Fetches sermon videos by a specific category.
 * Hits: /api/sermons?category=...
 */
export const getSermonVideosByCategoryPaginated = async (
  category,
  limit = 10,
  after = null,
) => {
  try {
    const params = { category, limit, sort: 'createdAt', order: 'desc' };
    if (after) params.after = after;

    const response = await apiClient.get('sermons', params);

    const allItems =
      response.data.sermons ||
      (Array.isArray(response.data) ? response.data : []);
    const filteredVideos = allItems.filter((item) => item.videoUrl);

    return {
      sermonVideos: filteredVideos,
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error(`Error fetching sermon video category ${category}:`, err);
    return { sermonVideos: [], hasMore: false };
  }
};

/**
 * Fetches a single sermon video by ID.
 * Hits: /api/sermons/:id
 */
export const getSermonVideo = async (id) => {
  try {
    const response = await apiClient.get(`sermons/${id}`);
    const data = response.data;
    if (data && data.videoUrl) {
      return {
        ...data,
        youtubeId: getYouTubeVideoId(data.videoUrl),
      };
    }
    console.warn(`Sermon ${id} found but contains no videoUrl`);
    return null;
  } catch (err) {
    if (err.response?.status === 404) {
      console.warn(`Sermon video ID ${id} not found on server.`);
    } else {
      console.error('Error fetching sermon video:', err);
    }
    return null;
  }
};
// export const getSermonVideo = async (id) => {
//   try {
//     // We target the 'sermons' endpoint because sermonVideos are mapped there in UploadScreen
//     const response = await apiClient.get(`sermons/${id}`); // Safety check: Ensure the returned item actually has a video

//     if (response.data && response.data.videoUrl) {
//       return response.data;
//     }

//     console.warn(`Sermon ${id} found but contains no videoUrl`);
//     return null;
//   } catch (err) {
//     if (err.response?.status === 404) {
//       console.warn(`Sermon video ID ${id} not found on server.`);
//     } else {
//       console.error('Error fetching sermon video:', err);
//     }
//     return null;
//   }
// };

// === SONGS ===
export const getSongs = async () => {
  try {
    const response = await apiClient.get('songs');
    return response.data.songs || [];
  } catch {
    return [];
  }
};

export const getSongsPaginated = async (limit = 15, after = null) => {
  try {
    const params = { limit, sort: 'title', order: 'asc' };
    if (after) params.after = after;
    const response = await apiClient.get('songs', params);
    return {
      songs: response.data.songs || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch {
    return { songs: [], hasMore: false };
  }
};

export const getSongsByCategoryPaginated = async (
  category,
  limit = 15,
  after = null,
) => {
  try {
    const params = { category, limit, sort: 'title', order: 'asc' };
    if (after) params.after = after;

    const response = await apiClient.get('songs', params);

    return {
      songs: response.data.songs || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Error fetching songs by category:', err);
    return { songs: [], hasMore: false };
  }
};

export const getSongCategories = async () => {
  try {
    const response = await apiClient.get('songs/categories');
    return response.data.categories || [];
  } catch (err) {
    console.error('Error fetching song categories:', err);
    return [];
  }
};

export const getSong = async (id) => {
  try {
    const response = await apiClient.get(`songs/${id}`);
    return response.data;
  } catch {
    return null;
  }
};

// === DAILY DEVOTIONALS ===
/**
 * Fetches devotionals with descending date sorting.
 * Endpoint changed from 'dailyDevotionals' to 'devotionals' to match backend.
 */
export const getDailyDevotionalsPaginated = async (
  limit = 10,
  after = null,
) => {
  try {
    const params = { limit, sort: 'date', order: 'desc' };
    if (after) params.after = after;
    const response = await apiClient.get('devotionals', params);

    return {
      dailyDevotionals: response.data.dailyDevotionals || response.data || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Devotional fetch error:', err);
    return { dailyDevotionals: [], hasMore: false };
  }
};

/**
 * Optimized: Uses the dedicated backend route /api/devotionals/date/:date
 */
export const getDailyDevotionalByDate = async (date) => {
  try {
    const response = await apiClient.get(`devotionals/date/${date}`);
    return response.data;
  } catch (err) {
    console.error(`Error fetching devotional for ${date}:`, err);
    return null;
  }
};

/**
 * Fetches a single devotional by its Firestore ID.
 */
export const getDevotional = async (id) => {
  try {
    const response = await apiClient.get(`devotionals/${id}`);
    return response.data;
  } catch {
    return null;
  }
};

// ANIMATION VIDEOS

/**
 * Fetches animation videos from the backend.
 * Aligned with the 'animations' endpoint in the modular backend.
 */
export const getVideosPaginated = async (limit = 12, after = null) => {
  try {
    const params = { limit, sort: 'createdAt', order: 'desc' };
    if (after) params.after = after; // Using 'animations' endpoint as defined in backend mapping

    const response = await apiClient.get('animations', params); // Handle both wrapped object and raw array responses

    const videos =
      response.data.animations ||
      (Array.isArray(response.data) ? response.data : []);

    return {
      videos,
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Animation fetch error:', err);
    return { videos: [], hasMore: false };
  }
};

/**
 * Fetches a single animation video by its ID.
 */
export const getVideo = async (id) => {
  try {
    const response = await apiClient.get(`animations/${id}`);
    return response.data;
  } catch (err) {
    console.error('Error fetching single video:', err);
    return null;
  }
};

// === DEDICATED ARCHIVE HELPERS ===

/**
 * Hits: GET /api/archive/pictures
 */
export const getArchivePictures = async () => {
  try {
    const response = await apiClient.get('archive/pictures'); // apiClient adds 'api/' prefix
    return response.data.archivePictures || [];
  } catch (err) {
    console.error('Error fetching archive pictures:', err);
    return [];
  }
};

/**
 * Hits: GET /api/archive/videos
 */
export const getArchiveVideos = async () => {
  try {
    const response = await apiClient.get('archive/videos');
    return response.data.archiveVideos || [];
  } catch (err) {
    console.error('Error fetching archive videos:', err);
    return [];
  }
};

/**
 * Hits: POST /api/archive/upload
 * The type parameter ('picture' or 'video') tells the controller which collection to use.
 */
export const addArchiveMedia = async (type, data) => {
  try {
    const response = await apiClient.post('archive/upload', { ...data, type });
    return response.data;
  } catch (err) {
    console.error(`Error uploading ${type} to archive:`, err);
    throw err;
  }
};

/**
 * Hits: PUT /api/archive/:collection/:id [cite: 560]
 */
export const updateArchiveEntry = async (collection, id, data) => {
  try {
    const response = await apiClient.put(`archive/${collection}`, id, data);
    return response.data;
  } catch (err) {
    console.error(`Error updating ${collection}:`, err);
    throw err;
  }
};

export const getArchiveDocuments = async () => {
  try {
    const response = await apiClient.get('archive/documents');
    return response.data.archiveDocuments || [];
  } catch (err) {
    console.error('Error fetching archive documents:', err);
    return [];
  }
};

/**
 * Hits: DELETE /api/archive/:collection/:id [cite: 561]
 */
export const deleteArchiveEntry = async (collection, id) => {
  try {
    const response = await apiClient.delete(`archive/${collection}`, id);
    return response.data;
  } catch (err) {
    console.error(`Error deleting from ${collection}:`, err);
    throw err;
  }
};

// === DEDICATED GALLERY HELPERS ===

export const getGalleryPictures = async () => {
  const response = await apiClient.get('gallery/pictures');
  return response.data.galleryPictures || [];
};

export const getGalleryVideos = async () => {
  const response = await apiClient.get('gallery/videos');
  return response.data.galleryVideos || [];
};

export const getGalleryMinisters = async () => {
  const response = await apiClient.get('gallery/ministers');
  return response.data.galleryMinisters || [];
};

export const getMinisters = async () => {
  try {
    // Note: ensure this path matches your backend mount point (e.g., 'gallery/ministers')
    const response = await apiClient.get('gallery/ministers'); // The controller fetchGallery("galleryMinisters") returns an object
    // with the key "galleryMinisters"

    return response.data.galleryMinisters || [];
  } catch (err) {
    console.error('Error in getMinisters service:', err);
    return [];
  }
};

export const addGalleryMedia = async (type, data) => {
  // Hits POST /api/gallery/upload
  return await apiClient.post('gallery/upload', { ...data, type });
};

export const updateGalleryEntry = async (collection, id, data) => {
  return await apiClient.put(`gallery/${collection}`, id, data);
};

export const deleteGalleryEntry = async (collection, id) => {
  return await apiClient.delete(`gallery/${collection}`, id);
};

/**
 * === LIVE STREAM HELPERS ===
 * Target Backend: /api/livestreams (ensure this matches your app.js mount point)
 */

/**
 * GET all streams for management (Admin view)
 * Returns the array of streams directly for the component state
 */
export const getLiveStreams = async () => {
  try {
    const response = await apiClient.get('livestreams');
    return response.data.liveStreams || [];
  } catch (error) {
    console.error('DataService getLiveStreams error:', error);
    throw error;
  }
};

//MAIN

/**
 * GET only active streams (Public/Home view)
 */
export const getActiveLiveStreams = async () => {
  try {
    const response = await apiClient.get('livestreams/active');
    return response.data.liveStreams || [];
  } catch (error) {
    console.error('DataService getActiveLiveStreams error:', error);
    throw error;
  }
};

/**
 * POST create a new stream
 */
export const createLiveStream = async (streamData) => {
  try {
    const response = await apiClient.post('livestreams', streamData);
    return response.data;
  } catch (error) {
    console.error('DataService createLiveStream error:', error);
    throw error;
  }
};

/**
 * PUT update an existing stream
 * FIXED: Removed duplicate id parameter
 */
export const updateLiveStream = async (id, streamData) => {
  try {
    // The apiClient.put handles the path construction internally
    // Just pass the full path as first parameter, and data as second
    const response = await apiClient.put(`livestreams/${id}`, streamData);
    return response.data;
  } catch (error) {
    console.error('DataService updateLiveStream error:', error);
    throw error;
  }
};

/**
 * DELETE a stream
 * FIXED: Removed duplicate id parameter
 */
export const deleteLiveStream = async (id) => {
  try {
    // The apiClient.delete handles the path construction internally
    // Just pass the full path as first parameter
    const response = await apiClient.delete(`livestreams/${id}`);
    return response.data;
  } catch (error) {
    console.error('DataService deleteLiveStream error:', error);
    throw error;
  }
};

// === LIVE STREAM COMMENTS & REACTIONS ===

export const getLiveStreamComments = async (streamId) => {
  try {
    const response = await apiClient.get(`livestreams/${streamId}/comments`);
    return response.data.comments || [];
  } catch (err) {
    console.error('Error fetching comments:', err);
    return [];
  }
};

export const addLiveStreamComment = async (
  streamId,
  text,
  userId,
  name,
  location,
) => {
  const response = await apiClient.post(`livestreams/${streamId}/comments`, {
    text,
    userId,
    name,
    location,
  });
  return response.data;
};

/**
 * Deletes a single comment from a stream (Admin moderation).
 * Hits: DELETE /api/livestreams/:streamId/comments/:commentId
 */
export const deleteLiveStreamComment = async (streamId, commentId) => {
  try {
    const response = await apiClient.delete(
      `livestreams/${streamId}/comments/${commentId}`,
    );
    return response.data;
  } catch (err) {
    console.error('Error deleting comment:', err);
    throw err;
  }
};

export const getLiveStreamReactions = async (streamId) => {
  try {
    const response = await apiClient.get(`livestreams/${streamId}/reactions`);
    return response.data.reactions || {};
  } catch (err) {
    console.error('Error fetching reactions:', err);
    return {};
  }
};

export const toggleLiveStreamReaction = async (streamId, emoji, userId) => {
  try {
    const response = await apiClient.post(`livestreams/${streamId}/reactions`, {
      emoji,
      userId,
    });
    return response.data;
  } catch (err) {
    console.error('Error toggling reaction:', err);
    throw err;
  }
};

export const getLiveStreamLog = async (limit = 10, after = null) => {
  try {
    const params = { limit };
    if (after) params.after = after;
    const response = await apiClient.get('livestreams/log', params);
    return {
      streams: response.data.liveStreams || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Error fetching stream log:', err);
    return { streams: [], hasMore: false, nextCursor: null };
  }
};

export const getLiveStreamDetails = async (streamId) => {
  try {
    const response = await apiClient.get(`livestreams/${streamId}/details`);
    return {
      comments: response.data.comments || [],
      reactions: response.data.reactions || {},
    };
  } catch (err) {
    console.error('Error fetching stream details:', err);
    return { comments: [], reactions: {} };
  }
};

// === NOTICES ===
export const getNotices = async () => {
  try {
    const response = await apiClient.get('notices');
    return response.data.notices || [];
  } catch {
    return [];
  }
};

export const subscribeToNotices = (callback) => {
  const fetch = async () => {
    try {
      const response = await apiClient.get('notices');
      callback(response.data.notices || []);
    } catch {
      callback([]);
    }
  };
  fetch();
  const interval = setInterval(fetch, 30000);
  return () => clearInterval(interval);
};

// === CONTENT MANAGER HELPERS ===

export const updateContentEntry = async (collection, id, data) => {
  // collection will be 'sermons', 'songs', 'videos', etc.
  return await apiClient.put(`${collection}/${id}`, id, data);
};

export const deleteContentEntry = async (collection, id) => {
  return await apiClient.delete(`${collection}/${id}`, id);
};

/**
 * Submits a contact message to the backend.
 * Backend route: /api/contact
 */
export const addContactMessage = async (messageData) => {
  try {
    // Note: We use 'contact' to match app.use("/api/contact", ...) in app.js
    const response = await apiClient.post('contact', messageData);
    return response.data;
  } catch (err) {
    console.error('Error submitting contact form:', err);
    throw err;
  }
};
/**
 * Fetches all contact messages for the Admin panel.
 * Backend route: GET /api/contact
 */
export const getContactMessages = async (limit = 20, after = null) => {
  try {
    const params = { limit };
    if (after) params.after = after;

    const response = await apiClient.get('contact', params);

    return {
      contactMessages: response.data.contactMessages || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Error fetching contact messages:', err);
    return { contactMessages: [], hasMore: false };
  }
};

//DIRECTORIES

/**
 * Fetches the list of all church branches for the user directory.
 */
export const getDirectories = async () => {
  try {
    const response = await apiClient.get('directories');
    return response.data.directories || [];
  } catch (err) {
    console.error('Error fetching directory:', err);
    return [];
  }
};

/**
 * Adds a new church branch (Admin only).
 */
export const addDirectoryEntry = async (directoryData) => {
  try {
    const response = await apiClient.post('directories', directoryData);

    return response.data;
  } catch (err) {
    console.error('Error adding directory entry:', err);
    throw err;
  }
};

export const updateDirectoryEntry = async (id, data) => {
  try {
    const response = await apiClient.put(`directories/${id}`, data);

    return response.data;
  } catch (err) {
    console.error('Error updating directory entry:', err);
    throw err;
  }
};

export const deleteDirectoryEntry = async (id) => {
  try {
    const response = await apiClient.delete(`directories/${id}`);

    return response.data;
  } catch (err) {
    console.error('Error deleting directory entry:', err);
    throw err;
  }
};

// === CHOIR MATERIALS ===

/**
 * GET /api/choir  (paginated, alphabetical)
 */
export const getChoirMaterialsPaginated = async (limit = 15, after = null) => {
  try {
    const params = { limit };
    if (after) params.after = after;

    const response = await apiClient.get('choir', params);

    return {
      materials: response.data.materials || [],
      hasMore: response.data.pagination?.hasMore || false,
      nextCursor: response.data.pagination?.nextCursor || null,
    };
  } catch (err) {
    console.error('Error fetching choir materials:', err);
    return { materials: [], hasMore: false, nextCursor: null };
  }
};

/**
 * GET /api/choir/:id
 */
export const getChoirMaterial = async (id) => {
  try {
    const response = await apiClient.get(`choir/${id}`);
    return response.data;
  } catch (err) {
    console.error('Error fetching choir material:', err);
    return null;
  }
};

/**
 * POST /api/choir  (Admin)
 */
export const createChoirMaterial = async (payload) => {
  try {
    const response = await apiClient.post('choir', payload);
    return response.data;
  } catch (err) {
    console.error('Error creating choir material:', err);
    throw err;
  }
};

/**
 * PUT /api/choir/:id  (Admin)
 */
export const updateChoirMaterial = async (id, payload) => {
  try {
    const response = await apiClient.put(`choir/${id}`, payload);
    return response.data;
  } catch (err) {
    console.error('Error updating choir material:', err);
    throw err;
  }
};

/**
 * DELETE /api/choir/:id  (Admin)
 */
export const deleteChoirMaterial = async (id) => {
  try {
    const response = await apiClient.delete(`choir/${id}`);
    return response.data;
  } catch (err) {
    console.error('Error deleting choir material:', err);
    throw err;
  }
};

/**
 * Periodically polls for new contact messages.
 */
export const subscribeToContactMessages = (callback) => {
  const fetchMessages = async () => {
    try {
      const result = await getContactMessages(50);
      callback(result.contactMessages);
    } catch (err) {
      callback([]);
    }
  };

  fetchMessages(); // Initial fetch
  const interval = setInterval(fetchMessages, 15000); // Poll every 15 seconds
  return () => clearInterval(interval);
};

// === UTILS ===
export function getYouTubeVideoId(url) {
  if (!url) return null;
  // Already a bare 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
  // Full URL — extract ID
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  return match?.[1] || null;
}

// Regular Helpers
export const post = (path, data) => apiClient.post(path, data);
export const put = (path, id, data) => apiClient.put(path, id, data);
export const del = (path, id) => apiClient.delete(path, id);
