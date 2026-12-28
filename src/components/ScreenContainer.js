import React from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';
import {moderateScale} from '../utils/responsive';

export default function ScreenContainer({
  children,
  withHeader = false,
  withFooter = false,
  scrollable = true,
  backgroundColor = '#FFFFFF',
  title,
  onBack,
  rightActions,
  header,
  footer,
  contentContainerStyle,
  style,
  keyboardAvoiding = false,
}) {
  const insets = useSafeAreaInsets();
  const content = scrollable ? (
    <ScrollView style={styles.flex} contentContainerStyle={[{paddingBottom: (withFooter ? moderateScale(60) + insets.bottom : 0) + insets.bottom}, contentContainerStyle]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : <View style={[styles.flex, contentContainerStyle]}>{children}</View>;
  const body = (
    <View style={[styles.root, {backgroundColor}, !withHeader && {paddingTop: insets.top}, style]}>
      {withHeader ? (header || <AppHeader title={title} onBack={onBack} rightActions={rightActions} />) : null}
      {content}
      {withFooter ? (footer || <AppFooter />) : null}
    </View>
  );
  return keyboardAvoiding ? <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>{body}</KeyboardAvoidingView> : body;
}

const styles = StyleSheet.create({root: {flex: 1}, flex: {flex: 1}});
