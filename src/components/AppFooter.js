import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {moderateScale} from '../utils/responsive';

export default function AppFooter({children, backgroundColor = '#FFFFFF', style}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, {height: moderateScale(60) + insets.bottom, paddingBottom: Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right, backgroundColor}, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({footer: {width: '100%', flexDirection: 'row', alignItems: 'center'}});
