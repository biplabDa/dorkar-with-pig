import {Dimensions} from 'react-native';
import {initialWindowMetrics} from 'react-native-safe-area-context';

const BASE_WIDTH = 375;

export const wp = percent => Dimensions.get('window').width * (percent / 100);

export const hp = percent => {
  const {height} = Dimensions.get('window');
  const insets = initialWindowMetrics?.insets;
  const usableHeight = height - (insets?.top || 0) - (insets?.bottom || 0);
  return usableHeight * (percent / 100);
};

export const scale = size => (Dimensions.get('window').width / BASE_WIDTH) * size;

export const moderateScale = (size, factor = 0.5) =>
  size + (scale(size) - size) * factor;

export default {wp, hp, scale, moderateScale};
