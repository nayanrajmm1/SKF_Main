import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {getCategoryIcon, getCategoryLabel} from '../services/productService';
import {styles} from '../styles/appStyles';
import {Language} from '../types/app';

type CategoriesHubScreenProps = {
  title: string;
  categories: string[];
  language: Language;
  subtitle?: string;
  onSelectCategory: (category: string) => void;
};

export function CategoriesHubScreen({
  title,
  categories,
  language,
  subtitle,
  onSelectCategory,
}: CategoriesHubScreenProps) {
  const categoryThemes = [
    {bg: '#FFF7F1', accent: '#C97E44', soft: '#F6DEC9'},
    {bg: '#F3F8F6', accent: '#2E6A59', soft: '#D7EADF'},
    {bg: '#F7F4FF', accent: '#6B5BA6', soft: '#E5DEFB'},
    {bg: '#FFF8E8', accent: '#A8791C', soft: '#F4E1A7'},
  ];

  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.categoriesHubHero}>
        <Text style={styles.categoriesHubEyebrow}>Shop by Room</Text>
        <Text style={styles.categoriesHubTitle}>{title}</Text>
        <Text style={styles.categoriesHubSubtitle}>
          {subtitle || 'Browse every furniture category in one clean place.'}
        </Text>
        <View style={styles.categoriesHubHighlights}>
          <View style={styles.categoriesHubHighlightChip}>
            <Text style={styles.categoriesHubHighlightText}>16+ categories</Text>
          </View>
          <View style={styles.categoriesHubHighlightChip}>
            <Text style={styles.categoriesHubHighlightText}>Store pickup available</Text>
          </View>
        </View>
      </View>

      <View style={styles.categoriesHubGrid}>
        {categories.map((category, index) => {
          const theme = categoryThemes[index % categoryThemes.length];
          return (
            <TouchableOpacity
              key={category}
              style={[styles.categoriesHubCard, {backgroundColor: theme.bg}]}
              activeOpacity={0.9}
              onPress={() => onSelectCategory(category)}>
              <View style={styles.categoriesHubCardTop}>
                <View style={[styles.categoriesHubIconBadge, {backgroundColor: theme.soft}]}>
                  <Text style={[styles.categoriesHubIcon, {color: theme.accent}]}>
                    {getCategoryIcon(category)}
                  </Text>
                </View>
                <View style={[styles.categoriesHubArrowWrap, {backgroundColor: theme.soft}]}>
                  <Text style={[styles.categoriesHubArrow, {color: theme.accent}]}>›</Text>
                </View>
              </View>
              <Text style={styles.categoriesHubText}>{getCategoryLabel(category, language)}</Text>
              <Text style={styles.categoriesHubCardCaption}>Tap to explore</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}
