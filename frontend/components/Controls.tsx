import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './Screen';

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  multiline,
  autoCapitalize,
  maxLength,
  error,
  helper
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: any;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  error?: string;
  helper?: string;
}) {
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const [focused, setFocused] = useState(false);
  const effectiveAutoCap =
    autoCapitalize ?? (secureTextEntry || keyboardType === 'email-address' ? 'none' : 'sentences');
  const disableAutoCorrect = Boolean(secureTextEntry || keyboardType === 'email-address');

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View
        style={[
          s.inputWrap,
          focused && s.inputFocused,
          error ? s.inputError : null
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#B0A499"
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={effectiveAutoCap}
          autoCorrect={!disableAutoCorrect}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[s.input, multiline && { minHeight: 84, textAlignVertical: 'top' }]}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((prev) => !prev)} style={{ paddingHorizontal: 10 }}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <View style={s.errorRow}>
          <Ionicons name="alert-circle-outline" size={14} color={colors.red} />
          <Text style={s.errorText}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={s.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  secondary = false,
  gold = false,
  danger = false,
  disabled = false,
  loading = false,
  icon
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  gold?: boolean;
  danger?: boolean;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        s.button,
        gold && s.gold,
        secondary && s.secondary,
        danger && s.danger,
        (disabled || loading) && { opacity: 0.55 }
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.ink : '#fff'} size="small" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={secondary ? colors.ink : danger ? colors.red : '#fff'}
            />
          ) : null}
          <Text
            style={[
              s.buttonText,
              secondary && { color: colors.ink },
              danger && { color: colors.red }
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12
  },
  inputFocused: {
    borderColor: colors.gold
  },
  inputError: {
    borderColor: colors.red,
    backgroundColor: '#FFF9F9'
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  errorText: { fontSize: 12, color: colors.red, fontWeight: '600', flex: 1 },
  helperText: { fontSize: 11, color: colors.muted, marginTop: 4 },
  button: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5
  },
  gold: {
    backgroundColor: colors.gold
  },
  secondary: {
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder
  },
  danger: {
    backgroundColor: colors.redSoft,
    borderWidth: 1,
    borderColor: '#F3C5C5'
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 }
});
