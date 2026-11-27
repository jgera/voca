import fs from 'fs';
import path from 'path';

describe('Voca identity, EAS profile, and App Actions config invariants', () => {
  const root = path.resolve(__dirname, '..');

  it('maintains consistent Voca application identity in app.json', () => {
    const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
    expect(appJson.expo.name).toBe('Voca');
    expect(appJson.expo.slug).toBe('voca');
    expect(appJson.expo.scheme).toBe('voca');
    expect(appJson.expo.android.package).toBe('com.concergious.voca');
    expect(appJson.expo.plugins).toContain('./plugins/withVocaAndroidIntegration.js');
  });

  it('configures internal distribution APK profile in eas.json', () => {
    const easJson = JSON.parse(fs.readFileSync(path.join(root, 'eas.json'), 'utf8'));
    expect(easJson.build.preview.distribution).toBe('internal');
    expect(easJson.build.preview.android.buildType).toBe('apk');
  });

  it('defines RECORD_FOOD_OBSERVATION and GET_FOOD_OBSERVATION with matching url-template keys', () => {
    const pluginSource = fs.readFileSync(
      path.join(root, 'plugins', 'withVocaAndroidIntegration.js'),
      'utf8'
    );
    expect(pluginSource).toContain('actions.intent.RECORD_FOOD_OBSERVATION');
    expect(pluginSource).toContain('actions.intent.GET_FOOD_OBSERVATION');
    expect(pluginSource).toContain('voca://app-action/record-food{?food,nutrient,meal,value,unit,startTime}');
    expect(pluginSource).toContain('voca://app-action/get-food{?nutrient,meal,startTime,endTime}');
    expect(pluginSource).toContain('com.concergious.voca');
  });
});
