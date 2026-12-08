import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import AppText from '../AppText';
import AudioWaveform from './AudioWaveform';
import { IconPlay } from '../icons/SvgIcon';
import {
  SPEEDS,
  formatClock,
  getActivePlayId,
  pausePlayback,
  playUri,
  resolvePlayableUri,
  seekPlayback,
  setSpeed,
  stopPlayback,
} from '../../services/chatAudioSession';
import { ACCENT, CANVAS, INK, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const WAVE_W = 118;

const PauseGlyph = ({ color }) => (
  <View style={styles.pauseGlyph}>
    <View style={[styles.pauseBar, { backgroundColor: color }]} />
    <View style={[styles.pauseBar, { backgroundColor: color }]} />
  </View>
);

const inlineAudioHtml = (src) => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:transparent">
<audio id="a" src="${src}" preload="auto" playsinline></audio>
<script>
var a = document.getElementById('a');
function send(payload){ if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload)); }
a.ontimeupdate = function () { send({ current: (a.currentTime || 0) * 1000, duration: (a.duration || 0) * 1000 }); };
a.onended = function () { send({ ended: true, current: 0, duration: (a.duration || 0) * 1000 }); };
window.__ctrl = function (cmd, value) {
  if (cmd === 'play') { var p = a.play(); if (p && p.catch) p.catch(function () { send({ error: true }); }); }
  if (cmd === 'pause') a.pause();
  if (cmd === 'seek') a.currentTime = Math.max(0, Number(value) || 0) / 1000;
  if (cmd === 'rate') a.playbackRate = Number(value) || 1;
};
</script></body></html>`;

const VoiceMessageBubble = ({ message, mine }) => {
  const id = String(message?.id || '');
  const uri = resolvePlayableUri(message?.audioUrl || '');
  const inline = uri.startsWith('data:');
  const webRef = useRef(null);
  const webReady = useRef(false);
  const pendingPlay = useRef(false);
  const totalMs = Math.max(0, Number(message?.audioDuration || 0) * 1000);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(totalMs);
  const [speed, setSpeedState] = useState(1);

  const tellWeb = (cmd, value) => {
    const arg = value == null ? '' : `,${Number(value)}`;
    webRef.current?.injectJavaScript(`window.__ctrl && window.__ctrl('${cmd}'${arg}); true;`);
  };

  useEffect(() => {
    setDuration(totalMs);
    setCurrent(0);
    setPlaying(false);
  }, [totalMs, id]);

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
      if (inline) {
        if (playing) {
          tellWeb('pause');
          setPlaying(false);
          return;
        }
        await stopPlayback();
        setPlaying(true);
        if (webReady.current) {
          tellWeb('play');
          if (speed !== 1) tellWeb('rate', speed);
        } else {
          pendingPlay.current = true;
        }
        return;
      }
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
    if (inline && playing) tellWeb('rate', next);
    else if (playing && getActivePlayId() === id) {
      await setSpeed(next);
    }
  };

  const progress = duration > 0 ? Math.min(1, current / duration) : 0;
  const fg = mine ? CANVAS : INK;
  const muted = mine ? 'rgba(255,255,255,0.7)' : INK_MUTED;
  const waveColor = mine ? CANVAS : ACCENT;
  const waveTrack = mine ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.12)';
  const shownMs = playing || current > 0 ? current : duration || totalMs;

  return (
    <View style={styles.row}>
      {inline ? (
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html: inlineAudioHtml(uri) }}
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback
          javaScriptEnabled
          style={styles.hiddenPlayer}
          containerStyle={styles.hiddenPlayerHost}
          pointerEvents="none"
          onLoadEnd={() => {
            webReady.current = true;
            if (pendingPlay.current) {
              pendingPlay.current = false;
              tellWeb('play');
              if (speed !== 1) tellWeb('rate', speed);
            }
          }}
          onMessage={(event) => {
            try {
              const payload = JSON.parse(event.nativeEvent.data);
              if (payload.error) {
                setPlaying(false);
                return;
              }
              if (payload.duration > 0 && Number.isFinite(payload.duration)) {
                setDuration(payload.duration);
              }
              setCurrent(Number(payload.current) || 0);
              if (payload.ended) {
                setPlaying(false);
                setCurrent(0);
              }
            } catch {
              /* ignore player chatter */
            }
          }}
        />
      ) : null}
      <Pressable
        onPress={togglePlay}
        style={[styles.playBtn, mine ? styles.playMine : styles.playTheirs]}
        accessibilityLabel={playing ? 'Pause voice message' : 'Play voice message'}
      >
        {playing ? (
          <PauseGlyph color={mine ? ACCENT : CANVAS} />
        ) : (
          <IconPlay color={mine ? ACCENT : CANVAS} size={14} />
        )}
      </Pressable>

      <View style={styles.meta}>
        <AudioWaveform
          seed={id || uri.slice(-24)}
          progress={progress}
          color={waveColor}
          trackColor={waveTrack}
          width={WAVE_W}
          height={26}
          onSeek={async (ratio) => {
            const target = (duration || totalMs) * ratio;
            setCurrent(target);
            if (inline) tellWeb('seek', target);
            else if (getActivePlayId() === id) {
              await seekPlayback(target);
            }
          }}
        />
        <View style={styles.footer}>
          <AppText style={[styles.time, { color: muted }]}>{formatClock(shownMs)}</AppText>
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
    width: 178,
    overflow: 'hidden',
  },
  hiddenPlayerHost: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: 0,
    top: 0,
    overflow: 'hidden',
  },
  hiddenPlayer: {
    width: 1,
    height: 1,
    opacity: 0,
    backgroundColor: 'transparent',
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  playMine: { backgroundColor: CANVAS },
  playTheirs: { backgroundColor: ACCENT },
  pauseGlyph: { flexDirection: 'row', gap: 3 },
  pauseBar: { width: 3, height: 12, borderRadius: 1 },
  meta: {
    flexShrink: 1,
    width: WAVE_W,
  },
  footer: {
    marginTop: 4,
    width: WAVE_W,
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
