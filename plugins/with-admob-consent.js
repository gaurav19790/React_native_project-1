const { withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = function withAdMobConsent(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const target = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const rule = '-keep class com.google.android.gms.internal.consent_sdk.** { *; }';
      const current = await fs.readFile(target, 'utf8');
      if (!current.includes(rule))
        await fs.appendFile(target, `\n# Google UMP consent forms\n${rule}\n`);
      return mod;
    },
  ]);
};
