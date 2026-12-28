import React, {useRef, useState} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';

const BOX_COUNT = 6;

export default function PasswordBoxes({value, onChangeText, onSubmitEditing, accessibilityLabel = 'Six digit password'}) {
  const inputs = useRef([]);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const digits = value.split('');

  const updateDigit = (index, text) => {
    const entered = text.replace(/\D/g, '');
    if (entered.length > 1) {
      const nextValue = entered.slice(0, BOX_COUNT);
      onChangeText(nextValue);
      inputs.current[Math.min(nextValue.length, BOX_COUNT) - 1]?.focus();
      return;
    }

    const nextDigits = value.split('');
    nextDigits[index] = entered;
    const nextValue = nextDigits.join('').slice(0, BOX_COUNT);
    onChangeText(nextValue);
    if (entered && index < BOX_COUNT - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index, key) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const nextDigits = value.split('');
      nextDigits[index - 1] = '';
      onChangeText(nextDigits.join('').slice(0, BOX_COUNT));
      inputs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({length: BOX_COUNT}, (_, index) => (
        <TextInput
          key={index}
          ref={ref => { inputs.current[index] = ref; }}
          accessibilityLabel={`${accessibilityLabel}, digit ${index + 1} of ${BOX_COUNT}`}
          accessibilityHint="Enter one digit"
          style={[styles.box, focusedIndex === index && styles.activeBox]}
          value={digits[index] || ''}
          onChangeText={text => updateDigit(index, text)}
          onKeyPress={({nativeEvent}) => handleKeyPress(index, nativeEvent.key)}
          onFocus={() => setFocusedIndex(index)}
          onBlur={() => setFocusedIndex(-1)}
          onSubmitEditing={index === BOX_COUNT - 1 ? onSubmitEditing : undefined}
          keyboardType="number-pad"
          maxLength={BOX_COUNT}
          secureTextEntry
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          returnKeyType={index === BOX_COUNT - 1 ? 'done' : 'next'}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flexDirection: 'row', gap: 9, position: 'relative'},
  box: {
    flex: 1,
    height: 54,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    fontSize: 24,
    color: '#1F2937',
    padding: 0,
  },
  activeBox: {borderColor: '#16834B', borderWidth: 2},
});
