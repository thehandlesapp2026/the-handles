import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Video from 'react-native-video';
import {
  resolvePlayableUri,
  resolveVideoPlaybackUri,
} from '../../services/chatAudioSession';
import {
  isProfileVoicePlaying,
  pauseProfileVoice,
  setProfileVideoPauseHandler,
} from '../../services/profileMediaPlayback';
import { useViewportVisibility } from '../../hooks/useViewportVisibility';

const ProfileVideoCard = ({
  videoUrl,
  posterUrl,
  height = 280,
  style,
  autoPlayWhenVisible = true,
  showControls = false,
}) => {
  const url = resolveVideoPlaybackUri(videoUrl);
  const poster = resolvePlayableUri(posterUrl);
  const videoRef = useRef(null);
  const screenFocused = useIsFocused();
  const { ref, visible, remeasure } = useViewportVisibility(0.4, autoPlayWhenVisible);
  const [paused, setPaused] = useState(true);
  const [frameReady, setFrameReady] = useState(false);
  const inView = Boolean(screenFocused && (!autoPlayWhenVisible || visible));

  const syncPlayback = useCallback(() => {
    if (!inView || isProfileVoicePlaying()) {
      setPaused(true);
      return;
    }
    pauseProfileVoice();
    setPaused(false);
  }, [inView]);

  useEffect(() => {
    syncPlayback();
  }, [syncPlayback, url]);

  useEffect(() => {
    setFrameReady(false);
  }, [url]);

  useEffect(() => {
    setProfileVideoPauseHandler(() => setPaused(true));
    return () => setProfileVideoPauseHandler(null);
  }, []);

  if (!url) return null;

  const androidProps =
    Platform.OS === 'android'
      ? {
          useTextureView: true,
          shutterColor: 'transparent',
        }
      : {};

  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={remeasure}
      style={[styles.card, height != null ? { height } : null, style]}
    >
      {poster && !frameReady ? (
        <Image source={{ uri: poster }} style={styles.media} resizeMode="cover" />
      ) : null}

      <Video
        ref={videoRef}
        key={url}
        source={{ uri: url }}
        style={styles.media}
        resizeMode="cover"
        controls={showControls}
        paused={paused}
        repeat
        muted={false}
        volume={paused ? 0 : 1}
        ignoreSilentSwitch="ignore"
        playInBackground={false}
        playWhenInactive={false}
        {...androidProps}
        onLoad={() => {
          videoRef.current?.seek(0);
          syncPlayback();
        }}
        onReadyForDisplay={() => {
          setFrameReady(true);
          syncPlayback();
        }}
        onEnd={() => {
          if (inView && !isProfileVoicePlaying()) {
            videoRef.current?.seek(0);
            setPaused(false);
          }
        }}
        onError={(event) => {
          if (__DEV__) {
            console.warn('[ProfileVideoCard] playback error', url, event?.error);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#000',
  },
  media: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
});

export default ProfileVideoCard;
