import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Video from 'react-native-video';
import {
  resolvePlayableUri,
  resolveVideoPlaybackUri,
  stopPlayback,
} from '../../services/chatAudioSession';
import { setProfileVideoPauseHandler } from '../../services/profileMediaPlayback';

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
  const [paused, setPaused] = useState(!autoPlayWhenVisible);
  const [frameReady, setFrameReady] = useState(false);

  const startLoop = useCallback(() => {
    if (!autoPlayWhenVisible || !screenFocused) return;
    stopPlayback().catch(() => {});
    setPaused(false);
  }, [autoPlayWhenVisible, screenFocused]);

  useEffect(() => {
    if (!autoPlayWhenVisible || !screenFocused) {
      setPaused(true);
      return;
    }
    startLoop();
  }, [autoPlayWhenVisible, screenFocused, url, startLoop]);

  useEffect(() => {
    setFrameReady(false);
  }, [url]);

  const pauseVideo = useCallback(() => setPaused(true), []);

  useEffect(() => {
    if (!paused && autoPlayWhenVisible) {
      setProfileVideoPauseHandler(pauseVideo);
      return () => setProfileVideoPauseHandler(null);
    }
    setProfileVideoPauseHandler(null);
    return undefined;
  }, [paused, autoPlayWhenVisible, pauseVideo]);

  useEffect(() => () => setProfileVideoPauseHandler(null), []);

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
      style={[styles.card, height != null ? { height } : null, style]}
      collapsable={false}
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
        volume={1}
        ignoreSilentSwitch="ignore"
        playInBackground={false}
        playWhenInactive={false}
        disableFocus
        {...androidProps}
        onLoad={() => {
          startLoop();
          videoRef.current?.seek(0);
        }}
        onReadyForDisplay={() => {
          setFrameReady(true);
          startLoop();
        }}
        onEnd={() => {
          if (autoPlayWhenVisible && screenFocused) {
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