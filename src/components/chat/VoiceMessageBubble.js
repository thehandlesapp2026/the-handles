import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AudioWaveform from './AudioWaveform';
import { IconPlay } from '../icons/SvgIcon';
import {
  SPEEDS,
  formatClock,
  getActivePlayId,
  pausePlayback,
  playUri,
  seekPlayback,
  setSpeed,
  stopPlayback,
} from '../../services/chatAudioSession';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const PauseGlyph = ({ color }) => (
  <View style={styles.pauseGlyph}>
    <View style={[styles.pauseBar, { backgroundColor: color }]} />
    <View style={[styles.pauseBar, { backgroundColor: color }]} />
  </View>
);

const VoiceMessageBubble = ({ message, mine }) => {
  const id = String(message?.id || '');
  const uri = message?.audioUrl || '';
  const totalMs = Math.max(0, Number(message?.audioDuration || 0) * 1000);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(totalMs);
  const [speed, setSpeedState] = useState(1);

  useEffect(() => {
    setDuration(totalMs);
  }, [totalMs]);

  useEffect(
    () => () => {
      if (getActivePlayId() === id) {
        stopPlayback();
      }
    },
    [id],
  );

  const togglePlay = async () => {
    if (!uri) return;
    try {
      if (playing && getActivePlayId() === id) {
        await pausePlayback();
        setPlaying(false);
        return;
      }
      setPlaying(true);
      await playUri(id, uri, {
        speed,
        onProgress: ({ current: cur, duration: dur }) => {
          setCurrent(cur);
          if (dur > 0) setDuration(dur);
        },
        onEnd: () => {
          setPlaying(false);
          setCurrent(0);
        },
      });
    } catch {
      setPlaying(false);
    }
  };

  const cycleSpeed = async () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeedState(next);
    if (playing && getActivePlayId() === id) {
      await setSpeed(next);
    }
  };

  const progress = duration > 0 ? Math.min(1, current / duration) : 0;
  const fg = mine ? CANVAS : INK;
  const muted = mine ? 'rgba(255,255,255,0.7)' : INK_MUTED;
  const waveColor = mine ? CANVAS : ACCENT;
  const waveTrack = mine ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.12)';

  return (
    <View style={styles.row}>
      <Pressable
        onPress={togglePlay}
        style={[styles.playBtn, mine ? styles.playMine : styles.playTheirs]}
        accessibilityLabel={playing ? 'Pause voice message' : 'Play voice message'}
      >
        {playing ? <PauseGlyph color={mine ? ACCENT : CANVAS} /> : <IconPlay color={mine ? ACCENT : CANVAS} size={14} />}
      </Pressable>

      <View style={styles.meta}>
        <AudioWaveform
          seed={id || uri}
          progress={progress}
          color={waveColor}
          trackColor={waveTrack}
          width={132}
          height={26}
          onSeek={async (ratio) => {
            const target = (duration || totalMs) * ratio;
            setCurrent(target);
            if (getActivePlayId() === id) {
              await seekPlayback(target);
            }
          }}
        />
        <View style={styles.footer}>
          <AppText style={[styles.time, { color: muted }]}>
            {formatClock(playing || current > 0 ? current : duration || totalMs)}
          </AppText>
          <Pressable onPress={cycleSpeed} hitSlop={8}>
            <AppText style={[styles.speed, { color: fg }]}>{speed}x</AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 200,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playMine: { backgroundColor: CANVAS },
  playTheirs: { backgroundColor: ACCENT },
  pauseGlyph: { flexDirection: 'row', gap: 3 },
  pauseBar: { width: 3, height: 12, borderRadius: 1 },
  meta: { flex: 1 },
  footer: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: {
    fontSize: 11,
    fontFamily: BrandFont.uiRegular,
  },
  speed: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: BrandFont.ui,
  },
});

export default VoiceMessageBubble;
