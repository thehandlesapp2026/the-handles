import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ACCENT } from '../../theme/brand';

const TILE = 256;
const TEAL = ACCENT;

const project = (lat, lng, zoom) => {
  const latRad = (Number(lat) * Math.PI) / 180;
  const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin(latRad)));
  const z2 = 2 ** zoom;
  const x = ((Number(lng) + 180) / 360) * z2 * TILE;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * z2 * TILE;
  return { x, y };
};

const tileUrl = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;
const osmTileUrl = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

const MapTile = ({ tile }) => {
  const [uri, setUri] = useState(tile.uri);
  useEffect(() => setUri(tile.uri), [tile.uri]);
  return (
    <Image
      pointerEvents="none"
      source={{ uri }}
      style={[styles.tile, { left: tile.left, top: tile.top }]}
      onError={() => {
        if (uri !== tile.fallback) setUri(tile.fallback);
      }}
    />
  );
};

/** Read-only preview of the user's current location with a pin / photo. */
const FilterLocationMap = ({ lat, lng, zoom = 14, photo }) => {
  const [size, setSize] = useState({ w: 1, h: 210 });
  const z = Math.max(3, Math.min(18, Number(zoom) || 14));
  const center = project(lat, lng, z);

  const tiles = useMemo(() => {
    const { w, h } = size;
    const left = center.x - w / 2;
    const top = center.y - h / 2;
    const x0 = Math.floor(left / TILE);
    const y0 = Math.floor(top / TILE);
    const x1 = Math.floor((left + w) / TILE);
    const y1 = Math.floor((top + h) / TILE);
    const max = 2 ** z;
    const out = [];
    for (let ty = y0; ty <= y1; ty += 1) {
      if (ty < 0 || ty >= max) continue;
      for (let tx = x0; tx <= x1; tx += 1) {
        const wrappedX = ((tx % max) + max) % max;
        out.push({
          key: `${z}-${wrappedX}-${ty}`,
          uri: tileUrl(z, wrappedX, ty),
          fallback: osmTileUrl(z, wrappedX, ty),
          left: tx * TILE - left,
          top: ty * TILE - top,
        });
      }
    }
    return out;
  }, [center.x, center.y, size, z]);

  return (
    <View
      style={styles.shell}
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width && height) setSize({ w: width, h: height });
      }}
    >
      {tiles.map((tile) => (
        <MapTile key={tile.key} tile={tile} />
      ))}
      <View style={styles.pinWrap}>
        <View style={styles.pinHead}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.pinPhoto} resizeMode="cover" />
          ) : (
            <View style={styles.pinDot} />
          )}
        </View>
        <View style={styles.pinTail} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    height: 210,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    marginTop: 8,
    backgroundColor: '#dbeee8',
  },
  tile: {
    position: 'absolute',
    width: TILE,
    height: TILE,
  },
  pinWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -21,
    marginTop: -48,
    alignItems: 'center',
  },
  pinHead: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: TEAL,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  pinPhoto: { width: 42, height: 42 },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: TEAL,
    marginTop: -1,
  },
});

export default FilterLocationMap;
