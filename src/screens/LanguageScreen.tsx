import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {styles} from '../styles/appStyles';
import {Language} from '../types/app';

type LanguageScreenProps = {
  title: string;
  english: string;
  hindi: string;
  continueLabel: string;
  language: Language;
  onLanguageChange: (value: Language) => void;
  onContinue: () => void;
};

export function LanguageScreen({
  title,
  english,
  hindi,
  continueLabel,
  language,
  onLanguageChange,
  onContinue,
}: LanguageScreenProps) {
  return (
    <View style={styles.centeredSplash}>
      <View style={styles.logoBadgeLarge}>
        <Text style={styles.logoBadgeTextLarge}>SKF</Text>
      </View>
      <Text style={styles.splashTitle}>{title}</Text>
      <View style={styles.languageRow}>
        <TouchableOpacity
          style={[styles.languageButton, language === 'en' && styles.languageButtonActive]}
          onPress={() => onLanguageChange('en')}>
          <Text style={styles.languageButtonText}>{english}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.languageButton, language === 'hi' && styles.languageButtonActive]}
          onPress={() => onLanguageChange('hi')}>
          <Text style={styles.languageButtonText}>{hindi}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.primaryAction} onPress={onContinue}>
        <Text style={styles.primaryActionText}>{continueLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}
