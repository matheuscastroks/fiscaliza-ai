const { assertReleaseApiUrl } = require('./config/releaseGuard');

module.exports = ({ config }) => {
  assertReleaseApiUrl();
  const mapboxAccessToken = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '';
  const mapboxDownloadToken = process.env.RNMAPBOX_MAPS_DOWNLOAD_TOKEN;
  const plugins = (config.plugins || []).filter((plugin) => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== 'expo-image-picker' && name !== '@rnmapbox/maps';
  });
  return {
    ...config,
    android: {
      ...config.android,
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || config.android?.googleServicesFile,
    },
    userInterfaceStyle: 'automatic',
    plugins: [
      ...plugins,
      './config/withAndroidFontScale',
      [
        'expo-image-picker',
        {
          photosPermission:
            'O Fiscaliza aí acessa suas fotos só quando você escolhe uma imagem para o perfil.',
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      [
        '@rnmapbox/maps',
        mapboxDownloadToken
          ? { RNMapboxMapsDownloadToken: mapboxDownloadToken }
          : {},
      ],
      'expo-secure-store',
      'expo-status-bar',
      'expo-web-browser',
    ],
    extra: {
      ...(config.extra || {}),
      mapboxAccessToken,
    },
  };
};
