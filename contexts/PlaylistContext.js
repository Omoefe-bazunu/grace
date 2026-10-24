import React, {
  createContext,
  useState,
  useEffect,
  useRef,
  useContext,
} from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Alert } from 'react-native';

const PlayContext = createContext();
export const usePlayer = () => useContext(PlayContext);

export const PlayProvider = ({ children }) => {
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);
  const [miniPlayerVisible, setMiniPlayerVisible] = useState(false);
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isLooping, setIsLooping] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const playerRef = useRef(null);
  const subRef = useRef(null);
  const isMounted = useRef(true);

  // Always-fresh values for the status listener (avoids stale closures)
  const stateRef = useRef({ isLooping, currentIndex, playlist });
  stateRef.current = { isLooping, currentIndex, playlist };
  const handlersRef = useRef({});

  useEffect(() => {
    isMounted.current = true;
    configureAudioMode();
    return () => {
      isMounted.current = false;
      releasePlayer();
    };
  }, []);

  const configureAudioMode = async () => {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        shouldPlayInBackground: true,
        playsInSilentMode: true,
        interruptionMode: 'duckOthers',
        shouldRouteThroughEarpiece: false,
      });
    } catch (error) {
      console.error('Audio Mode Setup Error:', error);
    }
  };

  const releasePlayer = () => {
    try {
      subRef.current?.remove();
      subRef.current = null;
      if (playerRef.current) {
        playerRef.current.pause();
        playerRef.current.remove();
        playerRef.current = null;
      }
    } catch (e) {
      console.log('Error releasing player:', e);
    }
  };

  const createStatusHandler = () => {
    let finishHandled = false;

    return (status) => {
      if (!isMounted.current || !status.isLoaded) return;

      setPosition((status.currentTime || 0) * 1000);
      setDuration(status.duration ? status.duration * 1000 : 1);
      setIsPlaying(status.playing);
      setIsLoading(status.isBuffering);

      if (status.didJustFinish) {
        if (finishHandled) return;
        finishHandled = true;

        const { isLooping, currentIndex, playlist } = stateRef.current;
        if (isLooping) {
          handlersRef.current.replayCurrent();
        } else if (currentIndex < playlist.length - 1) {
          handlersRef.current.playNext();
        } else {
          setIsPlaying(false);
          if (playerRef.current) {
            playerRef.current.seekTo(0);
            playerRef.current.pause();
          }
        }
      } else if (status.playing) {
        finishHandled = false;
      }
    };
  };

  const playSong = async (song, newPlaylist = null) => {
    try {
      setIsLoading(true);

      if (newPlaylist) {
        setPlaylist(newPlaylist);
        const index = newPlaylist.findIndex(
          (s) => (s.songId || s.id) === (song.songId || song.id),
        );
        setCurrentIndex(index !== -1 ? index : 0);
      } else if (playlist.length === 0) {
        setPlaylist([song]);
        setCurrentIndex(0);
      }

      releasePlayer();
      setSound(null);

      setCurrentSong(song);
      setMiniPlayerVisible(true);

      const player = createAudioPlayer(
        { uri: song.audioUrl },
        { updateInterval: 500 },
      );
      playerRef.current = player;
      subRef.current = player.addListener(
        'playbackStatusUpdate',
        createStatusHandler(),
      );
      player.play();

      setSound(player);
      setIsPlaying(true);
    } catch (error) {
      console.error('Play Song Error:', error);
      Alert.alert('Error', 'Could not play this song.');
    } finally {
      setIsLoading(false);
    }
  };

  const togglePlayPause = async () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  const playNext = async () => {
    if (playlist.length === 0) return;
    let nextIndex = currentIndex + 1;
    if (nextIndex >= playlist.length) nextIndex = 0;

    const nextSong = playlist[nextIndex];
    if (nextSong) {
      setCurrentIndex(nextIndex);
      await playSong(nextSong);
    }
  };

  const playPrev = async () => {
    if (playlist.length === 0) return;
    if (position > 3000) {
      await seek(0);
      return;
    }
    let prevIndex = currentIndex - 1;
    if (prevIndex < 0) prevIndex = playlist.length - 1;
    setCurrentIndex(prevIndex);
    await playSong(playlist[prevIndex]);
  };

  // millis in, like before
  const seek = async (millis) => {
    if (playerRef.current) {
      await playerRef.current.seekTo(Math.max(0, millis) / 1000);
    }
  };

  const replayCurrent = async () => {
    if (playerRef.current) {
      await playerRef.current.seekTo(0);
      playerRef.current.play();
    }
  };

  const closePlayer = async () => {
    releasePlayer();
    setSound(null);
    setMiniPlayerVisible(false);
    setIsPlaying(false);
    setCurrentSong(null); // This clears the player memory
  };

  const toggleLoop = () => {
    setIsLooping((prev) => !prev);
  };

  handlersRef.current = { playNext, replayCurrent };

  return (
    <PlayContext.Provider
      value={{
        sound,
        currentSong,
        playlist,
        isPlaying,
        isLoading,
        position,
        duration,
        miniPlayerVisible,
        isLooping,
        playSong,
        togglePlayPause,
        playNext,
        playPrev,
        seek,
        closePlayer,
        toggleLoop,
      }}
    >
      {children}
    </PlayContext.Provider>
  );
};

export default PlayProvider;
