import React from 'react';
import {StatusBar, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {moderateScale} from '../utils/responsive';

export default function AppHeader({
  title,
  onBack,
  rightActions,
  backgroundColor = '#16834B',
  barStyle = 'light-content',
  children,
  style,
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.outer, {backgroundColor, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right}, style]}>
      <StatusBar barStyle={barStyle} backgroundColor="transparent" translucent />
      <View style={[styles.content, {height: moderateScale(56)}]}>
        {onBack ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={styles.back}><Text style={[styles.backText, barStyle === 'light-content' ? styles.lightText : styles.darkText]}>‹</Text></TouchableOpacity> : null}
        {children || <Text numberOfLines={1} style={[styles.title, barStyle === 'light-content' ? styles.lightText : styles.darkText]}>{title}</Text>}
        {rightActions ? <View>{rightActions}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {width: '100%'},
  content: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16},
  title: {fontSize: 18, fontWeight: '700', flex: 1},
  back: {paddingRight: 14, paddingVertical: 4},
  backText: {fontSize: 34, lineHeight: 36},
  lightText: {color: '#FFFFFF'},
  darkText: {color: '#1F2937'},
});
