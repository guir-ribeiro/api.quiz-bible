const { withAndroidManifest } = require('@expo/config-plugins');

// O expo-audio declara no manifesto dele dois serviços em primeiro plano:
// controles na tela de bloqueio (mediaPlayback) e gravação (microphone).
// O app só toca efeitos curtos — nunca chama setActiveForLockScreen nem
// grava —, então eles ficam de fora, junto com as permissões que só eles
// usam. Sem isso a Play Console acusa "Restricted foreground service types"
// (receptores de BOOT_COMPLETED, das notificações, podendo iniciar esses
// serviços no Android 15).
const SERVICES = [
  'expo.modules.audio.service.AudioControlsService',
  'expo.modules.audio.service.AudioRecordingService',
];
const PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
];

const removal = (name) => ({ $: { 'android:name': name, 'tools:node': 'remove' } });

module.exports = function withoutUnusedAudioServices(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';

    manifest['uses-permission'] = [
      ...(manifest['uses-permission'] ?? []).filter((p) => !PERMISSIONS.includes(p.$['android:name'])),
      ...PERMISSIONS.map(removal),
    ];

    const app = manifest.application[0];
    app.service = [
      ...(app.service ?? []).filter((s) => !SERVICES.includes(s.$['android:name'])),
      ...SERVICES.map(removal),
    ];
    return config;
  });
};
