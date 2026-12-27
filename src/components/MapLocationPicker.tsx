import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import {
  Check,
  Crosshair,
  MapPin,
  Maximize2,
  Search,
  X,
} from 'lucide-react-native';
import {
  calculateDistanceKm,
  Coordinates,
  GeocodedAddress,
  getCurrentDeviceLocation,
  openAppLocationSettings,
  PlaceSearchResult,
  reverseGeocodeLocation,
  searchPlaces,
} from '../services/locationService';
import { colors, radius, shadow, spacing } from '../theme/theme';

export interface StoreDeliveryZone {
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

interface MapLocationPickerProps {
  coordinate: Coordinates | null;
  onSelectLocation: (
    coords: Coordinates,
    geocoded: GeocodedAddress | null,
    source: 'map' | 'gps' | 'search'
  ) => void;
  storeZone?: StoreDeliveryZone | null;
  height?: number;
  onMapTouchChange?: (touching: boolean) => void;
}

const DEFAULT_VIEW_CENTER = { latitude: 35.9175, longitude: 14.455 };

function buildLeafletHtml(params: {
  initialCenter: { latitude: number; longitude: number };
  initialZoom: number;
  initialPin: Coordinates | null;
  storeZone: StoreDeliveryZone | null;
}): string {
  const configJson = JSON.stringify({
    center: [params.initialCenter.latitude, params.initialCenter.longitude],
    zoom: params.initialZoom,
    pin: params.initialPin
      ? [params.initialPin.latitude, params.initialPin.longitude]
      : null,
    storeZone: params.storeZone,
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link id="leaflet-css" rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #E2E8F0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .leaflet-control-attribution {
      font-size: 9px !important;
      background: rgba(255,255,255,0.75) !important;
      padding: 1px 5px !important;
    }
    .leaflet-control-zoom {
      border: none !important;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16) !important;
      border-radius: 10px !important;
      overflow: hidden;
    }
    .leaflet-control-zoom a {
      width: 32px !important;
      height: 32px !important;
      line-height: 32px !important;
      color: #0F172A !important;
      font-weight: 700 !important;
      border-bottom-color: #E2E8F0 !important;
    }
    .iumami-pin-wrap {
      position: relative;
      width: 40px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .iumami-pin-pulse {
      position: absolute;
      bottom: 2px;
      left: 50%;
      width: 16px;
      height: 16px;
      margin-left: -8px;
      border-radius: 50%;
      background: rgba(19, 110, 67, 0.35);
      animation: pinPulse 1.6s ease-out infinite;
    }
    @keyframes pinPulse {
      0% { transform: scale(0.7); opacity: 0.9; }
      100% { transform: scale(2.4); opacity: 0; }
    }
    .iumami-pin-drop {
      position: relative;
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 0;
      background: #136E43;
      transform: rotate(-45deg);
      border: 3px solid #FFFFFF;
      box-shadow: 0 5px 14px rgba(15, 23, 42, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: -10px;
    }
    .iumami-pin-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: #FEF303;
      transform: rotate(45deg);
    }
    .store-pin {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #1A1A1A;
      border: 2.5px solid #FEF303;
      color: #FEF303;
      font-size: 12px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function() {
      var CONFIG = ${configJson};

      function post(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      function loadScript(src, onLoad, onError) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = onLoad;
        s.onerror = onError;
        document.body.appendChild(s);
      }

      function loadFallbackCss() {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      function initMap() {
        if (typeof L === 'undefined') {
          post({ type: 'error', message: 'Map library failed to load.' });
          return;
        }

        var map = L.map('map', {
          center: CONFIG.center,
          zoom: CONFIG.zoom,
          zoomControl: true,
          attributionControl: true
        });

        var fallbackLoaded = false;
        var primaryTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        });

        primaryTiles.on('tileerror', function() {
          if (!fallbackLoaded) {
            fallbackLoaded = true;
            L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
              maxZoom: 19,
              subdomains: 'abc',
              attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);
          }
        });
        primaryTiles.addTo(map);

        var pinIcon = L.divIcon({
          className: '',
          html: '<div class="iumami-pin-wrap"><div class="iumami-pin-pulse"></div><div class="iumami-pin-drop"><div class="iumami-pin-dot"></div></div></div>',
          iconSize: [40, 48],
          iconAnchor: [20, 44]
        });

        var marker = null;
        var accuracyCircle = null;

        function placePin(lat, lng, options) {
          options = options || {};
          if (!marker) {
            marker = L.marker([lat, lng], {
              icon: pinIcon,
              draggable: true
            }).addTo(map);

            marker.on('dragend', function(ev) {
              var pos = ev.target.getLatLng();
              if (accuracyCircle) {
                map.removeLayer(accuracyCircle);
                accuracyCircle = null;
              }
              post({
                type: 'select',
                latitude: pos.lat,
                longitude: pos.lng
              });
            });
          } else {
            marker.setLatLng([lat, lng]);
          }

          if (accuracyCircle) {
            map.removeLayer(accuracyCircle);
            accuracyCircle = null;
          }
          if (options.accuracy && options.accuracy > 5) {
            accuracyCircle = L.circle([lat, lng], {
              radius: Math.min(options.accuracy, 250),
              color: '#136E43',
              fillColor: '#136E43',
              fillOpacity: 0.14,
              weight: 1.5
            }).addTo(map);
          }

          if (options.fly) {
            var targetZoom = Math.max(map.getZoom(), options.zoom || 16);
            map.flyTo([lat, lng], targetZoom, { duration: 0.55 });
          } else if (options.pan) {
            map.panTo([lat, lng]);
          }
        }

        if (CONFIG.storeZone && CONFIG.storeZone.latitude && CONFIG.storeZone.longitude) {
          var storeIcon = L.divIcon({
            className: '',
            html: '<div class="store-pin">S</div>',
            iconSize: [26, 26],
            iconAnchor: [13, 13]
          });
          L.marker([CONFIG.storeZone.latitude, CONFIG.storeZone.longitude], {
            icon: storeIcon,
            interactive: false
          }).addTo(map);

          if (CONFIG.storeZone.radiusKm > 0) {
            L.circle([CONFIG.storeZone.latitude, CONFIG.storeZone.longitude], {
              radius: CONFIG.storeZone.radiusKm * 1000,
              color: '#136E43',
              fillColor: '#136E43',
              fillOpacity: 0.06,
              weight: 1.5,
              dashArray: '6 4',
              interactive: false
            }).addTo(map);
          }
        }

        if (CONFIG.pin) {
          placePin(CONFIG.pin[0], CONFIG.pin[1], { fly: false });
        }

        map.on('click', function(e) {
          placePin(e.latlng.lat, e.latlng.lng, { pan: true });
          post({
            type: 'select',
            latitude: e.latlng.lat,
            longitude: e.latlng.lng
          });
        });

        window.__iumamiSetPin = function(lat, lng, accuracy, zoom) {
          placePin(lat, lng, { fly: true, accuracy: accuracy || 0, zoom: zoom || 17 });
        };

        setTimeout(function() {
          map.invalidateSize();
          post({ type: 'ready' });
        }, 120);
      }

      loadScript(
        'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
        initMap,
        function() {
          loadFallbackCss();
          loadScript(
            'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
            initMap,
            function() {
              post({ type: 'error', message: 'Unable to load map tiles. Check your internet connection.' });
            }
          );
        }
      );
    })();
  </script>
</body>
</html>`;
}

export function MapLocationPicker({
  coordinate,
  onSelectLocation,
  storeZone = null,
  height = 250,
  onMapTouchChange,
}: MapLocationPickerProps) {
  const insets = useSafeAreaInsets();
  const inlineWebViewRef = useRef<WebView | null>(null);
  const fullWebViewRef = useRef<WebView | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [detectedSummary, setDetectedSummary] = useState<string | null>(null);
  const [fullScreenOpen, setFullScreenOpen] = useState(false);

  // Place search state
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const searchSeqRef = useRef(0);
  const geocodeSeqRef = useRef(0);

  // Capture initial center once per mount so WebView HTML never reloads on pin moves
  const initialMountRef = useRef({
    initialCenter: coordinate ?? DEFAULT_VIEW_CENTER,
    initialZoom: coordinate ? 16 : 12,
    initialPin: coordinate,
    storeZone,
  });

  const inlineHtml = useMemo(
    () => buildLeafletHtml(initialMountRef.current),
    []
  );

  // Separate HTML snapshot when opening full-screen modal so it opens centered on current pin
  const fullScreenHtml = useMemo(() => {
    if (!fullScreenOpen) return '';
    return buildLeafletHtml({
      initialCenter: coordinate ?? DEFAULT_VIEW_CENTER,
      initialZoom: coordinate ? 16 : 12,
      initialPin: coordinate,
      storeZone,
    });
    // Only recompute when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullScreenOpen]);

  const syncPinToWebViews = useCallback(
    (lat: number, lng: number, accuracy = 0, zoom = 17) => {
      const js = `window.__iumamiSetPin && window.__iumamiSetPin(${lat}, ${lng}, ${accuracy}, ${zoom}); true;`;
      inlineWebViewRef.current?.injectJavaScript(js);
      if (fullScreenOpen) {
        fullWebViewRef.current?.injectJavaScript(js);
      }
    },
    [fullScreenOpen]
  );

  // Debounced Nominatim place search
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchPlaces(trimmed);
        if (seq === searchSeqRef.current) {
          setSearchResults(results);
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setSearching(false);
        }
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [searchText]);

  const commitPoint = useCallback(
    async (
      coords: Coordinates,
      source: 'map' | 'gps' | 'search',
      preResolved?: GeocodedAddress | null
    ) => {
      if (source !== 'map') {
        syncPinToWebViews(
          coords.latitude,
          coords.longitude,
          coords.accuracy ?? 0,
          17
        );
      } else if (fullScreenOpen) {
        // Keep the inline map in sync with pins moved in full-screen modal
        const js = `window.__iumamiSetPin && window.__iumamiSetPin(${coords.latitude}, ${coords.longitude}, 0, 16); true;`;
        inlineWebViewRef.current?.injectJavaScript(js);
      }

      if (preResolved) {
        setDetectedSummary(preResolved.displayName || null);
        onSelectLocation(coords, preResolved, source);
        return;
      }

      // Immediately update coordinates so UI reacts with zero lag
      onSelectLocation(coords, null, source);

      const seq = ++geocodeSeqRef.current;
      setResolvingAddress(true);
      try {
        const geocoded = await reverseGeocodeLocation(
          coords.latitude,
          coords.longitude
        );
        if (seq !== geocodeSeqRef.current) return;
        setDetectedSummary(geocoded?.displayName || null);
        onSelectLocation(coords, geocoded, source);
      } finally {
        if (seq === geocodeSeqRef.current) {
          setResolvingAddress(false);
        }
      }
    },
    [fullScreenOpen, onSelectLocation, syncPinToWebViews]
  );

  const handleUseCurrentLocation = useCallback(async () => {
    setLocating(true);
    setSearchResults([]);
    try {
      const coords = await getCurrentDeviceLocation();
      await commitPoint(coords, 'gps');
    } catch (err: any) {
      const blocked = err?.code === 'PERMISSION_BLOCKED';
      Alert.alert(
        'Location Unavailable',
        err?.message ||
          'Could not get your current location. You can tap anywhere on the map to pin your address.',
        blocked
          ? [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Open Settings',
                onPress: openAppLocationSettings,
              },
            ]
          : [{ text: 'OK' }]
      );
    } finally {
      setLocating(false);
    }
  }, [commitPoint]);

  const handleSelectSearchResult = useCallback(
    (item: PlaceSearchResult) => {
      setSearchText('');
      setSearchResults([]);
      commitPoint(
        { latitude: item.latitude, longitude: item.longitude },
        'search',
        item.parsed
      );
    },
    [commitPoint]
  );

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'ready') {
          setMapReady(true);
          setMapError(null);
          if (coordinate) {
            syncPinToWebViews(coordinate.latitude, coordinate.longitude, 0, 16);
          }
        } else if (msg.type === 'error') {
          setMapReady(true);
          setMapError(msg.message || 'Unable to load map.');
        } else if (
          msg.type === 'select' &&
          Number.isFinite(msg.latitude) &&
          Number.isFinite(msg.longitude)
        ) {
          commitPoint(
            { latitude: msg.latitude, longitude: msg.longitude },
            'map'
          );
        }
      } catch {
        // Ignore malformed bridge messages
      }
    },
    [commitPoint, coordinate, syncPinToWebViews]
  );

  const distanceToStoreKm = useMemo(() => {
    if (!coordinate || !storeZone) return null;
    return calculateDistanceKm(
      coordinate.latitude,
      coordinate.longitude,
      storeZone.latitude,
      storeZone.longitude
    );
  }, [coordinate, storeZone]);

  const renderSearchBar = () => (
    <View style={styles.searchSection}>
      <View style={styles.searchBarRow}>
        <View style={styles.searchBox}>
          <Search size={15} color={colors.muted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search street, building, or area..."
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searching && (
            <ActivityIndicator size="small" color={colors.primary} />
          )}
          {searchText.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchText('');
                setSearchResults([]);
              }}
              hitSlop={8}
            >
              <X size={15} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={locating}
          onPress={handleUseCurrentLocation}
          style={styles.gpsBtn}
          accessibilityLabel="Use current location"
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Crosshair size={16} color={colors.accent} />
          )}
          <Text style={styles.gpsBtnText}>
            {locating ? 'Locating...' : 'Current'}
          </Text>
        </TouchableOpacity>
      </View>

      {searchResults.length > 0 && (
        <View style={styles.resultsCard}>
          {searchResults.map((item, idx) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => handleSelectSearchResult(item)}
              style={[
                styles.resultRow,
                idx < searchResults.length - 1 && styles.resultDivider,
              ]}
            >
              <MapPin size={14} color={colors.primary} />
              <View style={styles.resultBody}>
                <Text style={styles.resultTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                {Boolean(item.subtitle) && (
                  <Text style={styles.resultSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {renderSearchBar()}

      {/* Interactive Map Canvas */}
      <View
        style={[styles.mapCard, { height }]}
        onTouchStart={() => onMapTouchChange?.(true)}
        onTouchEnd={() => onMapTouchChange?.(false)}
        onTouchCancel={() => onMapTouchChange?.(false)}
      >
        <WebView
          ref={inlineWebViewRef}
          source={{ html: inlineHtml, baseUrl: 'https://iumami.mt' }}
          userAgent="iUMAMiMobile/1.0 (https://iumami.mt)"
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          nestedScrollEnabled
          scrollEnabled={false}
          overScrollMode="never"
          onMessage={handleWebViewMessage}
          style={styles.webView}
        />

        {!mapReady && (
          <View style={styles.mapLoader} pointerEvents="none">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.mapLoaderText}>Loading interactive map...</Text>
          </View>
        )}

        {Boolean(mapError) && (
          <View style={styles.mapErrorBox}>
            <Text style={styles.mapErrorText}>{mapError}</Text>
          </View>
        )}

        {/* Top hint badge */}
        <View style={styles.hintPill} pointerEvents="none">
          <MapPin size={12} color={colors.primary} />
          <Text style={styles.hintText}>
            {coordinate
              ? 'Tap map or drag pin to adjust'
              : 'Tap anywhere on map or use Current GPS'}
          </Text>
        </View>

        {/* Expand Full Screen Button */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => setFullScreenOpen(true)}
          style={styles.expandBtn}
          accessibilityLabel="Expand map to full screen"
        >
          <Maximize2 size={14} color={colors.heading} />
        </TouchableOpacity>
      </View>

      {/* Pinned Location Status Strip */}
      <View
        style={[
          styles.statusBar,
          coordinate ? styles.statusBarPinned : styles.statusBarEmpty,
        ]}
      >
        <View style={styles.statusLeft}>
          {resolvingAddress ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <MapPin
              size={15}
              color={coordinate ? colors.primary : colors.warning}
            />
          )}
          <View style={styles.statusTextWrap}>
            {coordinate ? (
              <>
                <Text style={styles.statusTitle} numberOfLines={1}>
                  {resolvingAddress
                    ? 'Detecting street & locality...'
                    : detectedSummary || 'Location pinned on map'}
                </Text>
                <Text style={styles.statusCoords}>
                  GPS: {coordinate.latitude.toFixed(5)},{' '}
                  {coordinate.longitude.toFixed(5)}
                  {distanceToStoreKm !== null && storeZone
                    ? ` • ${distanceToStoreKm.toFixed(1)} km from ${storeZone.name}`
                    : ''}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.statusTitlePending}>
                  No map pin selected yet
                </Text>
                <Text style={styles.statusCoords}>
                  Tap on the map, search a street, or press Current for GPS
                </Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Full-Screen Map Picker Modal */}
      <Modal
        visible={fullScreenOpen}
        animationType="slide"
        onRequestClose={() => setFullScreenOpen(false)}
      >
        <View style={styles.fullRoot}>
          <View
            style={[
              styles.fullHeader,
              { paddingTop: Math.max(insets.top, spacing.md) },
            ]}
          >
            <View style={styles.fullHeaderTop}>
              <View style={styles.fullTitleWrap}>
                <Text style={styles.fullTitle}>Pin Delivery Location</Text>
                <Text style={styles.fullSub}>
                  Tap anywhere or drag the pin to your exact entrance
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setFullScreenOpen(false)}
                style={styles.closeBtn}
              >
                <X size={18} color={colors.heading} />
              </TouchableOpacity>
            </View>

            {renderSearchBar()}
          </View>

          <View style={styles.fullMapWrap}>
            {fullScreenOpen && (
              <WebView
                ref={fullWebViewRef}
                source={{ html: fullScreenHtml, baseUrl: 'https://iumami.mt' }}
                userAgent="iUMAMiMobile/1.0 (https://iumami.mt)"
                originWhitelist={['*']}
                javaScriptEnabled
                domStorageEnabled
                onMessage={handleWebViewMessage}
                style={styles.webView}
              />
            )}

            {/* Floating GPS FAB in full-screen map */}
            <TouchableOpacity
              activeOpacity={0.88}
              disabled={locating}
              onPress={handleUseCurrentLocation}
              style={styles.fullGpsFab}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Crosshair size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.fullFooter,
              { paddingBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.fullAddressRow}>
              {resolvingAddress ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <MapPin
                  size={18}
                  color={coordinate ? colors.primary : colors.muted}
                />
              )}
              <View style={styles.statusTextWrap}>
                <Text style={styles.fullAddrTitle} numberOfLines={2}>
                  {coordinate
                    ? resolvingAddress
                      ? 'Fetching address for pinned spot...'
                      : detectedSummary || 'Pinned Location Selected'
                    : 'Tap anywhere on the map to place your pin'}
                </Text>
                {coordinate && (
                  <Text style={styles.statusCoords}>
                    {coordinate.latitude.toFixed(5)},{' '}
                    {coordinate.longitude.toFixed(5)}
                  </Text>
                )}
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              disabled={!coordinate}
              onPress={() => setFullScreenOpen(false)}
              style={[
                styles.confirmPinBtn,
                !coordinate && styles.confirmPinBtnDisabled,
              ]}
            >
              <Check size={17} color={colors.white} strokeWidth={2.8} />
              <Text style={styles.confirmPinText}>Confirm Pinned Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  searchSection: {
    zIndex: 20,
    gap: spacing.xs,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.heading,
    paddingVertical: 0,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 42,
  },
  gpsBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
  resultsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.floating,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  resultDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  resultBody: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  resultSub: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  mapCard: {
    width: '100%',
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mapLoader: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(248, 250, 252, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  mapLoaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.body,
  },
  mapErrorBox: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  mapErrorText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
    textAlign: 'center',
  },
  hintPill: {
    position: 'absolute',
    top: 10,
    left: 48,
    right: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    ...shadow.card,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.heading,
  },
  expandBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  statusBar: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderWidth: 1,
  },
  statusBarPinned: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  statusBarEmpty: {
    backgroundColor: colors.warningSoft,
    borderColor: '#FDE68A',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusTextWrap: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  statusTitlePending: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.warning,
  },
  statusCoords: {
    fontSize: 11,
    color: colors.body,
    marginTop: 1,
  },
  fullRoot: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  fullHeader: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
    zIndex: 20,
  },
  fullHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  fullTitleWrap: {
    flex: 1,
  },
  fullTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.heading,
  },
  fullSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullMapWrap: {
    flex: 1,
  },
  fullGpsFab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.floating,
  },
  fullFooter: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  fullAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fullAddrTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  confirmPinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 48,
  },
  confirmPinBtnDisabled: {
    opacity: 0.45,
  },
  confirmPinText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});
