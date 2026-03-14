import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {SHOP_ADDRESS, SHOP_TIMING} from '../constants/app';
import {styles} from '../styles/appStyles';

type ContactScreenProps = {
  t: Record<string, string>;
  onCallNow: () => void;
  onDirections: () => void;
};

export function ContactScreen({t, onCallNow, onDirections}: ContactScreenProps) {
  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>{t.contact}</Text>

      <View style={styles.formCard}>
        <Text style={styles.contactText}>{SHOP_ADDRESS}</Text>
        <Text style={styles.contactText}>{SHOP_TIMING}</Text>

        <TouchableOpacity style={styles.primaryAction} onPress={onCallNow}>
          <Text style={styles.primaryActionText}>{t.callNow}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryActionFull} onPress={onDirections}>
          <Text style={styles.secondaryActionText}>{t.directions}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
