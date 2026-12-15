import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import AppText from '../AppText';
import VoiceEqualizerBars from './VoiceEqualizerBars';
import {
  formatClock,
  playUri,
  resolvePlayableUri,
  stopPlayback,
} from '../../services/chatAudioSession';
import {
  pauseProfileVideo,
  setProfileVoicePauseHandler,
  setProfileVoicePlaying,
} from '../../services/profileMediaPlayback';
import { IconMic, IconPlay } from '../icons/SvgIcon';
import { ACCENT, CANVAS, INK_LINE, INK_MUTED } from '../../theme/brand';
import { BrandFont } from '../../theme/fonts';

const VOICE_LABEL = 'Hear my voice';

const audioHtml = (src) => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head>
<body style="margin:0">
<audio id="a" src="${String(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" preload="auto" playsinline></audio>
<script>
var a = document.getElementById('a');
function send(payload){ if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload)); }
a.onended = function () { send({ ended: true }); };
a.onerror = function () { send({ error: true }); };
window.__ctrl = function (cmd) {
  if (cmd === 'play') { var p = a.play(); if (p && p.catch) p.catch(function () { send({ error: true }); }); }
  if (cmd === 'pause') a.pause();
};
</script></body></html>`;

const ProfileVoicePromptCard = ({
  title: _title,
  audioUrl,
  durationSec = 0,
  avatarUrl,
  style,
  variant = 'plain',
}) => {
  const [playing, setPlaying] = useState(false);
  const [useWeb, setUseWeb] = useState(false);
  const webRef = useRef(null);
  const webReady = useRef(false);
  const pendingPlay = useRef(false);
  const url = resolvePlayableUri(audioUrl);
  const avatar = resolvePlayableUri(avatarUrl);

  const tellWeb = (cmd) => {
    webRef.current?.injectJavaScript(`window.__ctrl && window.__ctrl('${cmd}'); true;`);
  };

  const halt = () => {
    tellWeb('pause');
    pendingPlay.current = false;
    stopPlayback().catch(() => {});
    setPlaying(false);
    setProfileVoicePlaying(false);
  };

  useEffect(() => {
    setProfileVoicePauseHandler(halt);
    return () => {
      setProfileVoicePauseHandler(null);
      halt();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playInWeb = async () => {
    setUseWeb(true);
    await stopPlayback();
    if (webReady.current) tellWeb('play');
    else pendingPlay.current = true;
  };

  const toggle = async () => {
    if (!url) return;
    if (playing) {
      halt();
      return;
    }
    setProfileVoicePlaying(true);
    pauseProfileVideo();
    setPlaying(true);
    if (useWeb || url.startsWith('data:')) {
      await playInWeb();
      return;
    }
    try {
      await playUri('profile-voice-prompt', url, {
        onEnd: () => {
          setPlaying(false);
          setProfileVoicePlaying(false);
        },
      });
    } catch {
      await playInWeb();
    }
  };

  if (!url) return null;

  const time =
    durationSec > 0 ? formatClock(durationSec * 1000) : playing ? 'Playing…' : 'Tap to play';

  const cardStyle = variant === 'accent' ? styles.cardAccent : styles.cardPlain;

  return (
    <Pressable
      onPress={toggle}
      style={({ pressed }) => [cardStyle, pressed && { opacity: 0.94 }, style]}
    >
      {useWeb ? (
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html: audioHtml(url) }}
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
            }
          }}
          onMessage={(event) => {
            try {
              const payload = JSON.parse(event.nativeEvent.data);
              if (payload.error || payload.ended) {
                setPlaying(false);
                setProfileVoicePlaying(false);
              }
            } catch {
              /* ignore */
            }
          }}
        />
      ) : null}

      {avatar ? (
        <Image source={{ uri: avatar }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <IconMic color={ACCENT} size={26} />
        </View>
      )}

      <View style={styles.copy}>
        <AppText numberOfLines={1}>
          {VOICE_LABEL}
        </AppText>
        <AppText style={styles.sub}>{time}</AppText>
      </View>

      <View style={styles.trailing}>
        {playing ? (
          <VoiceEqualizerBars active />
        ) : (
          <View style={styles.playRight}>
            <IconPlay color={CANVAS} size={18} />
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  cardPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 2,
    marginBottom: 16,
  },
  cardAccent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingRight: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(0,171,187,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0,171,187,0.35)',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: INK_LINE,
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,171,187,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0 },
  sub: {
    marginTop: 2,
    fontSize: 13,
    color: INK_MUTED,
    fontFamily: BrandFont.uiRegular,
  },
  trailing: {
    minWidth: 76,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 2,
  },
  playRight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenPlayer: { width: 1, height: 1, opacity: 0 },
  hiddenPlayerHost: { width: 1, height: 1, position: 'absolute' },
});

export default ProfileVoicePromptCard;