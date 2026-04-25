const { withGradleProperties } = require('@expo/config-plugins');

module.exports = function withAndroidMinSdk(config, { minSdkVersion = 26 } = {}) {
  return withGradleProperties(config, (props) => {
    props.modResults = props.modResults.filter(
      (item) => !(item.type === 'property' && item.key === 'android.minSdkVersion')
    );
    props.modResults.push({
      type: 'property',
      key: 'android.minSdkVersion',
      value: String(minSdkVersion),
    });
    return props;
  });
};
